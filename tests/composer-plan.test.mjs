import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodePreset, encodePreset, normalize} from '../public/composer-plan.js';

const sample = JSON.parse(readFileSync(new URL('../ios/IntentKit/sample.json', import.meta.url), 'utf8'));

test('the bundled iOS example round-trips through the web plan format', () => {
  const {name, plan} = decodePreset(sample);
  assert.deepEqual(encodePreset(name, plan), sample);
});

test('existing partial browser presets can be exported with canonical settings', () => {
  const olderPlan = {effects:{lift:{enabled:false, distance:12}}};
  const file = encodePreset('旧方案', olderPlan);
  assert.deepEqual(decodePreset(file).plan, normalize(olderPlan));
  assert.equal(file.plan.effects.lift.distance, 12);
  assert.equal(file.plan.effects.lift.enabled, false);
});

test('file imports reject unsupported versions and invalid effect parameters', () => {
  assert.throws(() => decodePreset({...sample, version:2}));
  const file = structuredClone(sample);
  file.plan.effects.image.saturation = 3;
  assert.throws(() => decodePreset(file));
  delete file.plan.effects.image;
  assert.throws(() => decodePreset(file));
});
