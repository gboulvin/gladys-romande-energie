import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  FEATURE,
  TARIFF_CHANGED_TRIGGER,
  energyAccount,
  getLastData,
  getLastError,
  refreshEnergyData,
  resetState,
} from '../src/devices/energyAccount.js';
import { fetchEnergyData } from '../src/romande.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch } from './helpers.js';

const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });
const featureId = (gladys, key) =>
  gladys
    .externalIds('energy-account', energyAccount.deviceExternalId(gladys, config).split(':').pop())
    .feature(key);

beforeEach(resetState);

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id}: ${column}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('the external id derives from the account, not from the login in clear', () => {
  const gladys = createFakeGladys();
  const id = energyAccount.deviceExternalId(gladys, config);
  assert.ok(!id.includes('example'));
  assert.equal(
    id,
    energyAccount.deviceExternalId(gladys, normalizeConfig({ username: 'ME@example.com ' })),
  );
  assert.notEqual(
    id,
    energyAccount.deviceExternalId(gladys, normalizeConfig({ username: 'other@x.ch' })),
  );
});

test('the poller reads at the configured interval and routes by external_id', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  t.mock.method(globalThis, 'fetch', fakeFetch());
  const gladys = createFakeGladys();
  const poll = createPoller();
  const device = { external_id: energyAccount.deviceExternalId(gladys, config) };
  assert.equal(findBlueprintByDevice(gladys, device, config), energyAccount);
  assert.equal(await poll(gladys, device, config), true);
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
  assert.equal(await poll(gladys, device, config), false);
  t.mock.timers.tick(3600_000);
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, { external_id: 'nope' }, config), false);
});

test('a refresh publishes the four states', async () => {
  const gladys = createFakeGladys();
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.TARIFF_HIGH)), 0.28);
  assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.TARIFF_LOW)), 0.2);
  assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.TOTAL)), 1234.5);
  assert.equal(gladys.fake.lastState(featureId(gladys, FEATURE.DAILY)), 8.2);
  assert.equal(getLastData().tariffHigh, 0.28);
});

test('tariff_changed fires on a change only, not on the first read nor an unchanged one', async () => {
  const gladys = createFakeGladys();
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch({ high: 0.3 }) });
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [{ key, data }] = gladys.fake.sceneEvents;
  assert.equal(key, TARIFF_CHANGED_TRIGGER);
  assert.equal(data.tariff_high, 0.3);
  assert.equal(data.previous_tariff_high, 0.28);
  assert.equal(data.device, energyAccount.deviceExternalId(gladys, config));
});

test('without fireEvents the change is kept for the next poll', async () => {
  const gladys = createFakeGladys();
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  await refreshEnergyData(gladys, config, {
    fetchImpl: fakeFetch({ low: 0.1 }),
    fireEvents: false,
  });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch({ low: 0.1 }) });
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('missing credentials and refused logins are reported, never published', async () => {
  const gladys = createFakeGladys();
  await assert.rejects(refreshEnergyData(gladys, normalizeConfig()), /credentials/);
  await assert.rejects(
    refreshEnergyData(gladys, config, { fetchImpl: fakeFetch({ status: 401 }) }),
    /refused/,
  );
  assert.equal(getLastError(), 'auth');
  assert.equal(gladys.fake.states.length, 0);
});

test('the client sends the credentials to the login only, and rejects odd answers', async () => {
  const fetchImpl = fakeFetch();
  await fetchEnergyData(config, fetchImpl);
  const withPassword = fetchImpl.calls.filter((c) => String(c.options.body ?? '').includes('pw'));
  assert.equal(withPassword.length, 1);
  assert.match(withPassword[0].url, /\/auth\/login$/);
  await assert.rejects(fetchEnergyData(config, fakeFetch({ high: null })), /tariffs\.high/);
  await assert.rejects(fetchEnergyData(config, fakeFetch({ status: 500 })), /HTTP 500/);
});

test('the test_connection action answers in four languages', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch());
  const message = await energyAccount.actions.test_connection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /0\.28/);
  await assert.rejects(
    energyAccount.actions.test_connection(createFakeGladys(), { config: normalizeConfig() }),
    /Fill in/,
  );
});
