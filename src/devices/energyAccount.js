// -----------------------------------------------------------------------------
// Device type: ENERGY ACCOUNT
// One device per customer account: the electricity tariffs (high / low, CHF per
// kWh) and the consumption read from the Romande Energie customer area.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';
import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { hasCredentials } from '../config.js';
import { fetchEnergyData, RomandeEnergieError } from '../romande.js';

const DEVICE_TYPE = 'energy-account';
const logger = createLogger({ name: DEVICE_TYPE });

// Scene trigger key, as declared in the manifest. Keys are forever.
export const TARIFF_CHANGED_TRIGGER = 'tariff_changed';

export const FEATURE = {
  TARIFF_HIGH: 'tariff-high',
  TARIFF_LOW: 'tariff-low',
  TOTAL: 'consumption-total',
  DAILY: 'consumption-daily',
};

// Last successful read, shared with the scene action and the widget.
let lastData = null;
let lastError = null;
// Tariffs the last `tariff_changed` comparison was made against.
let baseline = null;

export const getLastData = () => lastData;
export const getLastError = () => lastError;
export function resetState() {
  lastData = null;
  lastError = null;
  baseline = null;
}

// Stable id of the account: a hash of the login, never the login itself (the
// external id appears in logs and URLs).
function platformId(config) {
  const login = config.username.toLowerCase();
  return createHash('sha256')
    .update(login || 'unconfigured')
    .digest('hex')
    .slice(0, 16);
}

export const energyAccount = {
  key: DEVICE_TYPE,

  sceneTriggers: [TARIFF_CHANGED_TRIGGER],

  deviceExternalId(gladys, config) {
    return gladys.externalIds(DEVICE_TYPE, platformId(config)).device;
  },

  buildDevice(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
    return {
      name: 'Romande Energie',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'High tariff (CHF/kWh)',
          external_id: ids.feature(FEATURE.TARIFF_HIGH),
          category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
          type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
          min: 0,
          max: 10,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Low tariff (CHF/kWh)',
          external_id: ids.feature(FEATURE.TARIFF_LOW),
          category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
          type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
          min: 0,
          max: 10,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Total consumption',
          external_id: ids.feature(FEATURE.TOTAL),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.INDEX,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          min: 0,
          max: 10_000_000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Daily consumption',
          external_id: ids.feature(FEATURE.DAILY),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
          unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
          min: 0,
          max: 100_000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  actions: {
    async test_connection(gladys, { config }) {
      if (!hasCredentials(config)) {
        throw new Error('Fill in your Romande Energie e-mail and password first.');
      }
      const data = await fetchEnergyData(config);
      return {
        en: `Connection OK: high tariff ${data.tariffHigh} CHF/kWh, low tariff ${data.tariffLow} CHF/kWh.`,
        fr: `Connexion OK : tarif haut ${data.tariffHigh} CHF/kWh, tarif bas ${data.tariffLow} CHF/kWh.`,
        de: `Verbindung OK: Hochtarif ${data.tariffHigh} CHF/kWh, Niedertarif ${data.tariffLow} CHF/kWh.`,
        es: `Conexión OK: tarifa alta ${data.tariffHigh} CHF/kWh, tarifa baja ${data.tariffLow} CHF/kWh.`,
      };
    },
  },

  async onPoll(gladys, config) {
    await refreshEnergyData(gladys, config);
  },
};

/**
 * Read the customer area, publish the states and fire `tariff_changed` when a
 * tariff differs from the previous read. Throws on failure (the poller retries
 * at the next poll); the error is remembered for the widget.
 * `fireEvents: false` (scene actions) never fires a trigger, and leaves the
 * baseline alone so the next poll still reports the change: a scene bound to
 * the event must not loop through the integration.
 */
export async function refreshEnergyData(
  gladys,
  config,
  { fetchImpl = fetch, fireEvents = true } = {},
) {
  if (!hasCredentials(config)) {
    throw new RomandeEnergieError('auth', 'No Romande Energie credentials configured');
  }
  let data;
  try {
    data = await fetchEnergyData(config, fetchImpl);
  } catch (err) {
    lastError = err.code ?? 'http';
    throw err;
  }
  lastError = null;
  lastData = { ...data, at: Date.now() };

  const ids = gladys.externalIds(DEVICE_TYPE, platformId(config));
  await gladys.publishStates([
    { device_feature_external_id: ids.feature(FEATURE.TARIFF_HIGH), state: data.tariffHigh },
    { device_feature_external_id: ids.feature(FEATURE.TARIFF_LOW), state: data.tariffLow },
    { device_feature_external_id: ids.feature(FEATURE.TOTAL), state: data.totalKwh },
    { device_feature_external_id: ids.feature(FEATURE.DAILY), state: data.dailyKwh },
  ]);

  if (!fireEvents) {
    return data;
  }
  // One event per CHANGE, never on the first read nor on an unchanged value.
  const previous = baseline;
  baseline = { tariffHigh: data.tariffHigh, tariffLow: data.tariffLow };
  if (
    previous &&
    (previous.tariffHigh !== data.tariffHigh || previous.tariffLow !== data.tariffLow)
  ) {
    logger.info('Tariff changed');
    await gladys.publishSceneEvent(TARIFF_CHANGED_TRIGGER, {
      device: ids.device,
      tariff_high: data.tariffHigh,
      tariff_low: data.tariffLow,
      previous_tariff_high: previous.tariffHigh,
      previous_tariff_low: previous.tariffLow,
    });
  }
  return data;
}
