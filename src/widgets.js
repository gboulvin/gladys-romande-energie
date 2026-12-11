// -----------------------------------------------------------------------------
// Dashboard widgets: declarative contents the core renders itself. Each entry
// is keyed by the manifest widget `key` and registered by index.js.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import {
  energyAccount,
  getLastData,
  getLastError,
  refreshEnergyData,
} from './devices/energyAccount.js';

const logger = createLogger({ name: 'widgets' });

export const ENERGY_STATUS_WIDGET = 'energy_status';
const ACTIONS = { REFRESH: 'refresh' };

const L = (en, fr, de, es) => ({ en, fr, de, es });

function connectionStatus(config) {
  if (!hasCredentials(config)) {
    return {
      value: L('Not configured', 'Non configuré', 'Nicht konfiguriert', 'No configurado'),
      color: WIDGET_COLORS.WARNING,
    };
  }
  switch (getLastError()) {
    case null:
      return getLastData()
        ? {
            value: L('Connected', 'Connecté', 'Verbunden', 'Conectado'),
            color: WIDGET_COLORS.SUCCESS,
          }
        : {
            value: L('Waiting', 'En attente', 'Wartet', 'En espera'),
            color: WIDGET_COLORS.NEUTRAL,
          };
    case 'auth':
      return {
        value: L('Login refused', 'Connexion refusée', 'Anmeldung abgelehnt', 'Acceso rechazado'),
        color: WIDGET_COLORS.DANGER,
      };
    default:
      return {
        value: L('Unavailable', 'Indisponible', 'Nicht verfügbar', 'No disponible'),
        color: WIDGET_COLORS.DANGER,
      };
  }
}

// A live tile references a feature by external_id, read from the discovery
// payload so the widget and the device never disagree.
const featureId = (gladys, config, key) =>
  energyAccount.buildDevice(gladys, config).features.find((f) => f.external_id.endsWith(`:${key}`))
    ?.external_id;

export const WIDGETS = {
  [ENERGY_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${ENERGY_STATUS_WIDGET}`);
      const tile = (label, key, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: featureId(gladys, config, key),
      });
      return {
        ttl_seconds: 300,
        components: [
          tile(
            L('High tariff', 'Tarif haut', 'Hochtarif', 'Tarifa alta'),
            'tariff-high',
            'trending-up',
          ),
          tile(
            L('Low tariff', 'Tarif bas', 'Niedertarif', 'Tarifa baja'),
            'tariff-low',
            'trending-down',
          ),
          tile(
            L('Daily consumption', 'Conso du jour', 'Tagesverbrauch', 'Consumo diario'),
            'consumption-daily',
            'zap',
          ),
          {
            type: 'status',
            items: [
              {
                label: L('Customer area', 'Espace client', 'Kundenportal', 'Área de cliente'),
                icon: 'cloud',
                ...connectionStatus(config),
              },
            ],
          },
          {
            type: 'button',
            label: L('Refresh now', 'Actualiser', 'Jetzt aktualisieren', 'Actualizar ahora'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${ENERGY_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        // No scene event from a received action (loop rule, see src/scenes.js).
        await refreshEnergyData(gladys, config, { fireEvents: false });
        return L(
          'Data refreshed.',
          'Données actualisées.',
          'Daten aktualisiert.',
          'Datos actualizados.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
