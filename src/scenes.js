// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`.
//
// Never fire a scene event as a consequence of a received action: a scene bound
// to it would loop through the integration (hence `fireEvents: false`).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { refreshEnergyData } from './devices/energyAccount.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the customer area now. Throwing fails THIS action only (bad
  // credentials, service down): the scene logs it and continues.
  async refresh_data(gladys, { config }) {
    logger.info('Scene action refresh_data');
    const data = await refreshEnergyData(gladys, config, { fireEvents: false });
    return {
      tariff_high: data.tariffHigh,
      tariff_low: data.tariffLow,
      total_kwh: data.totalKwh,
      daily_kwh: data.dailyKwh,
    };
  },
};
