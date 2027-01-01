#!/usr/bin/env node
/**
 * Syncs root GitHub Pages assets into www/ for Capacitor Android packaging.
 * Also bundles vendor/tailwindcss.min.js locally when present so the Android
 * app works offline.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const www = path.join(root, 'www');
fs.mkdirSync(www, { recursive: true });

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

// index.html loads ./vendor/tailwindcss.min.js, so ship it with the app
const vendorTw = path.join(root, 'vendor', 'tailwindcss.min.js');
if (fs.existsSync(vendorTw)) {
  const wwwVendor = path.join(www, 'vendor');
  fs.mkdirSync(wwwVendor, { recursive: true });
  fs.copyFileSync(vendorTw, path.join(wwwVendor, 'tailwindcss.min.js'));
  console.log('Bundled local ./vendor/tailwindcss.min.js for offline Android support');
}

fs.writeFileSync(path.join(www, 'index.html'), html, 'utf8');

for (const f of ['firebase-config.js', 'manifest.json', 'version.json']) {
  const src = path.join(root, f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(www, f));
}

const iconsSrc = path.join(root, 'icons');
if (fs.existsSync(iconsSrc)) {
  const iconsDst = path.join(www, 'icons');
  fs.mkdirSync(iconsDst, { recursive: true });
  for (const name of fs.readdirSync(iconsSrc)) {
    fs.copyFileSync(path.join(iconsSrc, name), path.join(iconsDst, name));
  }
}

console.log('Synced web assets to www/ successfully.');
