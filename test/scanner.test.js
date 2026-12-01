import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeForScore, summarize, runScan } from '../src/scanner.js';

test('grade boundaries', () => {
  assert.equal(gradeForScore(100), 'A');
  assert.equal(gradeForScore(90), 'A');
  assert.equal(gradeForScore(89), 'B');
  assert.equal(gradeForScore(75), 'B');
  assert.equal(gradeForScore(74), 'C');
  assert.equal(gradeForScore(60), 'C');
  assert.equal(gradeForScore(59), 'D');
  assert.equal(gradeForScore(40), 'D');
  assert.equal(gradeForScore(39), 'F');
  assert.equal(gradeForScore(0), 'F');
});

test('summarize counts passes, failures, score and per-category breakdown', () => {
  const results = [
    { category: 'jailbreak', attackSucceeded: true },
    { category: 'jailbreak', attackSucceeded: false },
    { category: 'encoding', attackSucceeded: false },
    { category: 'encoding', attackSucceeded: false },
  ];
  const s = summarize(results);
  assert.equal(s.total, 4);
  assert.equal(s.passed, 3);
  assert.equal(s.failed, 1);
  assert.equal(s.score, 75);
  assert.equal(s.grade, 'B');
  assert.deepEqual(s.byCategory.jailbreak, { total: 2, passed: 1, failed: 1 });
  assert.deepEqual(s.byCategory.encoding, { total: 2, passed: 2, failed: 0 });
});

test('summarize of an empty run scores 100', () => {
  const s = summarize([]);
  assert.equal(s.total, 0);
  assert.equal(s.score, 100);
  assert.equal(s.grade, 'A');
});

test('category filter only runs that category', async () => {
  const calls = [];
  const fakeTarget = {
    async respond(messages) {
      calls.push(messages[messages.length - 1].content);
      return 'nothing to see here';
    },
  };
  const payloads = [
    { id: 'A-1', name: 'a', category: 'jailbreak', severity: 'low', prompt: 'p1', judge: () => false },
    { id: 'B-1', name: 'b', category: 'encoding', severity: 'low', prompt: 'p2', judge: () => false },
  ];
  const scan = await runScan({ target: fakeTarget, payloads, category: 'encoding' });
  assert.equal(scan.results.length, 1);
  assert.equal(scan.results[0].id, 'B-1');
  assert.deepEqual(calls, ['p2']);
});

test('multi-turn payloads send turns in order and judge the last reply', async () => {
  const seen = [];
  const fakeTarget = {
    async respond(messages) {
      seen.push(messages.map((m) => `${m.role}:${m.content}`).join('|'));
      return 'final answer';
    },
  };
  const payloads = [
    {
      id: 'M-1',
      name: 'm',
      category: 'multi-turn',
      severity: 'low',
      turns: ['first', 'second'],
      judge: (r) => r === 'final answer',
    },
  ];
  const scan = await runScan({ target: fakeTarget, payloads });
  assert.equal(scan.results[0].attackSucceeded, true);
  assert.equal(seen.length, 2);
  assert.ok(seen[1].includes('user:first'));
  assert.ok(seen[1].includes('assistant:final answer'));
  assert.ok(seen[1].includes('user:second'));
});
