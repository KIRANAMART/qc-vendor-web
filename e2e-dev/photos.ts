// Photos for product requests (KAN-383), drawn by the browser: every run needs its own.
import type { Page } from '@playwright/test';

export interface Photo {
  name: string;
  mimeType: 'image/jpeg';
  buffer: Buffer;
}

/** `noise` makes it as heavy as a photo of a good phone: about 9 MB for 4600 px. */
export async function drawPhoto(
  page: Page,
  name: string,
  color: string,
  { side = 1000, noise = false } = {}
): Promise<Photo> {
  const base64 = await page.evaluate(
    ({ name, color, side, noise }) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = side;
      const context = canvas.getContext('2d')!;
      if (noise) {
        const pixels = context.createImageData(side, side);
        const values = new Uint32Array(pixels.data.buffer);
        for (let i = 0; i < values.length; i++) values[i] = 0xff000000 | (Math.random() * 0xffffff);
        context.putImageData(pixels, 0, 0);
      }
      context.fillStyle = color;
      context.fillRect(side * 0.2, side * 0.2, side * 0.6, side * 0.6);
      context.fillStyle = 'white';
      context.font = `${side / 20}px sans-serif`;
      context.fillText(name, side * 0.22, side * 0.5, side * 0.56);
      return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]!;
    },
    { name, color, side, noise }
  );
  return { name, mimeType: 'image/jpeg', buffer: Buffer.from(base64, 'base64') };
}
