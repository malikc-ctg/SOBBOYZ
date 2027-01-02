/** Makes the small picture of a file in the browser, which can read formats the server cannot. */

const SIZE = 640;
const GIVE_UP_MS = 25_000;

interface Source {
  id: string;
  kind: 'video' | 'image';
  /** The file when this browser just uploaded it; otherwise it is read from storage. */
  file?: Blob;
}

function once(target: EventTarget, event: string): Promise<void> {
  return new Promise((resolve, reject) => {
    target.addEventListener(event, () => resolve(), { once: true });
    target.addEventListener('error', () => reject(new Error('This browser cannot open the file')), { once: true });
  });
}

const giveUp = () =>
  new Promise<never>((_, reject) => setTimeout(() => reject(new Error('The file took too long to open')), GIVE_UP_MS));

function draw(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const scale = Math.min(1, SIZE / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  canvas.getContext('2d')!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** Videos often open with a black frame, and some phones draw one before they are ready. */
function isBlack(canvas: HTMLCanvasElement): boolean {
  const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < data.length; i += 4 * 97) {
    if (data[i] + data[i + 1] + data[i + 2] > 60) return false;
  }
  return true;
}

async function captureImage(url: string, remote: boolean) {
  const image = new Image();
  if (remote) image.crossOrigin = 'anonymous';
  image.src = url;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  return { canvas: draw(image, width, height), width, height, durationMs: null };
}

async function captureVideo(url: string, remote: boolean) {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  if (remote) video.crossOrigin = 'anonymous';
  try {
    const opened = once(video, 'loadedmetadata');
    video.src = url;
    video.load();
    await opened;
    // iPhones only decode pictures of a video that has started playing.
    await video.play().catch(() => {});
    video.pause();

    const { videoWidth: width, videoHeight: height } = video;
    if (!width || !height) throw new Error('This browser cannot show the video');
    const seconds = Number.isFinite(video.duration) ? video.duration : 0;
    let canvas: HTMLCanvasElement | null = null;
    for (const at of [Math.min(1, seconds * 0.1), seconds * 0.35, seconds * 0.7]) {
      const ready = once(video, 'seeked');
      // Setting the time it is already at would never report "seeked".
      video.currentTime = Math.abs(video.currentTime - at) < 0.01 ? at + 0.05 : at;
      await ready;
      await new Promise((resolve) => setTimeout(resolve, 80));
      canvas = draw(video, width, height);
      if (!isBlack(canvas)) break;
    }
    return { canvas: canvas!, width, height, durationMs: seconds ? Math.round(seconds * 1000) : null };
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

/** Makes and stores the preview of one file. Rejects when this browser cannot open it. */
export async function savePreview({ id, kind, file }: Source): Promise<void> {
  const url = file ? URL.createObjectURL(file) : `/api/content/assets/${id}/url`;
  try {
    const capture = kind === 'video' ? captureVideo : captureImage;
    const made = await Promise.race([capture(url, !file), giveUp()]);
    const picture = await new Promise<Blob | null>((resolve) => made.canvas.toBlob(resolve, 'image/jpeg', 0.8));
    if (!picture) throw new Error('This browser cannot make a picture');
    const measures = new URLSearchParams({ width: String(made.width), height: String(made.height) });
    if (made.durationMs) measures.set('durationMs', String(made.durationMs));
    const response = await fetch(`/api/content/assets/${id}/preview?${measures}`, { method: 'POST', body: picture });
    if (!response.ok) throw new Error('The preview was not saved');
  } finally {
    if (file) URL.revokeObjectURL(url);
  }
}
