// Browser equivalents of the original native plugins. No network dependencies.
export const Preferences = {
  async get({ key }) {
    return { value: localStorage.getItem(key) };
  },
  async set({ key, value }) {
    localStorage.setItem(key, value);
  },
  async remove({ key }) {
    localStorage.removeItem(key);
  },
};

export const ImpactStyle = {
  Light: 'light',
  Medium: 'medium',
  Heavy: 'heavy',
};

export const NotificationType = {
  Success: 'success',
};

export const Haptics = {
  async impact({ style }) {
    globalThis.navigator?.vibrate?.({ light: 15, medium: 30, heavy: 60 }[style] || 15);
  },
  async notification() {
    globalThis.navigator?.vibrate?.([30, 50, 40]);
  },
};
