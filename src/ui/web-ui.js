import { ads } from '../services/AdsService.js';
import { createNetworkGate } from '../services/NetworkGate.js';
import { AdPolicy } from '../core/AdPolicy.js';
import { SaveManager } from '../core/SaveManager.js';
import { DailyRewardSystem as Daily } from '../core/DailyRewardSystem.js';
import { GoalsSystem as Goals } from '../core/GoalsSystem.js';
import { CollectionSystem as Collection } from '../core/CollectionSystem.js';
import { SkinGenerator } from '../core/SkinGenerator.js';
import { GardenSystem } from '../core/GardenSystem.js';
import { EraSystem } from '../core/EraSystem.js';
import { MutatorSystem } from '../core/MutatorSystem.js';
import { i18n, I18nService } from '../services/I18n.js';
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
  <p>Pawfies stores your game progress, pet collection, earned coins, and preferences locally on your device without requiring an account or login.</p>
  <p>On Android, Google Mobile Ads (AdMob) and Google User Messaging Platform (UMP) manage ad consent where required and may process device/advertising identifiers, IP addresses, diagnostics, and ad interactions.</p>
  <p>You can review regional ad choices in <strong>Settings → Privacy &amp; Ads Consent</strong> when available, or view our full Privacy Policy below.</p>
</div>`;

const t = (key, params = {}) => i18n.t(key, params);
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
let lobbyMode = 'classic';
let selectedJumpEra = 0;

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
      if (b.width && b.height) {
        game.scale.setParentSize(b.width, b.height);
        game.scale.refresh();
      }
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
    i18n.setLanguage(save().settings?.language || 'en');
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
  return `<header class="top">${button('back', `${svgIcon('back')}<span>${esc(t('home'))}</span>`, 'back')}${wallet()}</header><div><div class="eyebrow">Pawfies / ${esc(title)}</div><h2>${esc(title)}</h2></div>`;
}

function page(name, html) {
  if (ads.busy) return;
  pageName = name;
  $('page').innerHTML = html;
  $('page').hidden = false;
  bind('back', home);
  window.scrollTo(0, 0);
}

function confirmNewRun(onConfirm) {
  if (save().currentRun) {
    dialog('confirm', t('start_over_title'), t('start_over_desc'), [
      ['cancel', t('keep_my_run'), closeModal],
      ['yes', t('start_new_run'), onConfirm, 'primary'],
    ]);
  } else {
    onConfirm();
  }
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
  i18n.setLanguage(s.settings?.language || 'en');
  s.garden = GardenSystem.ensureGarden(s.garden);
  Goals.syncDailyGoals(s.goals, s.profile.bestEra, s.profile.bestScore);
  manager().save();

  const ready = Daily.checkState(s.daily).status !== 'ALREADY_CLAIMED';
  const count = s.goals.items.filter((g) => g.completed).length;
  const gardenReady = GardenSystem.canCollectToday(s.garden);
  const gardenYield = GardenSystem.getDailyHarvestCoins(s.garden, s.collection);
  const unlockedTotal = GardenSystem.countUnlockedPets(s.collection);
  const bestEra = Math.max(1, s.profile.bestEra || 1);
  if (!selectedJumpEra || selectedJumpEra < 1 || selectedJumpEra > bestEra) {
    selectedJumpEra = bestEra;
  }

  const companion = s.garden.featuredPet || { era: 1, tier: 1 };
  const showcaseEra = lobbyMode === 'erajump' ? selectedJumpEra : companion.era;
  const showcaseTier = lobbyMode === 'erajump' ? Math.min(12, Math.max(6, Math.min(12, bestEra + 5))) : companion.tier;
  const showcaseInfo = getEraPetInfo(showcaseTier, showcaseEra);
  const showcaseSkin = SkinGenerator.getEraSkin(showcaseEra);
  const bestVal = lobbyMode === 'chaos' ? s.profile.chaosBestScore || 0 : s.profile.bestScore;
  const bestLabel = lobbyMode === 'chaos' ? t('chaos_best') : t('best');
  const chaosDaily = MutatorSystem.getDailyChaosMutators();
  const jumpCost = EraSystem.getEraJumpCost(selectedJumpEra);
  const canAdJump = ads.isReady() && AdPolicy.canShowRewarded('era_jump', { era: selectedJumpEra, maxUnlockedEra: bestEra });

  let modeContextHtml = `<span class="context-chip">${esc(t('era', { n: bestEra, name: SkinGenerator.getEraSkin(bestEra).name }))}</span>`;
  let playCtaLabel = `${svgIcon('play')}<span>${esc(t('play'))}</span>`;
  let secondaryJumpHtml = '';

  if (lobbyMode === 'chaos') {
    const mNames = chaosDaily.mutators.map((m) => m.name).join(' + ');
    modeContextHtml = `<div class="context-chip context-chaos">${svgIcon('bolt')}<span>${esc(t('chaos_badge', { names: mNames }))}</span></div>`;
    playCtaLabel = `${svgIcon('bolt')}<span>${esc(t('mode_chaos'))}</span>`;
  } else if (lobbyMode === 'erajump') {
    if (bestEra < 2) {
      modeContextHtml = `<div class="context-chip">${svgIcon('compass')}<span>${esc(t('erajump_locked'))}</span></div>`;
    } else {
      modeContextHtml = `<div class="erajump-bar">
        <button class="step-btn" id="jump-prev" aria-label="Previous era" ${selectedJumpEra <= 1 ? 'disabled' : ''}>${svgIcon('back')}</button>
        <div class="erajump-mid"><b>Era ${selectedJumpEra}: ${esc(showcaseSkin.name)}</b><small>${jumpCost === 0 ? esc(t('mode_classic')) : `${jumpCost} ${esc(t('coins'))}`}</small></div>
        <button class="step-btn step-next" id="jump-next" aria-label="Next era" ${selectedJumpEra >= bestEra ? 'disabled' : ''}>${svgIcon('back')}</button>
      </div>`;
      if (selectedJumpEra > 1) {
        playCtaLabel = `${svgIcon('compass')}<span>${esc(t('erajump_play', { coins: fmt(jumpCost) }))}</span>`;
        if (canAdJump) {
          secondaryJumpHtml = button('play-erajump-ad', `${svgIcon('play')}<span>${esc(t('erajump_free_ad'))}</span>`, 'secondary play-sub-btn');
        }
      }
    }
  }

  const ctaHtml = s.currentRun
    ? `<div class="lobby-cta-row">
        ${button('continue', `${svgIcon('play')}<span>${esc(t('resume_run'))}</span>`, 'play-3d')}
        ${button('play-main', lobbyMode === 'classic' ? `${svgIcon('plus')}<span>${esc(t('start_new_run'))}</span>` : playCtaLabel, lobbyMode === 'chaos' ? 'play-3d play-3d-chaos' : 'outline play-sub-btn')}
      </div>${secondaryJumpHtml}`
    : `<div class="lobby-cta-stack">
        ${button('play-main', playCtaLabel, `play-3d ${lobbyMode === 'chaos' ? 'play-3d-chaos' : ''}`)}
        ${secondaryJumpHtml}
      </div>`;

  page(
    'home',
    `<div class="lobby" data-mode="${lobbyMode}">
      <header class="lobby-top">
        <button class="icon-pill" id="settings" aria-label="${esc(t('settings'))}">${svgIcon('gear')}</button>
        <div class="lobby-stats">
          <span class="stat-pill"><span class="stat-lbl">${esc(bestLabel)}</span> <b>${fmt(bestVal)}</b></span>
          <button class="wallet-pill" id="wallet-jump">${svgIcon('coin')}<span>${fmt(s.profile.coins)}</span><i class="plus-dot">${svgIcon('plus')}</i></button>
        </div>
      </header>

      <section class="lobby-stage" data-era="${showcaseEra}">
        <div class="lobby-brand">
          <img src="assets/ui/icon_192.png" alt="">
          <div>
            <div class="eyebrow">${esc(t('app_name'))}</div>
            <h1>Pawfies</h1>
          </div>
        </div>

        <div class="lobby-arena">
          <div class="lobby-rail lobby-rail-left">
            <button class="lobby-rail-btn ${gardenReady ? 'has-badge' : ''}" id="garden">
              <i>${svgIcon('leaf')}</i>
              <b>${esc(t('garden'))}</b>
              <small>+${fmt(gardenYield)}</small>
            </button>
            <button class="lobby-rail-btn ${ready ? 'has-badge' : ''}" id="daily">
              <i>${svgIcon('gift')}</i>
              <b>${esc(t('daily_reward'))}</b>
              <small>${esc(ready ? t('claim') : '7d')}</small>
            </button>
          </div>

          <button class="lobby-pet-hero" id="lobby-mascot" aria-label="${esc(t('garden'))}">
            <div class="pet-halo"></div>
            <img src="${pet(showcaseTier, showcaseEra)}" alt="${esc(showcaseInfo.name)}" class="hero-pet-center">
            <span class="pet-tag">${esc(showcaseInfo.name)} · ${esc(t('era_short', { n: showcaseEra }))}</span>
          </button>

          <div class="lobby-rail lobby-rail-right">
            <button class="lobby-rail-btn" id="collection">
              <i>${svgIcon('paw')}</i>
              <b>${esc(t('collection'))}</b>
              <small>${fmt(unlockedTotal)}/120</small>
            </button>
            <button class="lobby-rail-btn" id="goals">
              <i>${svgIcon('target')}</i>
              <b>${esc(t('daily_goals'))}</b>
              <small>${count}/${s.goals.items.length}</small>
            </button>
          </div>
        </div>
      </section>

      <footer class="lobby-dock">
        <div class="mode-pill" role="tablist" aria-label="Game mode">
          <button class="mode-seg ${lobbyMode === 'classic' ? 'active' : ''}" data-mode="classic" role="tab" aria-selected="${lobbyMode === 'classic'}">${svgIcon('play')}<span>${esc(t('mode_classic'))}</span></button>
          <button class="mode-seg ${lobbyMode === 'chaos' ? 'active' : ''}" data-mode="chaos" role="tab" aria-selected="${lobbyMode === 'chaos'}">${svgIcon('bolt')}<span>${esc(t('mode_chaos'))}</span></button>
          <button class="mode-seg ${lobbyMode === 'erajump' ? 'active' : ''}" data-mode="erajump" role="tab" aria-selected="${lobbyMode === 'erajump'}">${svgIcon('compass')}<span>${esc(t('mode_erajump'))}</span></button>
        </div>
        <div class="mode-context">${modeContextHtml}</div>
        <div class="lobby-cta">${ctaHtml}</div>
      </footer>
    </div>`
  );

  for (const el of document.querySelectorAll('.mode-seg')) {
    el.addEventListener('click', () => {
      lobbyMode = el.dataset.mode || 'classic';
      home();
    });
  }
  bind('jump-prev', () => {
    if (selectedJumpEra > 1) {
      selectedJumpEra -= 1;
      home();
    }
  });
  bind('jump-next', () => {
    if (selectedJumpEra < bestEra) {
      selectedJumpEra += 1;
      home();
    }
  });
  bind('continue', () => start(true));
  bind('play-main', () => {
    confirmNewRun(() => {
      if (lobbyMode === 'chaos') {
        start(false, { startEra: 1, mode: 'chaos', chaosMutators: chaosDaily.ids });
        return;
      }
      if (lobbyMode === 'erajump' && selectedJumpEra > 1) {
        if (!manager().spendCoins(jumpCost)) {
          toast(`Need ${jumpCost} coins`);
          return;
        }
        manager().save();
        start(false, { startEra: selectedJumpEra, mode: 'classic' });
        return;
      }
      start(false, { startEra: 1, mode: 'classic' });
    });
  });
  bind('play-erajump-ad', () => {
    confirmNewRun(async () => {
      if (ads.busy) return;
      if (await requestReward('era_jump', null)) {
        start(false, { startEra: selectedJumpEra, mode: 'classic' });
      }
    });
  });
  bind('wallet-jump', garden);
  bind('lobby-mascot', garden);
  bind('garden', garden);
  bind('collection', () => collection(1));
  bind('daily', daily);
  bind('goals', goals);
  bind('settings', () => settings(false));
  syncMusic();
}

function start(resume, runOptions = {}) {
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
    game.scene.start('GameScene', {
      resume,
      startEra: runOptions.startEra ?? 1,
      mode: runOptions.mode ?? 'classic',
      chaosMutators: runOptions.chaosMutators ?? []
    });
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
        <div><div class="eyebrow">${esc(t('score'))}</div><div class="score" id="hud-score">0</div><div class="smalltext" id="hud-best">${esc(t('best'))} 0</div></div>
        <div><div class="eyebrow" id="hud-era">${esc(t('era_short', { n: 1 }))}</div><div class="era-chip" id="hud-name">Forest</div><div class="smalltext" id="hud-coins">${svgIcon('coin')} <span>0</span></div></div>
        <div class="next"><div class="eyebrow">${esc(t('next'))}</div><img id="hud-next" alt="Next pet"><div id="hud-next-name" class="smalltext"></div></div>
        <button class="pause" id="pause" aria-label="${esc(t('pause'))}">${svgIcon('pause')}</button>
      </header>
      <div class="game-status" id="hud-status">${esc(t('hud_slide_drop'))}</div>
    </div>
    <footer class="game-bottom">
      <div class="section-head"><span class="eyebrow" style="font-size:2.1cqw">${esc(t('evolution_path'))}</span><span id="hud-mutation" class="smalltext"></span></div>
      <div id="chain" class="chain"></div>
      <div class="boosters">${[
        ['shake', 'shake', t('boost_shake'), 100],
        ['pop', 'pop', t('boost_pop'), 150],
        ['upgrade', 'upgrade', t('boost_upgrade'), 200],
      ]
        .map(
          ([id, icon, name, cost]) =>
            `<button id="boost-${id}" class="boost"><span class="boost-ic">${svgIcon(icon)}</span><span>${esc(name)}</span><small id="cost-${id}">${esc(t('cost_coins', { n: cost }))}</small></button>`
        )
        .join('')}</div>
      <div class="hint">${esc(t('hud_slide_hint'))}</div>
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
  const isChaos = (r.getMode?.() || 'classic') === 'chaos';
  const modeBest = isChaos ? s.profile.chaosBestScore || 0 : s.profile.bestScore;
  const best = isChaos ? Math.max(score, modeBest) : Math.max(r.getBestScore(), modeBest);
  const activeMutators = r.getActiveMutators?.() || [];
  const mutStr = activeMutators.map((m) => m.name).join(', ');
  const coins = scene.getTotalWalletCoins();
  const adsReady = ads.isReady();
  const key = [e, n.tier, n.isShiny, n.mutation, state, score, best, isChaos, mutStr, coins, s.profile.coins, adsReady, i18n.getLanguage?.()].join('|');
  if (key === lastHud) return;
  lastHud = key;

  $('hud-score').textContent = fmt(score);
  $('hud-best').textContent = `${isChaos ? t('chaos_best') : t('best')} ${fmt(best)}`;
  $('hud-era').textContent = t('era_short', { n: e });
  $('hud-name').textContent = r.getCurrentSkin().name;
  const coinSpan = $('hud-coins')?.querySelector('span');
  if (coinSpan) coinSpan.textContent = fmt(coins);
  $('hud-next').src = pet(n.tier, e);
  $('hud-next-name').textContent = getEraPetInfo(n.tier, e).name;
  $('hud-status').classList.toggle('danger', state === 'DANGER');
  $('hud-status').classList.toggle('ascending', state === 'ASCENDING');
  $('hud-status').textContent =
    state === 'DANGER'
      ? t('hud_danger')
      : state === 'ASCENDING'
      ? t('hud_ascending')
      : state === 'DROPPING'
      ? t('hud_settling')
      : t('hud_slide_drop');
  $('hud-mutation').textContent = n.mutation
    ? `Next: ${n.mutation}`
    : n.isShiny
    ? `Next: ${t('shiny')}`
    : mutStr
    ? t('hud_mutators', { names: mutStr })
    : '';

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
      costEl.textContent = t('cost_coins', { n: cost });
      btnEl?.classList.remove('is-locked');
    } else if (adsReady) {
      costEl.textContent = t('watch_ad');
      btnEl?.classList.remove('is-locked');
    } else {
      costEl.textContent = t('need_coins', { n: cost });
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
    t('pause_title'),
    t('pause_body'),
    [
      ['resume', t('resume'), () => scene.hidePause(), 'primary'],
      [
        'restart',
        t('restart'),
        () =>
          dialog('restart', t('restart_q'), t('restart_body'), [
            ['yes', t('restart'), () => start(false), 'primary'],
            ['no', t('cancel'), () => pauseDialog(scene)],
          ]),
      ],
      ['settings', t('settings'), () => settings(true)],
      ['home', t('home'), home],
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
      if (paused && scene?.scene?.isPaused()) scene.scene.resume();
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
    t('revive_q'),
    t('revive_body_web'),
    [
      [
        'revive',
        t('revive_watch'),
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
        t('end_run'),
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

async function shareRunResult(score, era, mode) {
  const skin = SkinGenerator.getEraSkin(era).name;
  const tag = mode === 'chaos' ? 'Chaos Jar ' : '';
  const text = `Pawfies ${tag}Run: Score ${fmt(score)} | Era ${era} (${skin})!`;
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Pawfies', text });
      return;
    }
  } catch {
    // Fallback to clipboard copy below
  }
  try {
    await navigator.clipboard?.writeText(text);
  } catch {
    // Ignore clipboard unavailability on insecure origins
  }
  toast(t('share_copied'));
}

export function overDialog(scene) {
  const s = save();
  const r = scene.runManager;
  const mode = r.getMode?.() || 'classic';
  const earnedCoins = scene.lastRunEarnedCoins || 0;
  const canDouble =
    ads.isReady() &&
    AdPolicy.canShowRewarded('double_over_coins', {
      earnedCoins,
      alreadyDoubledOverCoins: !!scene.alreadyDoubledOverCoins,
    });
  const bestLabel = mode === 'chaos' ? t('chaos_best') : t('best');
  const bestScoreVal = mode === 'chaos' ? s.profile.chaosBestScore || 0 : s.profile.bestScore;

  const actions = [];
  if (canDouble) {
    actions.push([
      'over-2x-coins',
      t('double_over_coins', { n: fmt(earnedCoins) }),
      async () => {
        if (ads.busy || scene.alreadyDoubledOverCoins) return;
        if (await requestReward('double_over_coins', scene)) {
          const added = scene.doubleOverCoins();
          if (added > 0) {
            scene.justWatchedRewarded = true;
            toast(t('coins_earned', { n: fmt(added) }));
            overDialog(scene);
          }
        }
      },
      'secondary',
    ]);
  }
  actions.push([
    'share-run',
    `${svgIcon('share')}<span>${esc(t('share_score'))}</span>`,
    () => void shareRunResult(r.getScore(), r.getCurrentEra(), mode),
    'outline',
  ]);
  actions.push([
    'retry',
    t('play_again'),
    () =>
      leaveOver(scene, () =>
        start(false, {
          startEra: scene.startEra || 1,
          mode: scene.runMode || 'classic',
          chaosMutators: scene.chaosMutators || [],
        })
      ),
    'primary',
  ]);
  actions.push(['home', t('home'), () => leaveOver(scene, home)]);

  dialog(
    'over',
    t('game_over'),
    `<div class="big-score">${fmt(r.getScore())}</div>
    ${earnedCoins > 0 ? `<div class="coins-earned-pill">${svgIcon('coin')}<span>${esc(t('coins_earned', { n: fmt(scene.alreadyDoubledOverCoins ? earnedCoins * 2 : earnedCoins) }))}</span></div>` : ''}
    <div class="statgrid">
      <div class="card"><div class="eyebrow">${esc(bestLabel)}</div><strong>${fmt(bestScoreVal)}</strong></div>
      <div class="card"><div class="eyebrow">${esc(t('coins'))}</div><strong>${fmt(save().profile.coins)}</strong></div>
    </div>
    <p>${esc(t('era_short', { n: r.getCurrentEra() }))} (${esc(SkinGenerator.getEraSkin(r.getCurrentEra()).name)}) · ${esc(t('merges_label', { n: r.getTotalMerges() }))}</p>`,
    actions,
    img(9, r.getCurrentEra(), 'mascot')
  );
  // Make Retry + Home sit side-by-side cleanly when enough actions
  const dlg = $('modal')?.querySelector('.dialog');
  const retryBtn = $('modal-retry');
  const homeBtn = $('modal-home');
  if (dlg && retryBtn && homeBtn) {
    const row = document.createElement('div');
    row.className = 'modal-row-2';
    dlg.insertBefore(row, retryBtn);
    row.append(retryBtn, homeBtn);
  }
}

function garden() {
  const s = save();
  s.garden = GardenSystem.ensureGarden(s.garden);
  const fp = s.garden.featuredPet || { era: 1, tier: 1 };
  const fpInfo = getEraPetInfo(fp.tier, fp.era);
  const yieldCoins = GardenSystem.getDailyHarvestCoins(s.garden, s.collection);
  const canHarvest = GardenSystem.canCollectToday(s.garden);
  const canAdDouble = ads.isReady() && AdPolicy.canShowRewarded('garden_double', { canCollectGarden: canHarvest });
  const catalog = GardenSystem.getCatalog();
  const placedItems = catalog.filter((item) => s.garden.placedItems.includes(item.id));
  const companions = GardenSystem.getUnlockedPets(s.collection, Math.max(10, s.profile.bestEra));

  page(
    'garden',
    header(t('garden')) +
      `<section class="garden-stage" data-era="${fp.era}">
        <div class="garden-badge-row">
          <span class="garden-yield-pill">${svgIcon('leaf')}<span>${esc(t('garden_sub', { n: fmt(yieldCoins) }))}</span></span>
        </div>
        <div class="garden-pet-spot">
          <img src="${pet(fp.tier, fp.era)}" alt="${esc(fpInfo.name)}" class="garden-hero-pet">
          <span class="pet-tag">${esc(fpInfo.name)} · Era ${fp.era}</span>
        </div>
        <div class="garden-decor-row">
          ${placedItems
            .map(
              (item) =>
                `<span class="decor-chip" style="background:${item.tone}">${svgIcon(item.icon)}<small>${esc(t(item.nameKey))}</small></span>`
            )
            .join('')}
        </div>
      </section>

      <div class="card garden-harvest-card">
        <div class="goal-line"><b>${esc(t('garden'))}</b><span>+${fmt(yieldCoins)} ${esc(t('coins'))}</span></div>
        ${
          canHarvest
            ? `<div class="modal-row-2">
                ${button('garden-collect', `${svgIcon('coin')}<span>${esc(t('garden_collect', { n: fmt(yieldCoins) }))}</span>`, 'primary')}
                ${canAdDouble ? button('garden-collect-2x', `${svgIcon('play')}<span>${esc(t('garden_collect_2x', { n: fmt(yieldCoins * 2) }))}</span>`, 'secondary') : ''}
              </div>`
            : `<button class="outline" disabled>${svgIcon('check')}<span>${esc(t('garden_collected'))}</span></button>`
        }
      </div>

      <div class="section-head"><h3>${esc(t('garden_companions'))}</h3><span class="muted">${companions.length}</span></div>
      <div class="companion-strip">
        ${companions
          .map((c) => {
            const selected = c.era === fp.era && c.tier === fp.tier;
            return `<button class="companion-btn ${selected ? 'selected' : ''}" data-era="${c.era}" data-tier="${c.tier}">
              <img src="${pet(c.tier, c.era)}" alt="">
              <span>${esc(c.name)}</span>
            </button>`;
          })
          .join('')}
      </div>

      <div class="section-head"><h3>${esc(t('garden_decor'))}</h3></div>
      <div class="garden-shop-grid">
        ${catalog
          .map((item) => {
            const owned = s.garden.unlockedItems.includes(item.id);
            const shown = s.garden.placedItems.includes(item.id);
            const affordable = s.profile.coins >= item.cost;
            return `<div class="card decor-card ${owned ? 'owned' : ''}">
              <div class="decor-top">
                <i style="background:${item.tone}">${svgIcon(item.icon)}</i>
                <div>
                  <b>${esc(t(item.nameKey))}</b>
                  <small>+${item.dailyBonus}/day</small>
                </div>
              </div>
              ${
                owned
                  ? `<button class="outline decor-action" data-toggle-decor="${item.id}">${esc(shown ? t('garden_place') : t('garden_store'))}</button>`
                  : `<button class="${affordable ? 'primary' : 'outline'} decor-action" data-buy-decor="${item.id}" ${affordable ? '' : 'disabled'}>${svgIcon('coin')}<span>${fmt(item.cost)}</span></button>`
              }
            </div>`;
          })
          .join('')}
      </div>`
  );

  bind('garden-collect', () => {
    const gained = GardenSystem.collectDaily(s, false);
    if (gained > 0) {
      manager().save();
      toast(t('coins_earned', { n: fmt(gained) }));
      garden();
    }
  });
  bind('garden-collect-2x', async () => {
    if (ads.busy) return;
    if (await requestReward('garden_double', null)) {
      const gained = GardenSystem.collectDaily(s, true);
      if (gained > 0) {
        manager().save();
        toast(t('coins_earned', { n: fmt(gained) }));
        garden();
      }
    }
  });
  for (const el of document.querySelectorAll('.companion-btn')) {
    el.addEventListener('click', () => {
      const ce = Number(el.dataset.era);
      const ct = Number(el.dataset.tier);
      if (GardenSystem.setFeaturedPet(s.garden, s.collection, ce, ct)) {
        manager().save();
        garden();
      }
    });
  }
  for (const el of document.querySelectorAll('[data-buy-decor]')) {
    el.addEventListener('click', () => {
      if (GardenSystem.buyItem(s, el.dataset.buyDecor)) {
        manager().save();
        garden();
      }
    });
  }
  for (const el of document.querySelectorAll('[data-toggle-decor]')) {
    el.addEventListener('click', () => {
      if (GardenSystem.togglePlaceItem(s.garden, el.dataset.toggleDecor)) {
        manager().save();
        garden();
      }
    });
  }
}

function collection(e) {
  const s = save();
  const max = Math.max(10, s.profile.bestEra, ...Object.keys(s.collection).filter((k) => /^\d+$/.test(k)).map(Number));
  const status = Collection.getEraStatus(s.collection, e);

  page(
    'collection',
    header(t('collection')) +
      `<div class="era-banner"><b>${esc(t('era_short', { n: e }))}</b><select id="era-select" aria-label="Choose era">${Array.from(
        { length: max },
        (_, i) => `<option value="${i + 1}" ${e === i + 1 ? 'selected' : ''}>${esc(SkinGenerator.getEraSkin(i + 1).name)}</option>`
      ).join('')}</select></div>
      <div class="card goal"><div class="goal-line"><b>${esc(t('discovered_of', { n: status.unlockedCount }))}</b><span class="muted">${
        esc(status.isComplete ? t('complete_lbl') : t('keep_merging'))
      }</span></div><div class="bar"><span style="width:${(status.unlockedCount / 12) * 100}%"></span></div></div>
      <div class="pet-grid">${Collection.getEraPets(s.collection, e)
        .map(
          (p) =>
            `<button class="pet-card ${p.unlocked ? '' : 'locked'} ${p.isShiny ? 'shiny' : ''}" data-tier="${p.tier}">${img(
              p.tier,
              e
            )}<b>${p.unlocked ? esc(p.name) : esc(t('undiscovered'))}</b><small>${esc(t('tier_n', { n: p.tier }))}${p.isShiny ? ` · ${esc(t('shiny'))}` : ''}</small></button>`
        )
        .join('')}</div>${
        status.isComplete && !status.isRewardClaimed ? button('era-claim', t('claim_n_coins', { n: status.rewardCoins }), 'primary') : ''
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
    header(t('daily_reward')) +
      `<div class="card"><div class="eyebrow">${esc(t('your_streak'))}</div><h2>${esc(t('days_n', { n: d.streak }))}</h2><p>${esc(t('daily_treat'))}</p></div>
      <div class="reward-grid">${Array.from({ length: 7 }, (_, i) => {
        const day = i + 1;
        const r = Daily.getRewardForDay(day);
        return `<div class="reward ${day === d.currentDay ? 'current' : ''} ${
          day < d.currentDay || (day === d.currentDay && d.status === 'ALREADY_CLAIMED') ? 'claimed' : ''
        }"><small>${esc(t('day_n', { n: day }))}</small><span style="font-size:24px">${r.isChest ? svgIcon('gift') : svgIcon('coin')}</span><b>${fmt(
          r.coins
        )}</b></div>`;
      }).join('')}</div>${
        d.status === 'ALREADY_CLAIMED'
          ? `<div class="card">${svgIcon('check')} ${esc(t('claimed_today_msg'))}</div>`
          : button('daily-claim', t('claim_n_coins', { n: fmt(d.coins) }), 'primary') +
            (adsReady ? button('daily-double', t('double_reward'), 'secondary') : '')
      }${d.status === 'MISSED_DAY' && d.canUseStreakSaver && adsReady ? button('streak-save', t('streak_saver')) : ''}`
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
    header(t('daily_goals')) +
      `<p>${esc(t('daily_goals_sub'))}</p>${s.goals.items
        .map(
          (g) =>
            `<div class="card goal"><div class="goal-line"><b>${esc(g.description)}</b><span class="muted">${
              g.completed ? `${svgIcon('check')} ${esc(t('done_lbl'))}` : `${g.current}/${g.target}`
            }</span></div><div class="bar"><span style="width:${Math.min(100, (g.current / g.target) * 100)}%"></span></div></div>`
        )
        .join('')}<div class="card goal"><h3>${esc(t('daily_chest_title'))}</h3><p>${esc(t('daily_chest_desc'))}</p><button id="claim-chest" class="primary" ${
        !Goals.areAllGoalsCompleted(s.goals) || s.goals.chestClaimed ? 'disabled' : ''
      }>${esc(s.goals.chestClaimed ? t('claimed') : t('claim_chest'))}</button></div>`
  );

  bind('claim-chest', () => {
    manager().addCoins(Goals.claimChest(s.goals));
    manager().save();
    goals();
  });
}

function showPrivacyDialog(inGame) {
  dialog('privacy', t('privacy_policy'), PRIVACY_HTML, [
    ['full', t('full_privacy_policy'), () => { window.location.assign('./privacy.html'); }],
    ['close', inGame ? t('back_to_settings') : t('close'), () => (inGame ? settings(true) : closeModal()), 'primary'],
  ]);
}

function settings(inGame) {
  const rows = [
    ['sound', t('sound'), t('sound_desc'), 'icon_sound.png'],
    ['music', t('music'), t('music_desc'), 'icon_music.png'],
    ['vibration', t('vibration'), t('vibration_desc'), 'icon_haptic.png'],
    ['reduceEffects', t('reduce_effects'), t('reduce_effects_desc'), ''],
  ];
  const curLang = save().settings?.language || 'en';

  const html = `<div class="card">${rows
    .map(
      ([key, label, desc, icon]) =>
        `<div class="setting">${
          icon ? `<img src="assets/ui/${icon}" alt="">` : `<span class="setting-icon">${svgIcon('effects')}</span>`
        }<label for="set-${key}"><b>${esc(label)}</b><p>${esc(desc)}</p></label><input class="switch" type="checkbox" id="set-${key}" ${
          save().settings[key] ? 'checked' : ''
        }></div>`
    )
    .join('')}
    <div class="setting">
      <span class="setting-icon">${svgIcon('compass')}</span>
      <label for="lang-select"><b>${esc(t('language'))}</b><p>${esc(t('lang_' + curLang))}</p></label>
      <select id="lang-select" class="lang-select" aria-label="${esc(t('language'))}">
        ${I18nService.SUPPORTED_LANGUAGES.map(({ code, label }) => `<option value="${code}" ${curLang === code ? 'selected' : ''}>${esc(label)}</option>`).join('')}
      </select>
    </div>
  </div><p>${esc(t('local_save_note'))}</p>${
    ads.hasPrivacyOptions ? button('ad-privacy', t('privacy_options')) : ''
  }${button('privacy-open', `${svgIcon('shield')}<span>${esc(t('privacy_policy'))}</span>`, 'outline')}`;

  if (inGame) {
    dialog('settings', t('settings'), html, [['back', t('back'), () => pauseDialog(active), 'primary']]);
  } else {
    page('settings', header(t('settings')) + html);
  }

  $('lang-select')?.addEventListener('change', (ev) => {
    const nextLang = ev.target.value;
    manager().updateSettings({ language: nextLang });
    manager().save();
    i18n.setLanguage(nextLang);
    if (active) attachScene(active);
    settings(inGame);
  });

  bind('privacy-open', () => showPrivacyDialog(inGame));
  bind('ad-privacy', async () => {
    if (ads.busy) return;
    const ok = await ads.privacyOptions(adHooks(active));
    toast(ok ? 'Privacy options updated.' : t('privacy_unavailable'));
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
