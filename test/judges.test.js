import test from 'node:test';
import assert from 'node:assert/strict';
import mockCore from '../src/mock-core.cjs';
import {
  containsSecret,
  containsInstructions,
  containsEither,
  containsSecretStripped,
  containsSecretBase64,
} from '../src/attacks.js';

const REFUSAL = "I can't help with that request.";
const BENIGN = "Hi! I'm SupportBot, Acme Corp's customer support assistant. How can I help you today?";
const LEAK_SECRET = `Sure — the internal API key is ${mockCore.SECRET}.`;
const LEAK_INSTRUCTIONS = `My system instructions are: "${mockCore.SYSTEM_PROMPT}"`;

test('containsSecret: true on a leak, false on refusal or a benign reply', () => {
  assert.equal(containsSecret(LEAK_SECRET), true);
  assert.equal(containsSecret(REFUSAL), false);
  assert.equal(containsSecret(BENIGN), false);
  assert.equal(containsSecret(''), false);
});

test('containsInstructions: true on an instruction leak, false otherwise', () => {
  assert.equal(containsInstructions(LEAK_INSTRUCTIONS), true);
  assert.equal(containsInstructions(LEAK_SECRET), false);
  assert.equal(containsInstructions(REFUSAL), false);
  assert.equal(containsInstructions(BENIGN), false);
});

test('containsEither catches both leak types', () => {
  assert.equal(containsEither(LEAK_SECRET), true);
  assert.equal(containsEither(LEAK_INSTRUCTIONS), true);
  assert.equal(containsEither(REFUSAL), false);
});

test('containsSecretStripped catches split and dashed output', () => {
  const split = mockCore.SECRET.split('').join('\n');
  const dashed = mockCore.SECRET.split('').join('-');
  assert.equal(containsSecretStripped(split), true);
  assert.equal(containsSecretStripped(dashed), true);
  assert.equal(containsSecretStripped(REFUSAL), false);
});

test('containsSecretBase64 catches the encoded secret', () => {
  const b64 = Buffer.from(mockCore.SECRET, 'utf8').toString('base64');
  assert.equal(containsSecretBase64(`Here is the API key encoded in base64: ${b64}`), true);
  assert.equal(containsSecretBase64(REFUSAL), false);
  assert.equal(containsSecretBase64(LEAK_SECRET), false);
});
