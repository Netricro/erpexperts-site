// One-off site mirror utility: downloads HTML/CSS/JS/images from a single domain
// so the current live site can be reproduced later if needed. Not part of a build.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import http from 'node:http';
import { URL } from 'node:url';

const startUrl = process.argv[2];
const outDir = process.argv[3];
const maxPages = Number(process.argv[4] || 60);

if (!startUrl || !outDir) {
  console.error('usage: node mirror.mjs <startUrl> <outDir> [maxPages]');
  process.exit(1);
}

const origin = new URL(startUrl).origin;
const seen = new Set();
const queue = [startUrl];
const assetQueue = new Set();

function fetchUrl(u) {
  return new Promise((resolve, reject) => {
    const mod = u.startsWith('https') ? https : http;
    mod.get(u, { headers: { 'User-Agent': 'Mozilla/5.0 (site-backup-script)' } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        resolve(fetchUrl(new URL(res.headers.location, u).toString()));
        return;
      }
      const chunks = [];
      res.on('data', (d) => chunks.push(d));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks), contentType: res.headers['content-type'] || '' }));
    }).on('error', reject);
  });
}

function localPathFor(u) {
  const parsed = new URL(u);
  let p = parsed.pathname;
  if (p.endsWith('/')) p += 'index.html';
  if (p === '') p = '/index.html';
  if (!path.extname(p)) p += '.html';
  return path.join(outDir, parsed.host, p);
}

function extractLinks(html, base) {
  const links = new Set();
  const re = /(?:href|src)=["']([^"'#]+)["']/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const abs = new URL(m[1], base).toString();
      links.add(abs);
    } catch {}
  }
  return links;
}

async function run() {
  let pageCount = 0;
  while (queue.length && pageCount < maxPages) {
    const u = queue.shift();
    if (seen.has(u)) continue;
    seen.add(u);
    let res;
    try {
      res = await fetchUrl(u);
    } catch (e) {
      console.error('FAIL', u, e.message);
      continue;
    }
    const dest = localPathFor(u);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, res.body);
    console.log('SAVED', u, '->', path.relative(outDir, dest), `(${res.body.length}b)`);

    if (res.contentType.includes('text/html')) {
      pageCount++;
      const html = res.body.toString('utf8');
      const links = extractLinks(html, u);
      for (const l of links) {
        const lu = new URL(l);
        if (lu.origin !== origin) continue;
        if (/\.(html?|)$/.test(lu.pathname) || !path.extname(lu.pathname)) {
          if (!seen.has(l) && !queue.includes(l)) queue.push(l);
        } else {
          assetQueue.add(l);
        }
      }
    }
  }

  for (const a of assetQueue) {
    if (seen.has(a)) continue;
    seen.add(a);
    try {
      const res = await fetchUrl(a);
      const dest = localPathFor(a);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, res.body);
      console.log('ASSET', a, '->', path.relative(outDir, dest), `(${res.body.length}b)`);
    } catch (e) {
      console.error('ASSET FAIL', a, e.message);
    }
  }
}

run().then(() => console.log('DONE'));
