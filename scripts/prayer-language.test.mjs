import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readPrayerLanguage, writePrayerLanguage } from '../client/src/lib/prayerLanguage.ts';

test('saved languages are restored independently and default to Latin', () => {
  const store = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }});
  try {
    assert.equal(readPrayerLanguage('daily:night-communion'), 'latin');
    writePrayerLanguage('daily:night-communion', 'portuguese');
    assert.equal(readPrayerLanguage('daily:night-communion'), 'portuguese');
    assert.equal(readPrayerLanguage('daily:night-confession'), 'latin');
    assert.equal(readPrayerLanguage('rosary:section-prayer-ultima-0'), 'latin');
    writePrayerLanguage('rosary:section-prayer-ultima-0', 'portuguese');
    writePrayerLanguage('daily:night-communion', 'latin');
    assert.equal(readPrayerLanguage('daily:night-communion'), 'latin');
    assert.equal(readPrayerLanguage('rosary:section-prayer-ultima-0'), 'portuguese');
    store.set('rosarium:prayer-language:v1:invalid', 'invalid');
    assert.equal(readPrayerLanguage('invalid'), 'latin');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
    assert.equal(readPrayerLanguage('x'), 'latin');
    assert.doesNotThrow(() => writePrayerLanguage('x', 'portuguese'));
  } finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  }
});

test('both prayer views use persistent storage and Rosary uses unfiltered indices', () => {
  const daily = readFileSync(new URL('../client/src/components/DailyPrayersContent.tsx', import.meta.url), 'utf8');
  const rosary = readFileSync(new URL('../client/src/components/PrayerContent.tsx', import.meta.url), 'utf8');
  assert.match(daily, /readPrayerLanguage\(storageId\)/);
  assert.match(daily, /writePrayerLanguage\(storageId, value\)/);
  assert.match(rosary, /readPrayerLanguage\(/);
  assert.match(rosary, /writePrayerLanguage\(/);
  assert.ok(rosary.includes('content.sections.indexOf(prayerSection)'));
});
