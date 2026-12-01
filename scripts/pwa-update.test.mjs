import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('../client/src/components/DailyPrayersContent.tsx', import.meta.url), 'utf8');
const main = readFileSync(new URL('../client/src/main.tsx', import.meta.url), 'utf8');
const worker = readFileSync(new URL('../scripts/sw-template.js', import.meta.url), 'utf8');

test('Exame de consciência remains Portuguese without a Latin placeholder', () => {
  const start = component.indexOf('<PrayerBlock title="Exame de consciência"');
  assert.notEqual(start, -1);
  const end = component.indexOf('</PrayerBlock>', start);
  const exam = component.slice(start, end);
  assert.doesNotMatch(exam, /latin=/);
  assert.doesNotMatch(component, /Texto devocional em português; original latino não identificado/);
});

test('PWA exposes a user-controlled update when a new worker is waiting', () => {
  assert.match(main, /registration\.waiting/);
  assert.match(main, /Uma nova versão do Rosarium está disponível/);
  assert.match(main, /postMessage\(\{ type: 'SKIP_WAITING' \}\)/);
  assert.match(main, /controllerchange/);
  assert.match(worker, /event\.data\?\.type === 'SKIP_WAITING'/);
  assert.match(worker, /event\.waitUntil\(self\.skipWaiting\(\)\)/);
});
