/** For tests: takes the place of @/lib/content/r2 and keeps the files in memory. */
import { Readable } from 'stream';

interface Upload {
  key: string;
  parts: Map<number, Uint8Array>;
}

export const uploads = new Map<string, Upload>();
export const objects = new Map<string, Uint8Array>();

export function resetStorage() {
  uploads.clear();
  objects.clear();
}

const need = (id: string) => {
  const upload = uploads.get(id);
  if (!upload) throw Object.assign(new Error('gone'), { name: 'NoSuchUpload' });
  return upload;
};

export const isStorageConfigured = () => true;
export const isUploadGone = (error: unknown) => (error as Error)?.name === 'NoSuchUpload';

export async function createUpload(key: string) {
  const id = `up${uploads.size + 1}-${Math.random()}`;
  uploads.set(id, { key, parts: new Map() });
  return id;
}
export const signPart = async (_key: string, uploadId: string, part: number) => `mem://${uploadId}/${part}/${Math.random()}`;
export const listParts = async (_key: string, uploadId: string) =>
  Array.from(need(uploadId).parts, ([partNumber, bytes]) => ({ partNumber, size: bytes.length, etag: `e${partNumber}` }));
export async function completeUpload(key: string, uploadId: string, parts: { partNumber: number }[]) {
  const upload = need(uploadId);
  const sorted = [...parts].sort((a, b) => a.partNumber - b.partNumber);
  objects.set(key, new Uint8Array(Buffer.concat(sorted.map((part) => upload.parts.get(part.partNumber)!))));
  uploads.delete(uploadId);
}
export const abortUpload = async (_key: string, uploadId: string) => void uploads.delete(uploadId);
export const objectSize = async (key: string) => objects.get(key)?.length ?? null;
export const signDownload = async (key: string) => `https://storage.test/${key}`;
export const signPreview = async (key: string) => `https://storage.test/${key}`;
export const putPreview = async (key: string, jpeg: Buffer) => void objects.set(key, new Uint8Array(jpeg));
export const deleteObject = async (key: string) => void objects.delete(key);
export async function openObject(key: string) {
  const bytes = objects.get(key);
  if (!bytes) throw Object.assign(new Error('The key does not exist'), { name: 'NoSuchKey' });
  return Readable.from([Buffer.from(bytes)]);
}
