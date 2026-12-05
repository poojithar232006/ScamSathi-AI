import jsQR from 'jsqr';

interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<Array<{ rawValue?: string }>>;
}

function loadImageFromFile(file: File): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load this image file. Please try another QR image.'));
    };
    img.src = objectUrl;
  });
}

function scanCanvasWithJsQr(
  img: HTMLImageElement,
  targetWidth: number,
  targetHeight: number
): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return decoded?.data?.trim() || null;
}

export async function decodeQrCodeFromImageFile(file: File): Promise<string> {
  const { img, objectUrl } = await loadImageFromFile(file);

  try {
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;

    if (!naturalW || !naturalH) {
      throw new Error('The selected image has invalid dimensions.');
    }

    // Attempt 1: Original resolution (clamped to 1200px max side for speed)
    const maxDim = Math.max(naturalW, naturalH);
    const scale1 = maxDim > 1200 ? 1200 / maxDim : 1;
    const w1 = Math.max(1, Math.round(naturalW * scale1));
    const h1 = Math.max(1, Math.round(naturalH * scale1));

    const firstPass = scanCanvasWithJsQr(img, w1, h1);
    if (firstPass) return firstPass;

    // Attempt 2: Mid-size pass in case screenshot contains dense high-DPI QR
    if (maxDim > 600) {
      const scale2 = 600 / maxDim;
      const w2 = Math.max(1, Math.round(naturalW * scale2));
      const h2 = Math.max(1, Math.round(naturalH * scale2));
      const secondPass = scanCanvasWithJsQr(img, w2, h2);
      if (secondPass) return secondPass;
    }

    // Attempt 3: Native BarcodeDetector API fallback if supported by browser
    const maybeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (typeof maybeDetectorCtor === 'function') {
      try {
        const detector = new maybeDetectorCtor({ formats: ['qr_code'] });
        const codes = await detector.detect(img);
        const value = codes.find((c) => typeof c.rawValue === 'string' && c.rawValue.trim())?.rawValue;
        if (value) return value.trim();
      } catch {
        // Ignore native fallback failures
      }
    }

    throw new Error(
      'No readable QR code was found in this image. Please upload a clear, cropped QR code image (JPG, PNG, or WEBP).'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
