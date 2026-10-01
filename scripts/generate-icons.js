import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicDir = path.resolve(__dirname, '../public');
const logoSvgPath = path.join(publicDir, 'logo.svg');

async function generateIcons() {
  if (!fs.existsSync(logoSvgPath)) {
    console.error('logo.svg does not exist at:', logoSvgPath);
    process.exit(1);
  }

  const svgBuffer = fs.readFileSync(logoSvgPath);

  const targets = [
    { name: 'logo-512.png', size: 512 },
    { name: 'logo-192.png', size: 192 },
    { name: 'apple-touch-icon.png', size: 180 },
    { name: 'favicon-32x32.png', size: 32 },
    { name: 'favicon-16x16.png', size: 16 },
    { name: 'favicon.ico', size: 32 },
  ];

  console.log('Generating crisp PNG & ICO icons from logo.svg...');

  for (const target of targets) {
    const outputPath = path.join(publicDir, target.name);
    await sharp(svgBuffer)
      .resize(target.size, target.size)
      .png()
      .toFile(outputPath);
    console.log(`✓ Generated ${target.name} (${target.size}x${target.size})`);
  }

  console.log('All icons generated successfully!');
}

generateIcons().catch((err) => {
  console.error('Icon generation failed:', err);
  process.exit(1);
});
