import { ads } from '../services/AdsService.js';
import { createNetworkGate } from '../services/NetworkGate.js';
import { AdPolicy } from '../core/AdPolicy.js';
import { SaveManager } from '../core/SaveManager.js';
import { DailyRewardSystem as Daily } from '../core/DailyRewardSystem.js';
import { GoalsSystem as Goals } from '../core/GoalsSystem.js';
import { CollectionSystem as Collection } from '../core/CollectionSystem.js';
import { SkinGenerator } from '../core/SkinGenerator.js';
import { getEraPetInfo } from '../config/index.js';

const $ = (id) => document.getElementById(id);
const manager = () => SaveManager.getInstance();
const save = () => manager().getSave();
const fmt = (n) => Number(n).toLocaleString('en-US');
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pet = (t, e = 1) => `assets/pets/${getEraPetInfo(t, e).fileId}.png`;
const svgIcon = (name) => `<svg class="ui-icon" aria-hidden="true"><use href="#pw-${name}"/></svg>`;
const button = (id, label, cls = 'outline') => `<button id="${id}" class="${cls}">${label}</button>`;
const bind = (id, fn) => $(id)?.addEventListener('click', fn);
const img = (t, e = 1, cls = '') => `<img class="${cls}" src="${pet(t, e)}" alt="">`;

const PRIVACY_HTML = `<div class="privacy-copy">
  <p>This app stores game progress, settings and earned virtual items locally on your device.</p>
  <p>Android builds integrate Google Mobile Ads and User Messaging Platform (UMP). The current build is configured in Google test ad mode and requests test ads only when permitted by UMP consent.</p>
  <p>An active internet connection is required to open and play Pawfies. When online and permitted, Google Mobile Ads may process device identifiers, IP address, diagnostics and ad interactions.</p>
</div>`;

let game;
let active;
let music;
let unlocked = false;
let timer;
let pageName = 'home';
let lastHud = '';
let lastEra = 0;
let modalType = '';
let networkGate;

function suspendAllAudio() {
  music?.pause();
  if (game?.sound) game.sound.mute = true;
  active?.audioService?.suspend?.();
}

function resumeAllAudio() {
  if (document.hidden || modalType || ads.busy || networkGate?.blocked) return;
  if (game?.sound) game.sound.mute = false;
  if (active?.audioService) {
    active.audioService.setEnabled(save().settings.sound);
    if (save().settings.sound) active.audioService.resume?.();
  }
  syncMusic();
}

export function initUI(engine) {
  game = engine;
  music = new Audio('assets/audio/music_calm_loop.wav');
  music.loop = true;
  music.volume = 0.35;

  document.addEventListener('pointerdown', unlock, { once: true });
  document.addEventListener('keydown', unlock, { once: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (active) {
        active.isPointerDown = false;
        active.saveRunSnapshot();
        if (!modalType && !ads.busy) active.showPause();
      }
      suspendAllAudio();
    } else {
      resumeAllAudio();
    }
  });

  window.addEventListener('blur', () => {
    if (active) active.isPointerDown = false;
    suspendAllAudio();
  });

  window.addEventListener('focus', () => {
    resumeAllAudio();
  });

  window.addEventListener('pagehide', () => active?.saveRunSnapshot());
  window.addEventListener('resize', () => {
    if (active) {
      const b = $('game-container').getBoundingClientRect();
      if (b.width && b.height) game.scale.setParentSize(b.width, b.height);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (ads.busy) return;
    if (e.key === 'Escape') {
      if (modalType === 'privacy') {
        if (active) settings(true);
        else closeModal();
        return;
      }
      if (active) {
        if (modalType === 'pause') active.hidePause();
        else if (!modalType) active.showPause();
      } else if (modalType) {
        closeModal();
      } else if (pageName !== 'home') {
        home();
      }
    }
    if (!active || modalType || e.target.closest?.('button,input,select')) return;
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
      if (e.key === ' ') {
        if (active.runManager.canDrop()) active.dropCurrentPet();
      } else {
        active.updateAimX(active.aimX + (e.key === 'ArrowLeft' ? -28 : 28));
      }
    }
  });

  registerAndroidBack();
  networkGate = createNetworkGate({
    appName: 'Pawfies',
    canRestoreApp: () => !ads.busy,
    isBusy: () => ads.busy,
    onOffline() {
      if (active) {
        active.isPointerDown = false;
        active.saveRunSnapshot();
        if (!modalType && !ads.busy) active.showPause();
        refreshHUD(active);
      }
      suspendAllAudio();
    },
    onOnline() {
      void ads.initialize().then(() => {
        if (active) refreshHUD(active);
      });
      resumeAllAudio();
    },
  });
  void networkGate.ensureReady().then(() => {
    void ads.initialize();
    home();
  });
}

function unlock() {
  unlocked = true;
  syncMusic();
}

function syncMusic() {
  if (!music) return;
  if (unlocked && save().settings.music && !document.hidden && !modalType && !ads.busy && !networkGate?.blocked) {
    music.play().catch(() => {});
  } else {
    music.pause();
  }
}

export function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => $('toast').classList.remove('show'), 2000);
}

function wallet() {
  return `<span class="wallet">${svgIcon('coin')}<span>${fmt(save().profile.coins)} coins</span></span>`;
}

function header(title) {
  return `<header class="top">${button('back', `${svgIcon('back')}<span>Home</span>`, 'back')}${wallet()}</header><div><div class="eyebrow">Pawfies / ${esc(title)}</div><h2>${esc(title)}</h2></div>`;
}

function page(name, html) {
  if (ads.busy) return;
  pageName = name;
  $('page').innerHTML = html;
  $('page').hidden = false;
  bind('back', home);
  window.scrollTo(0, 0);
}

export function home() {
  if (ads.busy) return;
  document.body.classList.remove('loading-state');
  if (active) {
    active.saveRunSnapshot();
    game.scene.stop('GameScene');
    active = null;
  }
  $('play').hidden = true;
  $('play').style.position = 'absolute';
  $('play').style.top = '0';
  $('play').style.left = '0';
  $('play').style.pointerEvents = 'none';
  $('play').style.visibility = 'hidden';
  $('app').classList.remove('in-game');
  document.body.classList.remove('playing');
  closeModal();

  const s = save();
  Goals.syncDailyGoals(s.goals, s.profile.bestEra, s.profile.bestScore);
  manager().save();
  const ready = Daily.checkState(s.daily).status !== 'ALREADY_CLAIMED';
  const count = s.goals.items.filter((g) => g.completed).length;

  page(
    'home',
    `<header class="top"><div class="brand"><img src="assets/ui/icon_192.png" alt=""> Pawfies</div>${wallet()}</header>
    <section class="hero"><div class="eyebrow">Pet evolution</div><h1>Little pets.<br>Big magic.</h1><p>Drop, merge and discover a whole world of adorable friends.</p>${img(9, 1, 'hero-pet')}${img(3, 1, 'hero-small')}</section>
    <div class="stack">${
      s.currentRun
        ? button('continue', `${svgIcon('play')}<span>Continue adventure</span>`, 'primary') + button('new', 'Start a new run', 'outline')
        : button('new', `${svgIcon('play')}<span>Play now</span>`, 'primary')
    }</div>
    <div class="statgrid">
      <div class="card"><div class="eyebrow">Best score</div><strong>${fmt(s.profile.bestScore)}</strong></div>
      <div class="card"><div class="eyebrow">Best era</div><strong>${fmt(s.profile.bestEra)} <small style="font-size:12px">${esc(SkinGenerator.getEraSkin(s.profile.bestEra).name)}</small></strong></div>
    </div>
    <div class="section-head"><h3>Your pet garden</h3><span class="muted">Explore &amp; collect</span></div>
    <div class="navgrid">
      <button class="navcard" id="collection"><i>${svgIcon('paw')}</i><b>Collection</b><span>Discover every pet</span></button>
      <button class="navcard" id="daily"><i>${svgIcon('gift')}</i><b>Daily reward</b><span>${ready ? 'Ready to claim' : 'Come back tomorrow'}</span></button>
      <button class="navcard" id="goals"><i>${svgIcon('target')}</i><b>Daily goals</b><span>${count} / ${s.goals.items.length} complete</span></button>
      <button class="navcard" id="settings"><i>${svgIcon('gear')}</i><b>Settings</b><span>Audio &amp; accessibility</span></button>
    </div>
    <p class="footnote">A cozy merge puzzle · Online play</p>`
  );

  bind('continue', () => start(true));
  bind('new', () => {
    if (s.currentRun) {
      dialog('confirm', 'Start over?', 'Your saved run will be replaced.', [
        ['cancel', 'Keep my run', closeModal],
        ['yes', 'Start new run', () => start(false), 'primary'],
      ]);
    } else {
      start(false);
    }
  });
  bind('collection', () => collection(1));
  bind('daily', daily);
  bind('goals', goals);
  bind('settings', () => settings(false));
  syncMusic();
}

function start(resume) {
  if (ads.busy || networkGate?.blocked) return;
  void (networkGate ? networkGate.check() : Promise.resolve(true)).then((ok) => {
    if (!ok || ads.busy || networkGate?.blocked) return;
    closeModal();
    if (active) {
      game.scene.stop('GameScene');
      active = null;
    }
    $('page').hidden = true;
    $('play').hidden = false;
    $('play').style.position = 'relative';
    $('play').style.top = '';
    $('play').style.left = '';
    $('play').style.pointerEvents = '';
    $('play').style.visibility = 'visible';
    $('app').classList.add('in-game');
    document.body.classList.add('playing');
    const bounds = $('game-container').getBoundingClientRect();
    game.scale.setParentSize(bounds.width, bounds.height);
    game.scale.refresh();
    game.scene.start('GameScene', { resume });
    syncMusic();
  });
}

export function attachScene(scene) {
  active = scene;
  scene.webAdHooks = () => adHooks(scene);
  lastHud = '';
  lastEra = 0;

  $('game-ui').innerHTML = `
    <div class="game-top-stack">
      <header class="game-top">
        <div><div class="eyebrow">Score</div><div class="score" id="hud-score">0</div><div class="smalltext" id="hud-best">Best 0</div></div>
        <div><div class="eyebrow" id="hud-era">Era 1</div><div class="era-chip" id="hud-name">Forest</div><div class="smalltext" id="hud-coins">${svgIcon('coin')} <span>0</span></div></div>
        <div class="next"><div class="eyebrow">Next</div><img id="hud-next" alt="Next pet"><div id="hud-next-name" class="smalltext"></div></div>
        <button class="pause" id="pause" aria-label="Pause game">${svgIcon('pause')}</button>
      </header>
      <div class="game-status" id="hud-status">Slide to aim · release to drop</div>
    </div>
    <footer class="game-bottom">
      <div class="section-head"><span class="eyebrow" style="font-size:2.1cqw">Evolution path</span><span id="hud-mutation" class="smalltext"></span></div>
      <div id="chain" class="chain"></div>
      <div class="boosters">${[
        ['shake', 'shake', 'Shake jar', 100],
        ['pop', 'pop', 'Pop small', 150],
        ['upgrade', 'upgrade', 'Upgrade', 200],
      ]
        .map(
          ([id, icon, name, cost]) =>
            `<button id="boost-${id}" class="boost"><span class="boost-ic">${svgIcon(icon)}</span><span>${name}</span><small id="cost-${id}">${cost} coins</small></button>`
        )
        .join('')}</div>
      <div class="hint">Slide to aim · Merge below the danger line</div>
    </footer>`;

  bind('pause', () => {
    if (!ads.busy) scene.showPause();
  });
  for (const [id, cost] of [
    ['shake', 100],
    ['pop', 150],
    ['upgrade', 200],
  ]) {
    bind('boost-' + id, async () => {
      if (ads.busy) return;
      const needAd = save().profile.coins < cost;
      if (needAd && !ads.isReady()) {
        toast(`Earn ${cost} coins to use this booster.`);
        return;
      }
      await scene.handlePowerUpTap(id, cost);
      syncMusic();
    });
  }
  refreshHUD(scene);
}

export function refreshHUD(scene) {
  if (active !== scene || !scene.runManager) return;
  const r = scene.runManager;
  const e = r.getCurrentEra();
  const n = r.getNextPet();
  const s = save();
  const state = r.getState();
  const score = r.getScore();
  const best = Math.max(r.getBestScore(), s.profile.bestScore);
  const coins = scene.getTotalWalletCoins();
  const adsReady = ads.isReady();
  const key = [e, n.tier, n.isShiny, n.mutation, state, score, best, coins, s.profile.coins, adsReady].join('|');
  if (key === lastHud) return;
  lastHud = key;

  $('hud-score').textContent = fmt(score);
  $('hud-best').textContent = 'Best ' + fmt(best);
  $('hud-era').textContent = 'Era ' + e;
  $('hud-name').textContent = r.getCurrentSkin().name;
  const coinSpan = $('hud-coins')?.querySelector('span');
  if (coinSpan) coinSpan.textContent = fmt(coins);
  $('hud-next').src = pet(n.tier, e);
  $('hud-next-name').textContent = getEraPetInfo(n.tier, e).name;
  $('hud-status').classList.toggle('danger', state === 'DANGER');
  $('hud-status').classList.toggle('ascending', state === 'ASCENDING');
  $('hud-status').textContent =
    state === 'DANGER'
      ? 'Jar is full! Merge or use a booster'
      : state === 'ASCENDING'
      ? 'A new era is emerging!'
      : state === 'DROPPING'
      ? 'Let your pet settle…'
      : 'Slide to aim · release to drop';
  $('hud-mutation').textContent = n.mutation ? `Next: ${n.mutation}` : n.isShiny ? 'Next: shiny' : '';

  if (e !== lastEra) {
    lastEra = e;
    $('chain').innerHTML = Array.from({ length: 12 }, (_, i) => img(i + 1, e)).join('');
  }

  for (const [id, cost] of [
    ['shake', 100],
    ['pop', 150],
    ['upgrade', 200],
  ]) {
    const canAfford = s.profile.coins >= cost;
    const costEl = $('cost-' + id);
    const btnEl = $('boost-' + id);
    if (canAfford) {
      costEl.textContent = `${cost} coins`;
      btnEl?.classList.remove('is-locked');
    } else if (adsReady) {
      costEl.textContent = 'Watch ad';
      btnEl?.classList.remove('is-locked');
    } else {
      costEl.textContent = `Need ${cost}`;
      btnEl?.classList.add('is-locked');
    }
  }
}

function dialog(type, title, body, actions, extra = '') {
  modalType = type;
  const m = $('modal');
  m.hidden = false;
  m.innerHTML = `<section class="dialog" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title)}">${extra}<h2>${esc(title)}</h2>${
    body.startsWith('<') ? body : `<p>${esc(body)}</p>`
  }${actions.map(([id, label, fn, cls]) => button('modal-' + id, label, cls || 'outline')).join('')}</section>`;
  for (const [id, label, fn] of actions) bind('modal-' + id, fn);
  syncMusic();
  m.querySelector('.dialog')?.focus({ preventScroll: true });
}

export function closeModal() {
  modalType = '';
  $('modal').hidden = true;
  $('modal').innerHTML = '';
  syncMusic();
}

export function pauseDialog(scene) {
  dialog(
    'pause',
    'Take a little break',
    'Your pets are safe. Continue whenever you’re ready.',
    [
      ['resume', 'Resume', () => scene.hidePause(), 'primary'],
      [
        'restart',
        'Restart',
        () =>
          dialog('restart', 'Restart this run?', 'The current run will be lost.', [
            ['yes', 'Restart', () => start(false), 'primary'],
            ['no', 'Cancel', () => pauseDialog(scene)],
          ]),
      ],
      ['settings', 'Settings', () => settings(true)],
      ['home', 'Save & home', home],
    ],
    img(3, 1, 'mascot')
  );
}

function adHooks(scene = active) {
  let paused = false;
  let oldMute = false;
  return {
    sound: save().settings.sound || save().settings.music,
    onOpen() {
      $('app').inert = true;
      music?.pause();
      oldMute = game.sound.mute;
      game.sound.mute = true;
      if (scene && scene.scene.isActive()) {
        scene.isPointerDown = false;
        scene.scene.pause();
        paused = true;
      }
    },
    onClose() {
      $('app').inert = false;
      game.sound.mute = oldMute;
      if (paused && scene.scene.isPaused()) scene.scene.resume();
      syncMusic();
    },
  };
}

async function requestReward(placement, scene = active) {
  const ok = await ads.showRewarded(placement, adHooks(scene));
  if (!ok) toast('Ad unavailable or not completed. No reward granted.');
  return ok;
}

async function leaveOver(scene, next) {
  if (ads.busy) return;
  const data = save().ads;
  if (
    ads.isReady() &&
    AdPolicy.canShowInterstitial(data, Date.now(), scene.justWatchedRewarded || Date.now() - ads.lastReward < 120000)
  ) {
    if (await ads.showInterstitial('game_over', adHooks(scene))) {
      AdPolicy.recordInterstitialShown(data);
      await manager().save();
    }
  }
  next();
}

export function reviveDialog(scene) {
  dialog(
    'revive',
    'One more chance?',
    'Watch an optional ad to clear the five highest pets and continue. You can end the run instead.',
    [
      [
        'revive',
        'Watch ad · Revive',
        async () => {
          if (ads.busy || scene.hasRevivedThisRun) return;
          if ((await requestReward('revive', scene)) && active === scene && scene.isReviveDialogShown) {
            scene.hasRevivedThisRun = true;
            scene.justWatchedRewarded = true;
            scene.performRevive();
            closeModal();
          }
        },
        'primary',
      ],
      [
        'end',
        'End run',
        () => {
          if (ads.busy) return;
          scene.isReviveDialogShown = false;
          scene.showGameOver();
        },
      ],
    ],
    img(6, scene.runManager.getCurrentEra(), 'mascot')
  );
}

export function overDialog(scene) {
  const s = save();
  const r = scene.runManager;
  dialog(
    'over',
    'Lovely adventure!',
    `<div class="big-score">${fmt(r.getScore())}</div><div class="statgrid"><div class="card"><div class="eyebrow">Best</div><strong>${fmt(
      s.profile.bestScore
    )}</strong></div><div class="card"><div class="eyebrow">Wallet</div><strong>${fmt(
      s.profile.coins
    )}</strong></div></div><p>Era ${r.getCurrentEra()} · ${r.getTotalMerges()} merges</p>`,
    [
      ['retry', 'Play again', () => leaveOver(scene, () => start(false)), 'primary'],
      ['home', 'Home', () => leaveOver(scene, home)],
    ],
    img(9, r.getCurrentEra(), 'mascot')
  );
}

function collection(e) {
  const s = save();
  const max = Math.max(10, s.profile.bestEra, ...Object.keys(s.collection).filter((k) => /^\d+$/.test(k)).map(Number));
  const status = Collection.getEraStatus(s.collection, e);

  page(
    'collection',
    header('Collection') +
      `<div class="era-banner"><b>Era ${e}</b><select id="era-select" aria-label="Choose era">${Array.from(
        { length: max },
        (_, i) => `<option value="${i + 1}" ${e === i + 1 ? 'selected' : ''}>${esc(SkinGenerator.getEraSkin(i + 1).name)}</option>`
      ).join('')}</select></div>
      <div class="card goal"><div class="goal-line"><b>${status.unlockedCount} / 12 discovered</b><span class="muted">${
        status.isComplete ? 'Complete!' : 'Keep merging'
      }</span></div><div class="bar"><span style="width:${(status.unlockedCount / 12) * 100}%"></span></div></div>
      <div class="pet-grid">${Collection.getEraPets(s.collection, e)
        .map(
          (p) =>
            `<button class="pet-card ${p.unlocked ? '' : 'locked'} ${p.isShiny ? 'shiny' : ''}" data-tier="${p.tier}">${img(
              p.tier,
              e
            )}<b>${p.unlocked ? esc(p.name) : 'Undiscovered'}</b><small>Tier ${p.tier}${p.isShiny ? ' · Shiny' : ''}</small></button>`
        )
        .join('')}</div>${
        status.isComplete && !status.isRewardClaimed ? button('era-claim', `Claim ${status.rewardCoins} coins`, 'primary') : ''
      }`
  );

  $('era-select').onchange = (ev) => collection(Number(ev.target.value));
  document.querySelectorAll('[data-tier]').forEach(
    (b) =>
      (b.onclick = () => {
        const t = +b.dataset.tier;
        const info = getEraPetInfo(t, e);
        if (!Collection.isPetUnlocked(s.collection, e, t)) {
          toast('Discover this pet by merging in this era.');
          return;
        }
        dialog('pet', info.name, info.description, [['close', 'Close', closeModal, 'primary']], img(t, e, 'mascot'));
      })
  );
  bind('era-claim', () => {
    manager().addCoins(Collection.claimEraReward(s.collection, e));
    manager().save();
    collection(e);
  });
}

function daily() {
  const s = save();
  const d = Daily.checkState(s.daily);
  const adsReady = ads.isReady();

  page(
    'daily',
    header('Daily reward') +
      `<div class="card"><div class="eyebrow">Your streak</div><h2>${d.streak} days</h2><p>A little treat for each day you play.</p></div>
      <div class="reward-grid">${Array.from({ length: 7 }, (_, i) => {
        const day = i + 1;
        const r = Daily.getRewardForDay(day);
        return `<div class="reward ${day === d.currentDay ? 'current' : ''} ${
          day < d.currentDay || (day === d.currentDay && d.status === 'ALREADY_CLAIMED') ? 'claimed' : ''
        }"><small>Day ${day}</small><span style="font-size:24px">${r.isChest ? svgIcon('gift') : svgIcon('coin')}</span><b>${fmt(
          r.coins
        )}</b></div>`;
      }).join('')}</div>${
        d.status === 'ALREADY_CLAIMED'
          ? `<div class="card">${svgIcon('check')} Claimed today. Come back tomorrow.</div>`
          : button('daily-claim', `Claim ${fmt(d.coins)} coins`, 'primary') +
            (adsReady ? button('daily-double', 'Watch ad · Double reward', 'secondary') : '')
      }${d.status === 'MISSED_DAY' && d.canUseStreakSaver && adsReady ? button('streak-save', 'Watch ad · Restore streak') : ''}<p>${
        adsReady
          ? 'Optional ad rewards require an available advertisement.'
          : 'Optional bonus ad multipliers appear when an ad is ready.'
      }</p>`
  );

  const claim = (double) => {
    if (ads.busy) return;
    const r = Daily.claim(s.daily, double);
    manager().addCoins(r.coinsAwarded);
    manager().save();
    toast('+' + fmt(r.coinsAwarded) + ' coins');
    daily();
  };

  bind('daily-claim', () => claim(false));
  bind('daily-double', async () => {
    if (ads.busy) return;
    if ((await requestReward('double_daily', null)) && pageName === 'daily') claim(true);
  });
  bind('streak-save', async () => {
    if (ads.busy) return;
    if ((await requestReward('streak_saver', null)) && pageName === 'daily') {
      Daily.useStreakSaver(s.daily);
      manager().save();
      daily();
    }
  });
}

function goals() {
  const s = save();
  Goals.syncDailyGoals(s.goals, s.profile.bestEra, s.profile.bestScore);
  manager().save();

  page(
    'goals',
    header('Daily goals') +
      `<p>Complete your daily objectives while you play.</p>${s.goals.items
        .map(
          (g) =>
            `<div class="card goal"><div class="goal-line"><b>${esc(g.description)}</b><span class="muted">${
              g.completed ? `${svgIcon('check')} Done` : `${g.current}/${g.target}`
            }</span></div><div class="bar"><span style="width:${Math.min(100, (g.current / g.target) * 100)}%"></span></div></div>`
        )
        .join('')}<div class="card goal"><h3>Daily chest · 1,000 coins</h3><p>Finish all three goals to unlock the chest.</p><button id="claim-chest" class="primary" ${
        !Goals.areAllGoalsCompleted(s.goals) || s.goals.chestClaimed ? 'disabled' : ''
      }>${s.goals.chestClaimed ? 'Claimed' : 'Claim chest'}</button></div>`
  );

  bind('claim-chest', () => {
    manager().addCoins(Goals.claimChest(s.goals));
    manager().save();
    goals();
  });
}

function showPrivacyDialog(inGame) {
  dialog('privacy', 'Game privacy notice', PRIVACY_HTML, [
    ['close', inGame ? 'Back to settings' : 'Close', () => (inGame ? settings(true) : closeModal()), 'primary'],
  ]);
}

function settings(inGame) {
  const rows = [
    ['sound', 'Sound effects', 'Play drop and merge sounds', 'icon_sound.png'],
    ['music', 'Background music', 'Play the original calm loop', 'icon_music.png'],
    ['vibration', 'Vibration', 'Haptic feedback on supported devices', 'icon_haptic.png'],
    ['reduceEffects', 'Reduce effects', 'Fewer particles and visual effects', ''],
  ];

  const html = `<div class="card">${rows
    .map(
      ([key, label, desc, icon]) =>
        `<div class="setting">${
          icon ? `<img src="assets/ui/${icon}" alt="">` : `<span class="setting-icon">${svgIcon('effects')}</span>`
        }<label for="set-${key}"><b>${label}</b><p>${desc}</p></label><input class="switch" type="checkbox" id="set-${key}" ${
          save().settings[key] ? 'checked' : ''
        }></div>`
    )
    .join('')}</div><p>Settings and progress are stored on this device. Interface language: English.</p>${
    ads.hasPrivacyOptions ? button('ad-privacy', 'Ad privacy options') : ''
  }${button('privacy-open', `${svgIcon('shield')}<span>Game privacy notice</span>`, 'outline')}`;

  if (inGame) {
    dialog('settings', 'Settings', html, [['back', 'Back to pause', () => pauseDialog(active), 'primary']]);
  } else {
    page('settings', header('Settings') + html);
  }

  bind('privacy-open', () => showPrivacyDialog(inGame));
  bind('ad-privacy', async () => {
    if (ads.busy) return;
    const ok = await ads.privacyOptions(adHooks(active));
    toast(ok ? 'Privacy options updated.' : 'No privacy form available right now.');
  });

  for (const [key] of rows) {
    $('set-' + key).onchange = (ev) => {
      manager().updateSettings({ [key]: ev.target.checked });
      manager().save();
      if (active) {
        active.audioService.setEnabled(save().settings.sound);
        active.hapticsService.setEnabled(save().settings.vibration);
        active.reducedEffects = save().settings.reduceEffects;
      }
      syncMusic();
    };
  }
}

function registerAndroidBack() {
  const c = window.Capacitor;
  if (c?.getPlatform?.() !== 'android' || !c?.isNativePlatform?.()) return;
  const app = c.Plugins?.App;
  if (!app?.addListener) return;
  Promise.resolve(
    app.addListener('backButton', () => {
      if (networkGate?.blocked) return;
      if (ads.busy) {
        document.querySelector('.web-ad-dialog button:last-child')?.click();
        return;
      }
      if (modalType === 'privacy') {
        if (active) settings(true);
        else closeModal();
        return;
      }
      if (active) {
        if (modalType === 'settings' || modalType === 'restart') pauseDialog(active);
        else if (modalType === 'pause') active.hidePause();
        else if (!modalType) active.showPause();
        else if (modalType === 'over') void leaveOver(active, home);
        else if (modalType === 'revive') {
          active.isReviveDialogShown = false;
          active.showGameOver();
        }
      } else if (modalType) {
        closeModal();
      } else if (pageName !== 'home') {
        home();
      } else {
        app.exitApp?.();
      }
    })
  ).catch(() => {});
}
