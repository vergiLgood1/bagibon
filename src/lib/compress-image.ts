export const MAX_EDGE = 1600;
export const MAX_UPLOAD_BYTES = 1_500_000;
/** Ceiling for a picked file, before any decoding or compression happens. */
export const MAX_SELECTION_BYTES = 10 * 1024 * 1024;
export const QUALITY_LADDER = [0.8, 0.6, 0.45] as const;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UploadProblem = "unsupported_type" | "too_large";

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
}

export function isAcceptedImageType(type: string): boolean {
  return ACCEPTED_IMAGE_TYPES.includes(type);
}

/** Rejects a picked file at the boundary, before any decoding work starts. */
export function uploadProblem(file: { type: string; size: number }): UploadProblem | null {
  if (!isAcceptedImageType(file.type)) return "unsupported_type";
  if (file.size > MAX_SELECTION_BYTES) return "too_large";
  return null;
}

/** Scales a size down so its longest edge fits `maxEdge`. Never upscales. */
export function fitWithin(
  width: number,
  height: number,
  maxEdge: number = MAX_EDGE,
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxEdge || longest === 0) {
    return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) };
  }
  const scale = maxEdge / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * Shrinks and re-encodes an image in the browser before upload. Re-encoding also
 * drops EXIF metadata. Steps down the quality ladder until the payload fits the
 * upload budget.
 */
export async function compressImage(image: Blob): Promise<CompressedImage> {
  const objectUrl = URL.createObjectURL(image);
  try {
    const element = await loadImageElement(objectUrl);
    const { width, height } = fitWithin(element.naturalWidth, element.naturalHeight);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas_unavailable");
    context.drawImage(element, 0, 0, width, height);

    let encoded: Blob | null = null;
    for (const quality of QUALITY_LADDER) {
      encoded = await canvasToBlob(canvas, quality);
      if (encoded && encoded.size <= MAX_UPLOAD_BYTES) break;
    }
    if (!encoded) throw new Error("encode_failed");

    return { blob: encoded, width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const element = new Image();
    element.decoding = "async";
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("image_decode_failed"));
    element.src = src;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/jpeg", quality);
  });
}