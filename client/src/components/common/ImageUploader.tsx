import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from './Button';

interface ImageUploaderProps {
  currentUrl?: string | null;
  label?: string;
  loading?: boolean;
  onUpload: (file: File) => Promise<void>;
  onRemove?: () => Promise<void>;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  currentUrl,
  label = 'Image',
  loading = false,
  onUpload,
  onRemove,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const displayUrl = previewUrl || currentUrl;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported format. Use PNG, JPEG, WEBP, or SVG.');
      return;
    }

    if (file.size > MAX_BYTES) {
      setError('Image must be 5 MB or smaller.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    try {
      await onUpload(file);
    } catch {
      setPreviewUrl(null);
    } finally {
      URL.revokeObjectURL(objectUrl);
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
      <div
        style={{
          width: 72,
          height: 72,
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-color)',
          background: 'var(--surface-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          flexShrink: 0,
        }}
      >
        {displayUrl ? (
          <img
            src={displayUrl}
            alt={label}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <ImageIcon size={26} color="var(--text-muted)" />
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={14} /> {currentUrl ? `Replace ${label}` : `Upload ${label}`}
          </Button>
          {currentUrl && onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={loading}
              onClick={onRemove}
            >
              <Trash2 size={14} /> Remove
            </Button>
          )}
        </div>
        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          PNG, JPEG, WEBP, or SVG up to 5 MB.
        </span>
        {error && <span style={{ fontSize: '0.8rem', color: 'var(--error)' }}>{error}</span>}
      </div>
    </div>
  );
};
