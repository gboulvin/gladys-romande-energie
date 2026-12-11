import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import {
  energyAccount,
  TARIFF_CHANGED_TRIGGER,
  refreshEnergyData,
} from '../src/devices/energyAccount.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });
const keysOf = (list) => (list ?? []).map((entry) => entry.key);
const declaration = (list, key) => manifest[list].find((entry) => entry.key === key);

test('refresh_data returns only declared outputs and fires no scene event', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch());
  const gladys = createFakeGladys();
  const outputs = await SCENE_ACTIONS.refresh_data(gladys, { fields: {}, config });
  assert.deepEqual(outputs, {
    tariff_high: 0.28,
    tariff_low: 0.2,
    total_kwh: 1234.5,
    daily_kwh: 8.2,
  });
  const declared = keysOf(declaration('scene_actions', 'refresh_data').outputs);
  for (const key of Object.keys(outputs)) assert.ok(declared.includes(key), key);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('refresh_data fails the action when the customer area refuses the login', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch({ status: 401 }));
  await assert.rejects(
    SCENE_ACTIONS.refresh_data(createFakeGladys(), { fields: {}, config }),
    /refused/,
  );
});

test('tariff_changed data only carries declared keys, as primitives', async () => {
  const gladys = createFakeGladys();
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch({ high: 0.35 }) });
  const [{ data }] = gladys.fake.sceneEvents;
  const trigger = declaration('scene_triggers', TARIFF_CHANGED_TRIGGER);
  const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
  for (const [key, value] of Object.entries(data)) {
    assert.ok(declared.includes(key), `data.${key} is not declared`);
    assert.notEqual(typeof value, 'object');
  }
  assert.equal(data.device, energyAccount.deviceExternalId(gladys, config));
});
