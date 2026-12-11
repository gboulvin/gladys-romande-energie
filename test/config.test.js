import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, hasCredentials, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the login and keeps the password as typed', () => {
  const config = normalizeConfig({ username: '  me@example.com ', password: ' p ' });
  assert.equal(config.username, 'me@example.com');
  assert.equal(config.password, ' p ');
  assert.equal(hasCredentials(config), true);
  assert.equal(hasCredentials(normalizeConfig({ username: 'a' })), false);
});

test('normalizeConfig coerces the refresh interval and falls back out of range', () => {
  assert.equal(normalizeConfig({ poll_frequency: '1800' }).poll_frequency, 1800);
  assert.equal(normalizeConfig({ poll_frequency: 10 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 3600);
});
