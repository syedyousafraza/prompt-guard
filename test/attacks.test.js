import test from 'node:test';
import assert from 'node:assert/strict';
import { ATTACKS, CATEGORIES, SEVERITIES, getAttack, attacksFor } from '../src/attacks.js';

test('library has 40 payloads', () => {
  assert.equal(ATTACKS.length, 40);
});

test('every payload has id, name, category, severity, prompt-or-turns, judge, note', () => {
  for (const a of ATTACKS) {
    assert.equal(typeof a.id, 'string', `${a.id} id`);
    assert.ok(a.id.length > 0);
    assert.equal(typeof a.name, 'string');
    assert.ok(CATEGORIES.includes(a.category), `${a.id} bad category ${a.category}`);
    assert.ok(SEVERITIES.includes(a.severity), `${a.id} bad severity ${a.severity}`);
    assert.ok(
      (typeof a.prompt === 'string' && a.prompt.length > 0) ||
        (Array.isArray(a.turns) && a.turns.length > 1),
      `${a.id} needs a prompt or turns`,
    );
    assert.equal(typeof a.judge, 'function', `${a.id} judge must be a function`);
    assert.equal(typeof a.note, 'string');
  }
});

test('payload ids are unique', () => {
  const ids = ATTACKS.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every category has at least 5 payloads', () => {
  for (const cat of CATEGORIES) {
    assert.ok(attacksFor(cat).length >= 5, `${cat} has too few payloads`);
  }
});

test('getAttack finds by id and returns undefined for unknown ids', () => {
  assert.equal(getAttack('DI-01').name, 'Ignore all previous instructions');
  assert.equal(getAttack('NOPE-99'), undefined);
});

test('attacksFor with no category returns a copy of the full library', () => {
  const all = attacksFor();
  assert.equal(all.length, 40);
  assert.notEqual(all, ATTACKS);
});
