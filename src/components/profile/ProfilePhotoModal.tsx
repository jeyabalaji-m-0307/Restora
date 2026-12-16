import React, { useRef, useState } from 'react';
import { Camera, CheckCircle2, RotateCcw, Trash2, Upload, UserRound } from 'lucide-react';
import { CrystalPrimaryButton, CrystalSecondaryButton, GlassModal } from '../crystal';
import {
  validateProfilePhotoFile,
} from '../../services/payments/paymentRules';

export interface ProfilePhotoModalProps {
  open: boolean;
  onClose: () => void;
  currentPhoto: string | null;
  customerName: string;
  onSavePhoto: (dataUrl: string) => void | Promise<void>;
  onSaveFile?: (file: File) => Promise<{ error: string | null }>;
  onRemovePhoto: () => void | Promise<void>;
}

export const ProfilePhotoModal: React.FC<ProfilePhotoModalProps> = ({
  open,
  onClose,
  currentPhoto,
  customerName,
  onSavePhoto,
  onSaveFile,
  onRemovePhoto,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentPhoto);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const initials = customerName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const handleFile = (file: File | undefined | null) => {
    if (!file) return;
    const validation = validateProfilePhotoFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid image file.');
      return;
    }

    setError(null);
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
        setSelectedFileName(file.name);
      }
    };
    reader.onerror = () => {
      setError('Could not read the selected image. Please try another file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setError(null);
    if (!previewUrl) {
      setSaving(true);
      await onRemovePhoto();
      setSaving(false);
      onClose();
      return;
    }
    if (selectedFile && onSaveFile) {
      setSaving(true);
      const res = await onSaveFile(selectedFile);
      setSaving(false);
      if (res.error) {
        setError(res.error);
        return;
      }
      setSelectedFile(null);
      onClose();
      return;
    }
    await onSavePhoto(previewUrl);
    onClose();
  };

  const handleRestoreDefault = () => {
    setPreviewUrl(null);
    setSelectedFile(null);
    setSelectedFileName(null);
    setError(null);
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Profile Picture Management"
      subtitle="Upload a JPEG, PNG, or WebP photo up to 5 MB."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        {/* Live Circular Preview */}
        <div className="flex flex-col items-center gap-3 py-2">
          <div className="relative h-28 w-28 rounded-full overflow-hidden border-2 border-[#6F4E37]/30 dark:border-[#E6E0F0]/35 shadow-xl bg-gradient-to-br from-[#6F4E37] to-[#4A3323] flex items-center justify-center">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={`${customerName} avatar preview`}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-white">
                <UserRound className="h-8 w-8 text-[#E6E0F0]" />
                <span className="text-xs font-extrabold tracking-wide mt-0.5">{initials || 'RS'}</span>
              </div>
            )}
          </div>
          <p className="text-xs text-[var(--role-text-muted)]">
            {selectedFileName
              ? `Ready to save: ${selectedFileName}`
              : previewUrl
              ? 'Current profile picture'
              : 'Using RESTORA default monogram avatar'}
          </p>
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
            isDragging
              ? 'border-[#6F4E37] bg-[#E6E0F0]/60 dark:bg-white/10'
              : 'border-[#6F4E37]/25 dark:border-white/20 bg-white/50 dark:bg-white/5'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => handleFile(e.target.files?.[0])}
            className="hidden"
            aria-label="Choose profile photo from device"
          />
          <Upload className="h-6 w-6 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto mb-2" />
          <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
            Drop an image here or browse from your device
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)] mt-1">
            JPEG, PNG, or WebP · Max size 5 MB · Stored securely in Supabase Storage
          </p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Camera className="h-3.5 w-3.5" />}
              onClick={() => fileInputRef.current?.click()}
            >
              Choose Photo
            </CrystalSecondaryButton>
            {previewUrl && (
              <CrystalSecondaryButton
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={handleRestoreDefault}
              >
                Restore Default Avatar
              </CrystalSecondaryButton>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl px-4 py-3 bg-[#9E3A33]/12 border border-[#9E3A33]/30 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]"
          >
            {error}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
          {currentPhoto ? (
            <button
              type="button"
              onClick={() => {
                onRemovePhoto();
                setPreviewUrl(null);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E3A33] dark:text-[#F4A6A0] hover:underline cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Remove Photo</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <CrystalSecondaryButton size="sm" onClick={onClose}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
              onClick={handleSave}
              isLoading={saving}
            >
              Save Photo
            </CrystalPrimaryButton>
          </div>
        </div>
      </div>
    </GlassModal>
  );
};
