import { webAds } from '../ads/web-ads.js';

export class AdsService {
  static instance = null;

  static getInstance() {
    return (this.instance ??= new AdsService());
  }

  async initialize() {
    void webAds.initialize();
  }

  get hasPrivacyOptions() {
    return typeof webAds.privacyOptions === 'function';
  }

  async privacyOptions(options) {
    return this.hasPrivacyOptions ? webAds.privacyOptions(options) : false;
  }

  isReady() {
    return webAds.available();
  }

  get busy() {
    return webAds.busy;
  }

  get lastReward() {
    return webAds.lastReward;
  }

  async showRewarded(placement, options = {}) {
    const rewards = {
      revive: 'a revive (clear the five highest pets)',
      double_daily: 'double the daily coins',
      streak_saver: 'a restored daily streak',
      powerup_shake: 'one Shake Jar booster',
      powerup_pop: 'one Pop Small booster',
      powerup_upgrade: 'one Upgrade booster',
      double_over_coins: 'double your run coins',
      era_jump: 'a free Era Jump start',
      garden_double: 'double the daily Cozy Garden coins',
    };
    if (!rewards[placement]) return false;
    return webAds.request('reward', placement, { reward: rewards[placement], ...options });
  }

  async showInterstitial(name, options = {}) {
    return webAds.request('interstitial', name, options);
  }
}

export const ads = AdsService.getInstance();
