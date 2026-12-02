import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (rel) => fs.readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('Capacitor config sets light SystemBars with CSS inset handling', () => {
  const cfg = JSON.parse(read('capacitor.config.json'));
  assert.equal(cfg.plugins?.SystemBars?.insetsHandling, 'css');
  assert.equal(cfg.plugins?.SystemBars?.style, 'LIGHT');
});

test('Android adaptive icon includes monochrome layer and Splash window background', () => {
  assert.ok(fs.existsSync(new URL('../android/app/src/main/res/drawable/ic_launcher_monochrome.xml', import.meta.url)));
  const configScript = read('scripts/configure-android.mjs');
  assert.match(configScript, /<monochrome android:drawable="@drawable\/ic_launcher_monochrome"/);
  const styles = read('android/app/src/main/res/values/styles.xml');
  assert.match(styles, /android:windowBackground">#FFF8EE/);
});

test('index.html defines inline SVG sprite and preserves pinch/zoom accessibility', () => {
  const html = read('index.html');
  assert.doesNotMatch(html, /user-scalable=no/i);
  for (const id of ['pw-play', 'pw-coin', 'pw-paw', 'pw-gift', 'pw-target', 'pw-gear', 'pw-back', 'pw-pause', 'pw-check', 'pw-shake', 'pw-pop', 'pw-upgrade', 'pw-shield', 'pw-leaf', 'pw-bolt', 'pw-compass', 'pw-share', 'pw-plus']) {
    assert.ok(html.includes(`id="${id}"`), `Missing SVG symbol ${id}`);
  }
});

test('web-ui replaces Unicode emojis, guards offline ads, and handles background audio suspend', () => {
  const ui = read('src/ui/web-ui.js');
  for (const ch of ['▶', '◉', '✿', '✦', '◎', '⚙', '↔', '✧', '↑', '🎁', '✓', 'Ⅱ']) {
    assert.ok(!ui.includes(ch), `Unexpected raw Unicode glyph ${ch} in web-ui.js`);
  }
  assert.match(ui, /privacy-open/);
  assert.match(ui, /suspendAllAudio/);
  assert.match(ui, /addEventListener\('blur'/);
  assert.match(ui, /ads\.isReady\(\)/);
});

test('GameScene and WebGame avoid redundant hidden HUD work and offline revive dead ends', () => {
  const game = read('src/scenes/Game.js');
  const webGame = read('src/scenes/WebGame.js');
  assert.match(game, /if \(this\.autoPlayBgm\)/);
  assert.match(game, /if \(this\.scoreText\?\.visible\)/);
  assert.match(webGame, /autoPlayBgm\s*=\s*false/);
  assert.match(webGame, /if \(!ads\.isReady\(\)\)\s*\{\s*this\.showGameOver\(\);\s*return;\s*\}/);
});

test('build-web excludes Android template assets from www bundle', () => {
  const buildScript = read('scripts/build-web.mjs');
  for (const asset of ['icon-background.png', 'icon-foreground.png', 'icon-only.png', 'splash.png', 'icon_512.jpg']) {
    assert.ok(buildScript.includes(asset));
  }
});
