/** File rules shared by the browser uploader and the upload API. */

const MIB = 1024 * 1024;

export const MAX_FILE_BYTES = 20 * 1024 * MIB;
/** R2 needs every part but the last to be the same size, at least 5 MiB, and at most 10,000 parts. */
export const PART_BYTES = 10 * MIB;
export const MAX_PARTS_PER_SIGN = 20;

// The stored content type comes from this list, never from the browser, so an
// upload can never be served back as a web page or script.
const TYPES: Record<string, { contentType: string; kind: 'video' | 'image' }> = {
  mp4: { contentType: 'video/mp4', kind: 'video' },
  m4v: { contentType: 'video/x-m4v', kind: 'video' },
  mov: { contentType: 'video/quicktime', kind: 'video' },
  webm: { contentType: 'video/webm', kind: 'video' },
  jpg: { contentType: 'image/jpeg', kind: 'image' },
  jpeg: { contentType: 'image/jpeg', kind: 'image' },
  png: { contentType: 'image/png', kind: 'image' },
  webp: { contentType: 'image/webp', kind: 'image' },
  heic: { contentType: 'image/heic', kind: 'image' },
  heif: { contentType: 'image/heif', kind: 'image' },
  dng: { contentType: 'image/x-adobe-dng', kind: 'image' },
};

export const ACCEPTED_EXTENSIONS = Object.keys(TYPES);

export function fileType(filename: string) {
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  return Object.prototype.hasOwnProperty.call(TYPES, extension) && filename.includes('.')
    ? { extension, ...TYPES[extension] }
    : null;
}

export function partCount(size: number, partSize: number): number {
  return Math.ceil(size / partSize);
}

/** Exact number of bytes part `partNumber` (counted from 1) must hold. */
export function expectedPartBytes(size: number, partSize: number, partNumber: number): number {
  return partNumber < partCount(size, partSize) ? partSize : size - partSize * (partNumber - 1);
}

export function formatBytes(bytes: number): string {
  if (bytes < MIB) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * MIB) return `${(bytes / MIB).toFixed(1)} MB`;
  return `${(bytes / (1024 * MIB)).toFixed(2)} GB`;
}

/** What the footage shows. "final" is a finished cut, ready to post. */
export const STAGES = ['before', 'during', 'after', 'final', 'other'] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_NAMES: Record<Stage, string> = {
  before: 'Before',
  during: 'During',
  after: 'After',
  final: 'Final cut',
  other: 'Other',
};

const MAX_TAGS = 20;

/** Lower case, single spaces, no duplicates: "Oven " and "oven" are one tag. */
export function cleanTags(tags: string[]): string[] {
  const clean = tags.map((tag) => tag.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 40)).filter(Boolean);
  return Array.from(new Set(clean)).slice(0, MAX_TAGS);
}
