// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  username: '',
  password: '',
  // Seconds between two reads of the customer area. Gladys polls at most once
  // a minute: slower intervals are applied by skipping polls (see createPoller
  // in src/devices/index.js). Tariffs and meter data change slowly, and the
  // customer area is not meant to be hammered.
  poll_frequency: 3600,
};

export const MIN_POLL_FREQUENCY = 900;
export const MAX_POLL_FREQUENCY = 86400;

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    username: String(raw.username ?? '').trim(),
    password: String(raw.password ?? ''),
    // Out-of-range or garbled values fall back instead of hammering the cloud.
    poll_frequency:
      Number.isFinite(frequency) &&
      frequency >= MIN_POLL_FREQUENCY &&
      frequency <= MAX_POLL_FREQUENCY
        ? frequency
        : DEFAULT_CONFIG.poll_frequency,
  };
}

export function hasCredentials(config) {
  return config.username !== '' && config.password !== '';
}
