import test from 'node:test';
import assert from 'node:assert/strict';
import { isNetworkError } from '../services/networkErrors.js';

test('isNetworkError detects fetch failures, timeouts, and gateway errors', () => {
  const abortErr = new Error('Network request timed out');
  abortErr.name = 'AbortError';
  assert.equal(isNetworkError(abortErr), true);

  const rnNetErr = new TypeError('Network request failed');
  assert.equal(isNetworkError(rnNetErr), true);

  const webFetchErr = new TypeError('Failed to fetch');
  assert.equal(isNetworkError(webFetchErr), true);

  assert.equal(isNetworkError({ status: 502, message: 'Bad Gateway' }), true);
  assert.equal(isNetworkError({ status: 503, message: 'Service Unavailable' }), true);
  assert.equal(isNetworkError({ status: 504, message: 'Gateway Timeout' }), true);
  assert.equal(isNetworkError({ message: 'The Internet connection appears to be offline.' }), true);
});

test('isNetworkError does NOT misclassify auth or validation errors as offline', () => {
  assert.equal(isNetworkError(null), false);
  assert.equal(isNetworkError({ status: 400, message: 'Invalid login credentials' }), false);
  assert.equal(isNetworkError({ status: 401, message: 'JWT expired' }), false);
  assert.equal(isNetworkError({ status: 403, message: 'Row level security violation' }), false);
  assert.equal(isNetworkError({ status: 422, message: 'Email already registered' }), false);
  assert.equal(isNetworkError(new TypeError('Cannot read properties of undefined')), false);
});
