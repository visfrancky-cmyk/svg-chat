// Génère les images du site (icônes PNG, aperçu de partage, captures d'écran) avec Chromium.
// Prérequis : playwright installé, et `node scripts/build.mjs` déjà lancé.
// Usage : node scripts/make-assets.cjs
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const out = (...p) => path.join(ROOT, ...p);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

function serve() {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve(server));
  });
}

(async () => {
  fs.mkdirSync(out('icons'), { recursive: true });
  fs.mkdirSync(out('screenshots'), { recursive: true });
  const browser = await chromium.launch();

  // Icônes : le SVG est dessiné en tracés (pas de police), le rendu est donc identique partout.
  const renderSvg = async (svgFile, size, dest) => {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const svg = fs.readFileSync(out(svgFile), 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await page.screenshot({ path: out(dest), omitBackground: false });
    await page.close();
  };
  await renderSvg('icon.svg', 192, 'icons/icon-192.png');
  await renderSvg('icon.svg', 512, 'icons/icon-512.png');
  await renderSvg('icon-maskable.svg', 512, 'icons/icon-maskable-512.png');
  await renderSvg('icon.svg', 180, 'icons/apple-touch-icon.png');
  await renderSvg('icon.svg', 32, 'icons/favicon-32.png');

  // Aperçu de partage 1200 × 630.
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const iconSvg = fs.readFileSync(out('icon.svg'), 'utf8').replace('<svg ', '<svg width="260" height="260" ');
  await og.setContent(`<html><body style="margin:0;width:1200px;height:630px;display:flex;align-items:center;gap:56px;padding:0 90px;box-sizing:border-box;background:linear-gradient(135deg,#fde4ee,#f9f1e4);font-family:system-ui,Segoe UI,Roboto,Arial,sans-serif">
    <div style="border-radius:44px;overflow:hidden;box-shadow:0 10px 30px rgba(0,0,0,.15)">${iconSvg}</div>
    <div><div style="font-size:92px;font-weight:800;letter-spacing:8px;color:#9c1048">LASHÉO</div>
    <div style="font-size:42px;color:#222;margin-top:12px;max-width:640px;line-height:1.25">Visières protège-cils pour poses de cils</div></div></body></html>`);
  await og.screenshot({ path: out('og-image.png') });
  await og.close();

  // Captures d'écran pour l'installation enrichie (site servi en local).
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}/`;
  const shot = async (opts, dest, steps) => {
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    await page.goto(base + 'index.html');
    await page.waitForLoadState('networkidle');
    if (steps) await steps(page);
    await page.screenshot({ path: out(dest) });
    await ctx.close();
  };
  const mobile = { viewport: { width: 540, height: 960 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  await shot(mobile, 'screenshots/mobile-1.png');
  await shot(mobile, 'screenshots/mobile-2.png', async page => {
    await page.click('[data-add]');
    await page.click('#cartBtn');
    await page.waitForTimeout(400);
  });
  await shot({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 }, 'screenshots/wide-1.png');
  server.close();
  await browser.close();
  console.log('Images générées : icons/, og-image.png, screenshots/');
})().catch(e => { console.error(e); process.exit(1); });
