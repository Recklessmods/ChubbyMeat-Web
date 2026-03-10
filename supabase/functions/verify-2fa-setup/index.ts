import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface VerifyRequest {
  userId: string;
  secret: string;
  code: string;
  backupCodes: string[];
}

async function hmacSha1(key: Uint8Array, message: Uint8Array): Promise<Uint8Array> {
  const algorithm = { name: "HMAC", hash: "SHA-1" };
  const cryptoKey = await crypto.subtle.importKey("raw", key, algorithm, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", cryptoKey, message);
  return new Uint8Array(signature);
}

function base32Decode(input: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const output = new Uint8Array(Math.floor((input.length * 5) / 8));

  let bits = 0;
  let value = 0;
  let index = 0;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (char === "=") break;

    const charIndex = alphabet.indexOf(char.toUpperCase());
    if (charIndex === -1) throw new Error("Invalid character in base32 string");

    value = (value << 5) | charIndex;
    bits += 5;

    if (bits >= 8) {
      bits -= 8;
      output[index++] = (value >>> bits) & 0xff;
    }
  }

  return output.slice(0, index);
}

async function generateTOTP(secret: string, timeStep: number = 30): Promise<string> {
  const encoder = new TextEncoder();
  const secretBytes = base32Decode(secret);

  const time = Math.floor(Date.now() / 1000 / timeStep);
  const timeBytes = new Uint8Array(8);
  for (let i = 7; i >= 0; i--) {
    timeBytes[i] = time & 0xff;
  }

  const hmacResult = await hmacSha1(secretBytes, timeBytes);

  const offset = hmacResult[hmacResult.length - 1] & 0xf;
  const code =
    ((hmacResult[offset] & 0x7f) << 24) |
    ((hmacResult[offset + 1] & 0xff) << 16) |
    ((hmacResult[offset + 2] & 0xff) << 8) |
    (hmacResult[offset + 3] & 0xff);

  const totp = (code % 1000000).toString().padStart(6, "0");
  return totp;
}

async function verifyTOTP(secret: string, code: string, window: number = 1): Promise<boolean> {
  const secretBytes = base32Decode(secret);
  const codeNum = parseInt(code, 10);

  const timeStep = 30;
  const now = Math.floor(Date.now() / 1000);

  for (let i = -window; i <= window; i++) {
    const time = Math.floor(now / timeStep) + i;
    const timeBytes = new Uint8Array(8);

    for (let j = 7; j >= 0; j--) {
      timeBytes[j] = time & 0xff;
    }

    const hmacResult = await hmacSha1(secretBytes, timeBytes);
    const offset = hmacResult[hmacResult.length - 1] & 0xf;
    const codeValue =
      ((hmacResult[offset] & 0x7f) << 24) |
      ((hmacResult[offset + 1] & 0xff) << 16) |
      ((hmacResult[offset + 2] & 0xff) << 8) |
      (hmacResult[offset + 3] & 0xff);

    const totp = codeValue % 1000000;

    if (totp === codeNum) {
      return true;
    }
  }

  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { userId, secret, code, backupCodes }: VerifyRequest = await req.json();

    if (!userId || !secret || !code) {
      return new Response(JSON.stringify({ error: "Missing required parameters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isValid = await verifyTOTP(secret, code);

    if (!isValid) {
      return new Response(JSON.stringify({ error: "Invalid verification code" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase configuration");
    }

    const response = await fetch(`${supabaseUrl}/rest/v1/two_factor_auth`, {
      method: "POST",
      headers: {
        apikey: supabaseServiceKey,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        user_id: userId,
        enabled: true,
        secret,
        backup_codes: backupCodes,
        updated_at: new Date().toISOString(),
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error("Database error:", error);
      throw new Error("Failed to save 2FA settings");
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error verifying 2FA setup:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Failed to verify 2FA setup" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
