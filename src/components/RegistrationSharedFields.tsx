import { useRef, useState } from 'react';
import { Button, Empty, Popconfirm, Table, message } from 'antd';
import { DeleteOutlined, PictureOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import type { MapLocation } from './AddressMap';
import type { CustomerAttachment } from './CustomerAttachments';
import type { CustomerPhoto } from './CustomerPhotos';

export const registrationAttachmentExtensions = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.csv',
  '.txt',
];

export function formatFileBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function extractMapCoordinates(raw: string): MapLocation | null {
  const text = raw.trim();
  const direct = text.match(/^(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)$/);
  if (direct) {
    const lat = Number(direct[1]);
    const lng = Number(direct[2]);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
  }
  try {
    const url = new URL(text);
    const decoded = decodeURIComponent(url.href);
    const match =
      decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
      decoded.match(/[?&](?:q|query|ll|mlat)=(-?\d+\.?\d*)[, ]+(-?\d+\.?\d*)/) ||
      decoded.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const lat = match ? Number(match[1]) : Number(url.searchParams.get('mlat'));
    const lng = match ? Number(match[2]) : Number(url.searchParams.get('mlon'));
    if (
      (match || (url.searchParams.has('mlat') && url.searchParams.has('mlon'))) &&
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      Math.abs(lat) <= 90 &&
      Math.abs(lng) <= 180
    ) {
      return { lat, lng };
    }
  } catch {
    // Ignore invalid URL and allow caller to fall back to address lookup.
  }
  return null;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Shared profile photo uploader used across C, L, and P registration forms. */
export function RegistrationPhotoBlock({
  photo,
  required = false,
  onChange,
}: {
  photo: CustomerPhoto | null;
  required?: boolean;
  onChange: (photo: CustomerPhoto | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      message.error(`${file.name}: choose a JPG, PNG, or WebP image.`);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      message.error(`${file.name}: maximum size is 2 MB.`);
      return;
    }
    try {
      const url = await readAsDataUrl(file);
      onChange({
        id: crypto.randomUUID(),
        name: file.name,
        url,
        uploadedAt: new Date().toISOString(),
      });
    } catch {
      message.error(`Could not load ${file.name}.`);
    }
  };

  return (
    <div className="prospect-photo-block">
      <div className="prospect-photo-label">
        Profile Photo {required && <span className="prospect-required">*</span>}
      </div>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Upload profile photo"
        onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          void handleFile(file);
        }}
      />
      <div className="prospect-photo-box">
        {photo ? (
          <img src={photo.url} alt={photo.name} />
        ) : (
          <PictureOutlined className="prospect-photo-placeholder" />
        )}
      </div>
      <div className="prospect-photo-actions">
        <Button icon={<PlusOutlined />} onClick={() => inputRef.current?.click()}>
          {photo ? 'Change Photo' : 'Upload Photo'}
        </Button>
        {photo && (
          <Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove profile photo" onClick={() => onChange(null)} />
        )}
      </div>
      <span className="prospect-photo-hint">JPG, PNG or WebP · up to 2 MB</span>
    </div>
  );
}

/** Shared attachments card used across C, L, and P registration forms. */
export function RegistrationAttachmentsSection({
  attachments,
  required = false,
  className = '',
  onChange,
}: {
  attachments: CustomerAttachment[];
  required?: boolean;
  className?: string;
  onChange: (files: CustomerAttachment[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    try {
      const next = [...attachments];
      let totalSize = next.reduce((sum, item) => sum + item.size, 0);
      for (const file of files) {
        if (next.length >= 10) {
          message.error('Maximum 10 attachments allowed.');
          break;
        }
        const lower = file.name.toLowerCase();
        if (!registrationAttachmentExtensions.some(ext => lower.endsWith(ext))) {
          message.error(`${file.name}: unsupported file format.`);
          continue;
        }
        if (file.size > 2 * 1024 * 1024) {
          message.error(`${file.name}: maximum size is 2 MB per file.`);
          continue;
        }
        if (totalSize + file.size > 3 * 1024 * 1024) {
          message.error(`${file.name}: exceeds 3 MB total attachment limit.`);
          continue;
        }
        const url = await readAsDataUrl(file);
        totalSize += file.size;
        next.push({
          id: crypto.randomUUID(),
          name: file.name,
          type: file.name.split('.').pop()?.trim().toUpperCase() || file.type || 'FILE',
          size: file.size,
          url,
          uploadedBy: 'Admin Admin',
          uploadedAt: new Date().toISOString(),
        });
      }
      onChange(next);
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className={`customer-form-section ${className}`.trim()}>
      <h3>
        Attachments {required && <span className="prospect-required">*</span>}
      </h3>
      <div className="customer-form-table-wrap">
        <input
          ref={inputRef}
          hidden
          type="file"
          multiple
          accept={registrationAttachmentExtensions.join(',')}
          aria-label="Add registration attachments"
          onChange={event => {
            const files = Array.from(event.target.files || []);
            event.target.value = '';
            void handleFiles(files);
          }}
        />
        <Button icon={<UploadOutlined />} loading={uploading} onClick={() => inputRef.current?.click()}>
          Add Attachments
        </Button>
        <p className="prospect-attachment-hint">Up to 10 files · 2 MB each · 3 MB total (PDF, Office docs, CSV, TXT, or images)</p>
        {attachments.length > 0 ? (
          <Table
            rowKey="id"
            size="small"
            pagination={false}
            scroll={{ x: 460 }}
            dataSource={attachments}
            columns={[
              { title: 'File Name', dataIndex: 'name' },
              { title: 'Type', dataIndex: 'type', width: 75 },
              { title: 'Size', dataIndex: 'size', width: 90, render: (size: number) => formatFileBytes(size) },
              {
                title: 'Actions',
                key: 'actions',
                width: 80,
                render: (_, row) => (
                  <Popconfirm
                    title="Remove this attachment?"
                    onConfirm={() => onChange(attachments.filter(item => item.id !== row.id))}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${row.name}`} />
                  </Popconfirm>
                ),
              },
            ]}
          />
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No attachments uploaded yet" />
        )}
      </div>
    </section>
  );
}
