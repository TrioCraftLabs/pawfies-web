import { cp, mkdir, rm } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const out = new URL('www/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
const excluded = new Set([
  'icon-background.png',
  'icon-foreground.png',
  'icon-only.png',
  'play-store-icon-512.png',
  'splash.png',
  'icon_512.jpg',
]);
for (const entry of ['src', 'styles', 'assets', 'vendor', 'index.html', 'privacy.html', 'favicon.ico']) {
  await cp(new URL(entry, root), new URL(entry, out), {
    recursive: true,
    filter: (src) => !excluded.has(src.split(/[/\\]/).pop()),
  });
}
console.log('Offline web assets copied to www/');
