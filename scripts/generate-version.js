import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const publicDir = path.resolve(__dirname, '../public');
const versionFilePath = path.join(publicDir, 'version.json');
const swFilePath = path.join(publicDir, 'sw.js');

function stampBuildVersion() {
  const buildId = `v${Date.now()}`;
  const payload = {
    version: buildId,
    builtAt: new Date().toISOString(),
  };

  fs.writeFileSync(versionFilePath, JSON.stringify(payload, null, 2) + '\n', 'utf-8');
  console.log(`✓ Stamped public/version.json -> ${buildId}`);

  // Also stamp the build version into public/sw.js so every deployment guarantees a byte change
  // that triggers browser & installed PWA Service Worker updates immediately.
  if (fs.existsSync(swFilePath)) {
    const swContent = fs.readFileSync(swFilePath, 'utf-8');
    const updatedSw = swContent.replace(
      /const SW_VERSION = ['"][^'"]+['"];/,
      `const SW_VERSION = '${buildId}';`
    );
    if (updatedSw !== swContent) {
      fs.writeFileSync(swFilePath, updatedSw, 'utf-8');
      console.log(`✓ Updated public/sw.js SW_VERSION -> ${buildId}`);
    }
  }
}

stampBuildVersion();
