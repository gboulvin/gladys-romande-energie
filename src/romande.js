// -----------------------------------------------------------------------------
// Client of the Romande Energie customer area (cloud).
//
// Romande Energie publishes no documented public API: the paths and the JSON
// shapes below are an ASSUMPTION about the customer-area web service, isolated
// in this file so that adjusting them touches nothing else. Everything goes
// through `request`, which tests replace with a fake `fetch`.
//
// The credentials are only sent to the login endpoint and are never logged.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'romande-energie' });

export const API_BASE_URL = 'https://myaccount.romande-energie.ch/api';
const TIMEOUT_MS = 15_000;

export class RomandeEnergieError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RomandeEnergieError';
    // 'auth' | 'http' | 'format'
    this.code = code;
  }
}

async function request(fetchImpl, path, options = {}) {
  const response = await fetchImpl(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { Accept: 'application/json', ...options.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 401 || response.status === 403) {
    throw new RomandeEnergieError(
      'auth',
      `Romande Energie refused the credentials (${response.status})`,
    );
  }
  if (!response.ok) {
    throw new RomandeEnergieError('http', `Romande Energie HTTP ${response.status}`);
  }
  return response.json();
}

function number(value, name) {
  const parsed = Number(value);
  if (value === null || value === undefined || value === '' || !Number.isFinite(parsed)) {
    throw new RomandeEnergieError('format', `Unexpected Romande Energie answer: ${name}`);
  }
  return parsed;
}

/**
 * Log in, then read the tariffs and the consumption.
 * @param {{ username: string, password: string }} credentials
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<{ tariffHigh: number, tariffLow: number, totalKwh: number, dailyKwh: number }>}
 */
export async function fetchEnergyData({ username, password }, fetchImpl = fetch) {
  logger.debug('Logging in to the customer area');
  const login = await request(fetchImpl, '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!login?.token) {
    throw new RomandeEnergieError('auth', 'Romande Energie sent no session token');
  }
  const headers = { Authorization: `Bearer ${login.token}` };

  const [tariffs, consumption] = await Promise.all([
    request(fetchImpl, '/tariffs', { headers }),
    request(fetchImpl, '/consumption', { headers }),
  ]);

  // Prices in CHF per kWh, consumption in kWh.
  return {
    tariffHigh: number(tariffs?.high, 'tariffs.high'),
    tariffLow: number(tariffs?.low, 'tariffs.low'),
    totalKwh: number(consumption?.total_kwh, 'consumption.total_kwh'),
    dailyKwh: number(consumption?.daily_kwh, 'consumption.daily_kwh'),
  };
}
