import { useEffect, useId, useRef } from 'react';
import { CircleAlertIcon, ImagePlusIcon, XIcon } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';
import { api, unwrap } from '@/lib/api';

export interface Photo {
  key: string;
  preview: string;
  url?: string;
  state: 'uploading' | 'done' | 'failed';
}

const MAX_PHOTOS = 6;
const MAX_EDGE = 1600;

/** Phones take large photos. Shrink them before upload, for weak networks. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 800_000) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/jpeg', 0.82));
  } catch {
    return file;
  }
}

async function upload(blob: Blob) {
  const res = await unwrap(
    api.POST('/uploads', {
      // The contract types the file as a string. The browser sends the real file.
      body: { file: blob as unknown as string },
      bodySerializer: (body) => {
        const form = new FormData();
        form.append('file', body.file as unknown as Blob, 'photo.jpg');
        return form;
      },
    }),
  );
  return res.url;
}

/**
 * Dashed "Add photos" box (DD-026, taste: dashed border means "add here"),
 * then a grid of photos with remove buttons. Uploads start at once.
 */
export function PhotoPicker({ photos, onChange }: { photos: Photo[]; onChange: (update: (p: Photo[]) => Photo[]) => void }) {
  const inputId = useId();
  const latest = useRef(photos);
  latest.current = photos;

  // Free the preview images when the form closes.
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.preview)), []);

  async function add(files: FileList | null) {
    if (!files) return;
    const room = MAX_PHOTOS - latest.current.length;
    for (const file of Array.from(files).slice(0, room)) {
      const key = crypto.randomUUID();
      onChange((list) => [...list, { key, preview: URL.createObjectURL(file), state: 'uploading' }]);
      try {
        const url = await upload(await shrink(file));
        onChange((list) => list.map((p) => (p.key === key ? { ...p, url, state: 'done' } : p)));
      } catch {
        onChange((list) => list.map((p) => (p.key === key ? { ...p, state: 'failed' } : p)));
      }
    }
  }

  function remove(photo: Photo) {
    URL.revokeObjectURL(photo.preview);
    onChange((list) => list.filter((p) => p.key !== photo.key));
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-10">
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-10">
          {photos.map((p, i) => (
            <li key={p.key} className="relative overflow-hidden rounded-10 bg-surface">
              <img src={p.preview} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" />
              {p.state !== 'done' && (
                <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-foreground/50 text-13 font-medium text-field">
                  {p.state === 'uploading' ? <Spinner /> : <CircleAlertIcon aria-hidden="true" className="size-20" />}
                  {p.state === 'uploading' ? 'Uploading' : 'Failed'}
                </span>
              )}
              <button
                type="button"
                onClick={() => remove(p)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-0 right-0 flex size-44 items-center justify-center"
              >
                <span className="flex size-27 items-center justify-center rounded-full bg-field shadow-float">
                  <XIcon aria-hidden="true" className="size-16" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!full && (
        <label
          htmlFor={inputId}
          className="flex cursor-pointer flex-col items-center gap-6 rounded-17 border-2 border-dashed border-input px-27 py-27 text-center hover:bg-surface has-focus-visible:ring-2 has-focus-visible:ring-ring"
        >
          <ImagePlusIcon aria-hidden="true" className="size-27 text-primary-strong" />
          <span className="text-16 font-semibold text-primary-strong">{photos.length ? 'Add more photos' : 'Add photos'}</span>
          <span className="text-13 text-muted-foreground">
            Show the door, the inside and the cooling unit. Up to {MAX_PHOTOS} photos.
          </span>
          <input
            id={inputId}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(e) => {
              void add(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      )}
    </div>
  );
}
