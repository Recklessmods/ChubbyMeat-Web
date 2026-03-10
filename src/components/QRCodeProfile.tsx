import { useState, useEffect } from 'react';
import { QrCode, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function QRCodeProfile({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const [qrCodeUrl, setQrCodeUrl] = useState('');

  useEffect(() => {
    if (user) {
      const profileUrl = `${window.location.origin}/profile/${user.id}`;
      setQrCodeUrl(`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(profileUrl)}`);
    }
  }, [user]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg p-8 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white flex items-center gap-2">
            <QrCode className="w-6 h-6" />
            Your QR Code
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-300" />
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg mb-6">
          {qrCodeUrl && (
            <img
              src={qrCodeUrl}
              alt="Profile QR Code"
              className="w-full h-auto"
            />
          )}
        </div>

        <p className="text-gray-400 text-center text-sm">
          Let friends scan this code to quickly add you
        </p>
      </div>
    </div>
  );
}
