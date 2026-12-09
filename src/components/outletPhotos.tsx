import { useRef } from 'react';
import { Button, Image, Tooltip, message } from 'antd';
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons';

export type OutletPhoto = {
  id: string;
  name: string;
  url: string;
  uploadedAt: string;
};

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Generate a lightweight local SVG preview representing an outlet display or POSM placement. */
export function makeOutletSamplePhoto(label: string, zone: string, accent: string, bg: string): string {
  const safeLabel = escapeXml(label);
  const safeZone = escapeXml(zone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">
    <rect width="640" height="420" fill="${bg}"/>
    <rect x="40" y="36" width="560" height="348" rx="14" fill="#ffffff" stroke="#e5e5e5" stroke-width="2"/>
    <rect x="72" y="68" width="496" height="54" rx="8" fill="${accent}"/>
    <text x="92" y="102" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#ffffff">${safeLabel}</text>
    <rect x="72" y="146" width="496" height="12" rx="4" fill="#e6e2cc"/>
    <rect x="88" y="166" width="84" height="58" rx="6" fill="#f7f3dd" stroke="${accent}" stroke-width="2"/>
    <rect x="188" y="166" width="84" height="58" rx="6" fill="#f7f3dd" stroke="${accent}" stroke-width="2"/>
    <rect x="288" y="166" width="84" height="58" rx="6" fill="#f7f3dd" stroke="${accent}" stroke-width="2"/>
    <rect x="388" y="166" width="84" height="58" rx="6" fill="#f7f3dd" stroke="${accent}" stroke-width="2"/>
    <rect x="488" y="166" width="64" height="58" rx="6" fill="#f7f3dd" stroke="${accent}" stroke-width="2"/>
    <rect x="72" y="232" width="496" height="12" rx="4" fill="#e6e2cc"/>
    <rect x="88" y="252" width="110" height="54" rx="6" fill="#f0f4f8" stroke="#94a3b8" stroke-width="2"/>
    <rect x="214" y="252" width="110" height="54" rx="6" fill="#f0f4f8" stroke="#94a3b8" stroke-width="2"/>
    <rect x="340" y="252" width="110" height="54" rx="6" fill="#f0f4f8" stroke="#94a3b8" stroke-width="2"/>
    <rect x="466" y="252" width="86" height="54" rx="6" fill="#f0f4f8" stroke="#94a3b8" stroke-width="2"/>
    <rect x="72" y="314" width="496" height="12" rx="4" fill="#e6e2cc"/>
    <text x="72" y="356" font-family="Inter, Arial, sans-serif" font-size="16" fill="#606060">${safeZone}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Validate and read uploaded image files into data URL photo records. */
export async function readOutletImageFiles(files: File[]): Promise<OutletPhoto[]> {
  const added: OutletPhoto[] = [];
  for (const file of files) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      message.error(`${file.name}: choose a JPG, PNG, WebP, or GIF image.`);
      continue;
    }
    if (file.size > 10 * 1024 * 1024) {
      message.error(`${file.name}: maximum size is 10 MB.`);
      continue;
    }
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      await new Promise<void>((resolve, reject) => {
        const image = new window.Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error('Invalid image'));
        image.src = url;
      });
      added.push({
        id: crypto.randomUUID(),
        name: file.name,
        url,
        uploadedAt: new Date().toISOString(),
      });
    } catch {
      message.error(`Could not load ${file.name}.`);
    }
  }
  return added;
}

/** Table cell showing outlet photo thumbnails with an inline attach button. */
export function OutletPhotoCell({
  photos,
  loading,
  onAttach,
}: {
  photos: OutletPhoto[];
  loading: boolean;
  onAttach: () => void;
}) {
  return (
    <div className="customer-space-photos-cell">
      {photos.length ? (
        <Image.PreviewGroup>
          <div className="customer-space-thumbs">
            {photos.map(photo => (
              <Image key={photo.id} src={photo.url} alt={photo.name} width={40} height={40} />
            ))}
          </div>
        </Image.PreviewGroup>
      ) : (
        <span className="customer-space-no-photo">No photo</span>
      )}
      <Tooltip title="Attach outlet photo">
        <Button size="small" className="no-print" icon={<UploadOutlined />} loading={loading} onClick={onAttach}>
          Attach
        </Button>
      </Tooltip>
    </div>
  );
}

/** Drawer photo attachment grid with upload and per-photo delete controls. */
export function OutletPhotoEditor({
  photos,
  uploading,
  onUpload,
  onRemove,
}: {
  photos: OutletPhoto[];
  uploading: boolean;
  onUpload: (files: File[]) => void;
  onRemove: (id: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        hidden
        aria-label="Upload outlet photos"
        onChange={event => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          onUpload(files);
        }}
      />
      <Button icon={<UploadOutlined />} loading={uploading} onClick={() => input.current?.click()}>
        Attach Photos
      </Button>
      {photos.length > 0 && (
        <Image.PreviewGroup>
          <div className="customer-photo-grid customer-space-drawer-photos">
            {photos.map(photo => (
              <figure className="customer-photo" key={photo.id}>
                <Image src={photo.url} alt={photo.name} />
                <figcaption>
                  <span title={photo.name}>{photo.name}</span>
                  <Button
                    type="text"
                    danger
                    icon={<DeleteOutlined />}
                    aria-label={`Remove ${photo.name}`}
                    onClick={() => onRemove(photo.id)}
                  />
                </figcaption>
              </figure>
            ))}
          </div>
        </Image.PreviewGroup>
      )}
    </>
  );
}
