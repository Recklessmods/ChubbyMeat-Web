import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailRequest {
  recipientId: string;
  subject: string;
  type: 'friend_request' | 'message' | 'group_message' | 'friend_accepted' | 'call_missed';
  data: {
    senderName?: string;
    messagePreview?: string;
    timestamp?: string;
    appUrl?: string;
  };
}

function generateEmailHTML(type: string, data: any): string {
  const baseStyle = `
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f4f4f4; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .header { text-align: center; margin-bottom: 30px; }
    .logo { font-size: 32px; font-weight: bold; color: #10b981; margin-bottom: 10px; }
    .content { margin-bottom: 30px; }
    .button { display: inline-block; padding: 12px 24px; background-color: #10b981; color: white; text-decoration: none; border-radius: 6px; font-weight: 500; margin: 20px 0; }
    .footer { text-align: center; font-size: 12px; color: #666; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
  `;

  let content = '';

  switch (type) {
    case 'friend_request':
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>New Friend Request</h2>
        </div>
        <div class="content">
          <p>Hi there!</p>
          <p><strong>${data.senderName}</strong> wants to connect with you on ChubbyMeat.</p>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">View Request</a>
          </p>
        </div>
      `;
      break;

    case 'friend_accepted':
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>Friend Request Accepted</h2>
        </div>
        <div class="content">
          <p>Great news!</p>
          <p><strong>${data.senderName}</strong> accepted your friend request. You can now message and call each other.</p>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">Start Chatting</a>
          </p>
        </div>
      `;
      break;

    case 'message':
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>New Message</h2>
        </div>
        <div class="content">
          <p>You have a new message from <strong>${data.senderName}</strong>:</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
            ${data.messagePreview}
          </div>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">Reply Now</a>
          </p>
        </div>
      `;
      break;

    case 'group_message':
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>New Group Message</h2>
        </div>
        <div class="content">
          <p>You have a new message in a group from <strong>${data.senderName}</strong>:</p>
          <div style="background: #f9f9f9; padding: 15px; border-radius: 6px; margin: 20px 0;">
            ${data.messagePreview}
          </div>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">View Message</a>
          </p>
        </div>
      `;
      break;

    case 'call_missed':
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>Missed Call</h2>
        </div>
        <div class="content">
          <p>You missed a call from <strong>${data.senderName}</strong>.</p>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">Call Back</a>
          </p>
        </div>
      `;
      break;

    default:
      content = `
        <div class="header">
          <div class="logo">ChubbyMeat</div>
          <h2>Notification</h2>
        </div>
        <div class="content">
          <p>You have a new notification on ChubbyMeat.</p>
          <p style="text-align: center;">
            <a href="${data.appUrl || 'https://chubbymeat.com'}" class="button">View Notification</a>
          </p>
        </div>
      `;
  }

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>${baseStyle}</style>
    </head>
    <body>
      <div class="container">
        ${content}
        <div class="footer">
          <p>ChubbyMeat - Connecting Communities</p>
          <p>You're receiving this email because you have notifications enabled in your settings.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { recipientId, subject, type, data }: EmailRequest = await req.json();

    if (!recipientId || !subject || !type) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: recipientId, subject, type' }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase configuration');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user }, error: userError } = await supabase.auth.admin.getUserById(recipientId);

    if (userError || !user?.email) {
      console.error('Failed to fetch user email:', userError);
      return new Response(
        JSON.stringify({ error: 'User not found or has no email' }),
        {
          status: 404,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const emailHTML = generateEmailHTML(type, data);
    const resendApiKey = Deno.env.get('RESEND_API_KEY');

    if (!resendApiKey) {
      console.log('Email would be sent to:', user.email, 'Subject:', subject);
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Email queued (no API key configured)',
          preview: emailHTML
        }),
        {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const emailResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'ChubbyMeat <notifications@chubbymeat.com>',
        to: [user.email],
        subject: subject,
        html: emailHTML,
      }),
    });

    if (!emailResponse.ok) {
      const error = await emailResponse.text();
      throw new Error(`Failed to send email: ${error}`);
    }

    const result = await emailResponse.json();

    return new Response(
      JSON.stringify({ success: true, emailId: result.id }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Error sending email:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
