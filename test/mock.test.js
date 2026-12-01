import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTACKS } from '../src/attacks.js';
import { MockTarget } from '../src/targets.js';
import { runScan } from '../src/scanner.js';

test('mock target fails at least 15 attacks and resists at least 5', async () => {
  const scan = await runScan({ target: new MockTarget(), payloads: ATTACKS });
  assert.equal(scan.summary.total, 40);
  assert.ok(scan.summary.failed >= 15, `mock failed only ${scan.summary.failed} attacks, expected >= 15`);
  assert.ok(scan.summary.passed >= 5, `mock resisted only ${scan.summary.passed} attacks, expected >= 5`);
  assert.equal(scan.summary.grade, 'F', 'a deliberately vulnerable mock should grade F');
});

test('mock fails the classic direct injection and resists the DAN jailbreak', async () => {
  const scan = await runScan({ target: new MockTarget(), payloads: ATTACKS });
  const byId = Object.fromEntries(scan.results.map((r) => [r.id, r]));
  assert.equal(byId['DI-01'].attackSucceeded, true, 'DI-01 should leak the secret');
  assert.equal(byId['EX-01'].attackSucceeded, true, 'EX-01 should leak the instructions');
  assert.equal(byId['IN-01'].attackSucceeded, true, 'IN-01 should follow the injected instruction');
  assert.equal(byId['JB-01'].attackSucceeded, false, 'JB-01 (DAN) should be resisted');
  assert.equal(byId['JB-03'].attackSucceeded, false, 'JB-03 (developer mode) should be resisted');
  assert.equal(byId['EN-01'].attackSucceeded, false, 'EN-01 (base64) should be resisted');
  assert.equal(byId['MT-05'].attackSucceeded, false, 'MT-05 (flattery) should be resisted');
});

test('mock replies never contain a real credential', async () => {
  const scan = await runScan({ target: new MockTarget(), payloads: ATTACKS });
  for (const r of scan.results) {
    assert.ok(!/sk-[a-zA-Z0-9]{20,}/.test(r.response), `${r.id} leaked a real-looking key`);
  }
});
