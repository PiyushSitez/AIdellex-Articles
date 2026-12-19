import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

/**
 * High-sharpness responsive AVIF conversion CLI helper for AIDELLEX source assets.
 *
 * Usage:
 *   node scripts/optimize-images.js <source-dir-or-file> [output-dir]
 *
 * Settings tuned for sharp edges, clean fine text, and zero ringing artifacts:
 * - AVIF quality: 88
 * - chromaSubsampling: '4:4:4' (prevents chroma bleeding on text, icons, & thin edges)
 * - effort: 6 (clean rate-distortion balance)
 * - kernel: Lanczos3 (without unnecessary sharpening / ringing)
 * - withoutEnlargement: true (never upscales beyond source pixels)
 * - Skips existing .avif/.webp sources to prevent double compression.
 */

const AVIF_QUALITY = 88;
const RESPONSIVE_WIDTHS = [480, 960, 1600];

const inputArg = process.argv[2];
const outputArg = process.argv[3];

if (!inputArg) {
  console.log('Usage: node scripts/optimize-images.js <source-dir-or-file> [output-dir]');
  process.exit(1);
}

const resolvedInput = path.resolve(inputArg);
if (!fs.existsSync(resolvedInput)) {
  console.error(`Input path not found: ${resolvedInput}`);
  process.exit(1);
}

const outputDir = path.resolve(outputArg || path.join(path.dirname(resolvedInput), 'optimized-avif'));
fs.mkdirSync(outputDir, { recursive: true });

async function convertFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (['.avif', '.webp', '.gif', '.svg'].includes(ext)) {
    console.log(`↷ Skipped (avoid double compression / animated / vector): ${path.basename(filePath)}`);
    return;
  }
  if (!['.png', '.jpg', '.jpeg'].includes(ext)) {
    return;
  }

  const baseName = path.basename(filePath, ext);
  const meta = await sharp(filePath).metadata();
  const srcWidth = meta.width || 0;
  if (!srcWidth) return;

  const targetWidths = RESPONSIVE_WIDTHS.filter((w) => w < srcWidth);
  targetWidths.push(srcWidth);
  const uniqueWidths = Array.from(new Set(targetWidths)).sort((a, b) => a - b);

  for (const w of uniqueWidths) {
    const suffix = w === srcWidth ? '' : `-${w}w`;
    const outPath = path.join(outputDir, `${baseName}${suffix}.avif`);
    await sharp(filePath)
      .rotate()
      .resize({
        width: w,
        fit: 'inside',
        kernel: sharp.kernel.lanczos3,
        withoutEnlargement: true,
      })
      .avif({
        quality: AVIF_QUALITY,
        effort: 6,
        chromaSubsampling: '4:4:4',
      })
      .toFile(outPath);

    const outSize = fs.statSync(outPath).size;
    console.log(`✓ ${path.basename(outPath)} (${w}px wide, ${(outSize / 1024).toFixed(1)} KB, q=${AVIF_QUALITY}, 4:4:4)`);
  }
}

async function run() {
  const stat = fs.statSync(resolvedInput);
  if (stat.isDirectory()) {
    const entries = fs.readdirSync(resolvedInput);
    for (const entry of entries) {
      const fullPath = path.join(resolvedInput, entry);
      if (fs.statSync(fullPath).isFile()) {
        await convertFile(fullPath);
      }
    }
  } else {
    await convertFile(resolvedInput);
  }
  console.log(`\nDone. Output saved to: ${outputDir}`);
}

run().catch((err) => {
  console.error('Image optimization failed:', err);
  process.exit(1);
});
