import { useState, useRef } from 'react';
import { Camera, Upload, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

interface ProfilePictureUploadProps {
  currentAvatarUrl?: string | null;
  onUploadComplete?: (url: string) => void;
}

export default function ProfilePictureUpload({ currentAvatarUrl, onUploadComplete }: ProfilePictureUploadProps) {
  const { user, refreshProfile } = useAuth();
  const { addToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndPreviewFile = (file: File): boolean => {
    if (!file.type.startsWith('image/')) {
      addToast({
        type: 'error',
        title: 'Invalid file',
        message: 'Please select an image file',
      });
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      addToast({
        type: 'error',
        title: 'File too large',
        message: 'File size must be less than 5MB',
      });
      return false;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    return true;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !validateAndPreviewFile(file)) return;
    await uploadAvatar(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (!file || !validateAndPreviewFile(file)) return;
    await uploadAvatar(file);
  };

  const uploadAvatar = async (file: File) => {
    try {
      setUploading(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${user?.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      const { error: updateError, data: updateData } = await supabase
        .from('profiles')
        .update({ avatar_url: publicUrl })
        .eq('id', user?.id)
        .select();

      if (updateError) throw updateError;
      if (!updateData || updateData.length === 0) {
        throw new Error('Failed to update profile picture');
      }

      await new Promise(resolve => setTimeout(resolve, 500));
      await refreshProfile();
      setPreview(null);
      onUploadComplete?.(publicUrl);
      addToast({
        type: 'success',
        title: 'Photo uploaded',
        duration: 2000,
      });
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Upload failed',
        message: error?.message || 'Could not upload avatar',
      });
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      await supabase
        .from('profiles')
        .update({ avatar_url: null })
        .eq('id', user?.id);

      await new Promise(resolve => setTimeout(resolve, 500));
      await refreshProfile();
      setPreview(null);
      onUploadComplete?.(null as any);
    } catch (error: any) {
      addToast({
        type: 'error',
        title: 'Failed to remove avatar',
        message: error?.message || 'Could not remove avatar',
      });
    }
  };

  const displayUrl = preview || currentAvatarUrl || null;

  return (
    <div className="flex items-center gap-6">
      <div className="relative group">
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`w-24 h-24 rounded-full overflow-hidden flex items-center justify-center text-white text-3xl font-bold shadow-lg transition-all ${
            dragActive
              ? 'bg-gradient-to-br from-rose-400 via-fuchsia-400 to-pink-400 scale-105'
              : 'bg-gradient-to-br from-rose-500 via-fuchsia-500 to-pink-500'
          }`}
        >
          {displayUrl ? (
            <img src={displayUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <Camera className="w-10 h-10" />
          )}
        </div>

        {displayUrl && !uploading && (
          <button
            onClick={removeAvatar}
            className="absolute -top-2 -right-2 p-1.5 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors shadow-lg"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
        >
          {uploading ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Upload className="w-6 h-6 text-white" />
          )}
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />

      <div>
        <h3 className="font-semibold dark:text-white text-gray-900 mb-1">Profile Picture</h3>
        <p className="text-sm dark:text-slate-400 text-gray-600 mb-2">
          PNG, JPG up to 5MB
        </p>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="px-4 py-2 rounded-lg bg-gradient-to-r from-rose-500 to-pink-500 text-white font-medium hover:shadow-lg hover:shadow-pink-500/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {uploading ? 'Uploading...' : 'Change Picture'}
        </button>
      </div>
    </div>
  );
}
