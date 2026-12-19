import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicDir = path.resolve(__dirname, '../public');
const logoPngPath = path.join(publicDir, 'logo.png');
const faviconMasterPath = path.join(publicDir, 'favicon.png');

async function generateIcons() {
  console.log('Generating two distinct logo types:');
  console.log('1. Transparent (no-background) for Browser Tab (Favicon)');
  console.log('2. Original Circular Black badge for Website & Mobile PWA App');

  // 1. Transparent Browser Tab Favicons
  if (fs.existsSync(faviconMasterPath)) {
    const favBuffer = fs.readFileSync(faviconMasterPath);
    const favTargets = [
      { name: 'favicon-32x32.png', size: 32 },
      { name: 'favicon-16x16.png', size: 16 },
      { name: 'favicon.ico', size: 32 },
    ];

    for (const target of favTargets) {
      const outputPath = path.join(publicDir, target.name);
      await sharp(favBuffer)
        .resize(target.size, target.size, {
          fit: 'contain',
          kernel: sharp.kernel.lanczos3,
          withoutEnlargement: true,
          background: { r: 0, g: 0, b: 0, alpha: 0 }
        })
        .png({ compressionLevel: 9, adaptiveFiltering: true })
        .toFile(outputPath);
      console.log(`✓ Generated transparent ${target.name} (${target.size}x${target.size}) for browser tab`);
    }
  }

  // 2. Mobile PWA & App Icons (Solid Black Circular Emblem)
  if (fs.existsSync(logoPngPath)) {
    const logoBuffer = fs.readFileSync(logoPngPath);
    const appTargets = [
      { name: 'logo-512.png', size: 512 },
      { name: 'logo-192.png', size: 192 },
      { name: 'apple-touch-icon.png', size: 180 },
    ];

    for (const target of appTargets) {
      const outputPath = path.join(publicDir, target.name);
      await sharp(logoBuffer)
        .resize(target.size, target.size, {
          fit: 'cover',
          kernel: sharp.kernel.lanczos3,
          withoutEnlargement: true,
        })
        .png({ compressionLevel: 9, adaptiveFiltering: true })
        .toFile(outputPath);
      console.log(`✓ Generated app icon ${target.name} (${target.size}x${target.size}) for mobile/PWA`);
    }
  }

  console.log('All icons generated successfully!');
}

generateIcons().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
