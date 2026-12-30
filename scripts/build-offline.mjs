import fs from 'fs';
import path from 'path';
import { build as esbuild } from 'esbuild';

const rootDir = process.cwd();
const distAssetsDir = path.join(rootDir, 'dist', 'assets');
const publicDir = path.join(rootDir, 'public');
const outputHtmlPath = path.join(publicDir, 'OptimaLab-Offline.html');

// 1. Collect compiled Tailwind CSS from dist/assets
if (!fs.existsSync(distAssetsDir)) {
  throw new Error('dist/assets not found. Run "npm run build" before building offline bundle.');
}
const cssFiles = fs
  .readdirSync(distAssetsDir)
  .filter((f) => f.endsWith('.css'));
if (cssFiles.length === 0) {
  throw new Error('No compiled CSS found in dist/assets.');
}
const combinedCss = cssFiles
  .map((f) => fs.readFileSync(path.join(distAssetsDir, f), 'utf8'))
  .join('\n')
  .replace(/<\/style/gi, '<\\/style');

// 2. Bundle React application into a standalone IIFE script (works on file:// with zero internet)
const bundleResult = await esbuild({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  write: false,
  format: 'iife',
  target: ['es2020'],
  minify: true,
  jsx: 'automatic',
  loader: {
    '.css': 'empty',
  },
  define: {
    'process.env.NODE_ENV': '"production"',
  },
});

let jsCode = bundleResult.outputFiles[0].text;

// 3. Inline all generated images from src/assets/images as base64 data URLs
const imagesDir = path.join(rootDir, 'src', 'assets', 'images');
if (fs.existsSync(imagesDir)) {
  for (const imgFile of fs.readdirSync(imagesDir)) {
    const ext = path.extname(imgFile).toLowerCase();
    const mime =
      ext === '.png'
        ? 'image/png'
        : ext === '.webp'
        ? 'image/webp'
        : 'image/jpeg';
    const raw = fs.readFileSync(path.join(imagesDir, imgFile));
    const dataUri = `data:${mime};base64,${raw.toString('base64')}`;
    const webPath = `/src/assets/images/${imgFile}`;
    jsCode = jsCode.split(webPath).join(dataUri);
  }
}

// Safely escape any closing script tags inside JS string literals
jsCode = jsCode.replace(/<\/script/gi, '<\\/script');

// 4. Assemble complete single-file offline HTML
const offlineHtml = `<!doctype html>
<html lang="tr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>OptimaLab by Mountaintech+ — Çevrimdışı Sürüm</title>
    <meta name="description" content="OptimaLab by Mountaintech+ — Endüstri Mühendisliği Büyük Ölçekli Optimizasyon Çevrimdışı Eğitim ve Simülasyon Laboratuvarı." />
    <style>${combinedCss}</style>
  </head>
  <body class="bg-[#F8FAFC] text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
    <div id="root"></div>
    <script>window.__OPTIMALAB_OFFLINE__ = true;</script>
    <script>${jsCode}</script>
  </body>
</html>
`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(outputHtmlPath, offlineHtml, 'utf8');

const sizeKb = (Buffer.byteLength(offlineHtml, 'utf8') / 1024).toFixed(1);
console.log(`Built standalone offline HTML: ${outputHtmlPath} (${sizeKb} KB)`);
