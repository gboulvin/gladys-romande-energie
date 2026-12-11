import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { refreshEnergyData, resetState } from '../src/devices/energyAccount.js';
import { ENERGY_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { fakeFetch } from './helpers.js';

const gladys = createFakeGladys();
const config = normalizeConfig({ username: 'me@example.com', password: 'pw' });
const widget = WIDGETS[ENERGY_STATUS_WIDGET];
const getContent = (cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });
const statusColor = async (cfg) =>
  (await getContent(cfg)).components.find((c) => c.type === 'status').items[0].color;

beforeEach(resetState);

test('the content is rendered exactly as sent', async () => {
  assert.deepEqual(validateWidgetContent(await getContent()), []);
  assert.deepEqual(validateWidgetContent(await getContent(normalizeConfig())), []);
});

test('the live tiles reference features the integration publishes', async () => {
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent()).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature), tile.device_feature);
});

test('the connection status follows the configuration and the last read', async (t) => {
  assert.equal(await statusColor(normalizeConfig()), 'warning');
  assert.equal(await statusColor(config), 'neutral');
  await refreshEnergyData(gladys, config, { fetchImpl: fakeFetch() });
  assert.equal(await statusColor(config), 'success');
  await assert.rejects(
    refreshEnergyData(gladys, config, { fetchImpl: fakeFetch({ status: 401 }) }),
  );
  assert.equal(await statusColor(config), 'danger');
  t.diagnostic('status covered');
});

test('the refresh button reads the data and answers a short four-language toast', async (t) => {
  t.mock.method(globalThis, 'fetch', fakeFetch());
  const button = (await getContent()).components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, {
    actionKey: button.action.key,
    params: {},
    settings: {},
    config,
  });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(toast[lang].length <= 200);
});

test('an unknown widget action fails, so the user sees the error', async () => {
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
