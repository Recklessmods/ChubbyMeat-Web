import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useToast } from '../contexts/ToastContext';
import { Upload, X } from 'lucide-react';

interface ProfilePhoto {
  id: string;
  photo_url: string;
  display_order: number;
  is_verified: boolean;
}

interface ProfilePhotoManagerProps {
  userId: string;
  isOwnProfile: boolean;
}

export default function ProfilePhotoManager({ userId, isOwnProfile }: ProfilePhotoManagerProps) {
  const [photos, setPhotos] = useState<ProfilePhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addToast } = useToast();

  useEffect(() => {
    loadPhotos();
  }, [userId]);

  const loadPhotos = async () => {
    try {
      const { data } = await supabase
        .from('profile_photos')
        .select('*')
        .eq('user_id', userId)
        .order('display_order', { ascending: true });

      if (data) {
        setPhotos(data);
      }
    } catch (error) {
      console.error('Failed to load photos:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateFile = (file: File): boolean => {
    if (!file.type.startsWith('image/')) {
      addToast({
        type: 'error',
        title: 'Invalid file',
        message: 'Please select an image file',
      });
      return false;
    }

    if (file.size > 10 * 1024 * 1024) {
      addToast({
        type: 'error',
        title: 'File too large',
        message: 'File size must be less than 10MB',
      });
      return false;
    }

    return true;
  };

  const uploadPhoto = async (file: File) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Not authenticated');
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(filePath);

      const newOrder = Math.max(...photos.map(p => p.display_order), -1) + 1;

      const { error: dbError } = await supabase
        .from('profile_photos')
        .insert({
          user_id: user.id,
          photo_url: publicUrl,
          display_order: newOrder,
        });

      if (dbError) throw dbError;

      return true;
    } catch (error) {
      console.error('Failed to upload photo:', error);
      addToast({
        type: 'error',
        title: 'Upload failed',
        message: error instanceof Error ? error.message : 'Could not upload photo',
      });
      return false;
    }
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (validateFile(file)) {
        const success = await uploadPhoto(file);
        if (success) successCount++;
      }
    }

    if (successCount > 0) {
      await loadPhotos();
      addToast({
        type: 'success',
        title: 'Upload complete',
        message: `${successCount} photo${successCount !== 1 ? 's' : ''} uploaded`,
        duration: 2000,
      });
    }

    setUploading(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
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

    const files = e.dataTransfer.files;
    if (!files) return;

    setUploading(true);
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (validateFile(file)) {
        const success = await uploadPhoto(file);
        if (success) successCount++;
      }
    }

    if (successCount > 0) {
      await loadPhotos();
      addToast({
        type: 'success',
        title: 'Upload complete',
        message: `${successCount} photo${successCount !== 1 ? 's' : ''} uploaded`,
        duration: 2000,
      });
    }

    setUploading(false);
  };

  const deletePhoto = async (photoId: string) => {
    try {
      const { error } = await supabase.from('profile_photos').delete().eq('id', photoId);
      if (error) throw error;

      addToast({
        type: 'success',
        title: 'Photo deleted',
        duration: 2000,
      });
      await loadPhotos();
    } catch (error) {
      console.error('Failed to delete photo:', error);
      addToast({
        type: 'error',
        title: 'Failed to delete photo',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  };

  if (loading) return <div className="text-slate-400">Loading photos...</div>;

  return (
    <div className="space-y-6">
      {isOwnProfile && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`p-8 rounded-2xl border-2 border-dashed transition-all ${
            dragActive
              ? 'border-rose-500 bg-rose-500/10'
              : 'border-white/20 bg-white/5 hover:border-white/40 hover:bg-white/10'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            onChange={handleFileSelect}
            disabled={uploading}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="w-full flex flex-col items-center justify-center gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="p-3 rounded-lg bg-gradient-to-br from-rose-500/20 to-pink-500/20">
              <Upload className="w-6 h-6 text-rose-400" />
            </div>
            <div>
              <p className="font-semibold text-white">
                {uploading ? 'Uploading photos...' : 'Drop photos here or click to select'}
              </p>
              <p className="text-sm text-slate-400 mt-1">
                {uploading ? 'Please wait...' : 'PNG, JPG, WebP up to 10MB each. Upload multiple at once!'}
              </p>
            </div>
          </button>
        </div>
      )}

      {photos.length > 0 && (
        <div>
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">
            Your Photos ({photos.length})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {photos.map(photo => (
              <div key={photo.id} className="relative group">
                <img
                  src={photo.photo_url}
                  alt="Profile"
                  className="w-full aspect-square rounded-lg object-cover border border-white/10 group-hover:border-rose-500/50 transition-colors"
                />
                {isOwnProfile && (
                  <button
                    onClick={() => deletePhoto(photo.id)}
                    className="absolute -top-2 -right-2 p-1.5 rounded-full bg-red-500 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-all shadow-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                {photo.is_verified && (
                  <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-green-500 text-xs text-white font-semibold">
                    Verified
                  </div>
                )}
                {photos.length > 0 && photo.display_order === 0 && (
                  <div className="absolute bottom-2 left-2 px-2 py-1 rounded-full bg-blue-500 text-xs text-white font-semibold">
                    Primary
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {photos.length === 0 && isOwnProfile && (
        <div className="text-center py-8 text-slate-400">
          No photos yet. Upload your first one to get started!
        </div>
      )}

      {photos.length === 0 && !isOwnProfile && (
        <div className="text-center py-8 text-slate-400">
          No photos yet
        </div>
      )}
    </div>
  );
}
