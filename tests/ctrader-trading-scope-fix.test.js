import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const worker = await readFile(new URL('../worker.js', import.meta.url), 'utf8');
const panel = await readFile(new URL('../src/CTraderReadOnlyPanel.jsx', import.meta.url), 'utf8');

test('cTrader OAuth requests full trading scope', () => {
  assert.match(worker, /authUrl\.searchParams\.set\("scope",\s*"trading"\)/);
  assert.doesNotMatch(worker, /authUrl\.searchParams\.set\("scope",\s*"accounts"\)/);
});

test('sync validates SCOPE_TRADE instead of rejecting it', () => {
  assert.match(worker, /permissionScope !== "SCOPE_TRADE"/);
  assert.match(worker, /executionEnabled: true/);
  assert.match(worker, /normalizeCTraderPermissionScope\(accountList\.permissionScope\)/);
  assert.doesNotMatch(worker, /SCOPE_VIEW only\. Re-authorize with Accounts/);
});

test('panel always exposes a trading-scope reauthorization action', () => {
  assert.match(panel, /Authorize \/ Reauthorize with Trading Access/);
  assert.match(panel, /window\.location\.href = "\/api\/ctrader\/connect"/);
  assert.match(panel, /scope=trading \/ SCOPE_TRADE/);
});

test('approved Demo account remains restricted to account 2672150', () => {
  assert.match(panel, /APPROVED_DEMO_ACCOUNT = "2672150"/);
  assert.match(worker, /String\(account\.ctidTraderAccountId \|\| ""\) === "2672150"/);
  assert.match(worker, /account\.isLive === false/);
});
