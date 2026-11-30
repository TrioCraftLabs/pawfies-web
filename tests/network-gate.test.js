import test from 'node:test';
import assert from 'node:assert/strict';
import { createNetworkGate } from '../src/services/NetworkGate.js';

function mockEnv({ onLine = true, fetchImpl } = {}) {
  return {
    navigator: { onLine },
    fetch: fetchImpl,
    AbortController,
    setTimeout,
    clearTimeout,
    window: { addEventListener() {} },
    document: { hidden: false, addEventListener() {} },
  };
}

test('network gate blocks when offline and resolves ensureReady after reconnect', async () => {
  let online = false;
  let off = 0;
  let on = 0;
  const env = mockEnv({
    onLine: true,
    fetchImpl: async () => {
      if (!online) throw new Error('ERR_NAME_NOT_RESOLVED');
      return { type: 'opaque' };
    },
  });

  const gate = createNetworkGate({
    env,
    timeoutMs: 200,
    onOffline: () => off++,
    onOnline: () => on++,
  });

  let unlocked = false;
  const waiter = gate.ensureReady().then(() => {
    unlocked = true;
  });
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(gate.blocked, true);
  assert.equal(unlocked, false);
  assert.equal(off, 1);

  online = true;
  assert.equal(await gate.check(), true);
  await waiter;
  assert.equal(unlocked, true);
  assert.equal(gate.blocked, false);
  assert.equal(on, 1);
});
