// Renderiza as imagens do catálogo (src/assets/produtos/*.png) a partir dos modelos 3D.
// Uso: npx vite build -c tools/pecas/vite.config.mjs && node tools/render-pecas.mjs <pasta-dist> <pasta-saida> [nomes...]
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
const [, , dist, out, ...so] = process.argv;
const srv = createServer(async (req, res) => {
  try {
    const p = join(dist, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
    const tipo = { '.html': 'text/html', '.js': 'text/javascript' }[extname(p)] || 'application/octet-stream';
    const corpo = await readFile(p);
    res.writeHead(200, { 'content-type': tipo });
    res.end(corpo);
  } catch { res.writeHead(404); res.end(); }
}).listen(4399);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 1200 } });
page.on('pageerror', (e) => console.log('ERRO', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('console', m.text()));
await page.goto('http://localhost:4399/');
await page.waitForFunction(() => window.pronto, null, { timeout: 60000 });
const nomes = so.length ? so : await page.evaluate(() => window.PECAS);
for (const n of nomes) {
  const t = Date.now();
  const url = await page.evaluate((n) => window.render(n), n);
  await writeFile(join(out, n + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(n, Date.now() - t, 'ms');
}
await browser.close();
srv.close();
