import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const daily = readFileSync(new URL('../client/src/components/DailyPrayersContent.tsx', import.meta.url), 'utf8');
const rosary = readFileSync(new URL('../client/src/components/PrayerContent.tsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../client/src/index.css', import.meta.url), 'utf8');

test('daily prayer cards reuse the Rosary sacred card and heading treatment', () => {
  for (const value of [
    'sacred-content-card rounded-2xl sacred-border animate-fade-in-up',
    '<CardContent className="p-8">',
    'font-cinzel text-2xl font-medium text-ancient-gold sacred-header-glow',
    'w-20 h-0.5 bg-gradient-to-r from-transparent via-[var(--ancient-gold)] to-transparent',
    '<Collapsible defaultOpen={true}>',
  ]) {
    assert.ok(daily.includes(value), `Daily prayers missing: ${value}`);
    assert.ok(rosary.includes(value), `Rosary reference missing: ${value}`);
  }
});

test('daily bilingual columns reuse the Rosary responsive grid and typography classes', () => {
  for (const value of [
    'className="prayer-grid"',
    'className="prayer-column"',
    'className={`prayer-latin ${textClassName}`}',
    'className={`prayer-portuguese ${textClassName}`}',
    'lang="la"',
    'lang="pt-BR"',
  ]) assert.ok(daily.includes(value), `Daily prayers missing: ${value}`);
  assert.match(styles, /\.prayer-grid\s*\{\s*display: grid;\s*grid-template-columns: 1fr 1fr;/);
  assert.match(styles, /\.prayer-latin\s*\{[^}]*font-family: var\(--font-cormorant\)/s);
  assert.match(styles, /\.prayer-portuguese\s*\{[^}]*font-family: var\(--font-crimson\)/s);
});

test('mobile language selector matches Rosary labels, selected state, and Latin-first default', () => {
  assert.match(daily, /useState<PrayerLanguage>\(\(\) => readPrayerLanguage\(storageId\)\)/);
  assert.match(daily, /role="group" aria-label="Idioma da oração"/);
  assert.match(daily, /shadow-sm/);
  assert.match(daily, /hover:bg-ancient-gold\/10/);
  assert.match(daily, /Latim/);
  assert.match(daily, /Português/);
});

test('Exame de consciência stays Portuguese-only and spans the prayer card', () => {
  const start = daily.indexOf('title="Exame de consciência"');
  assert.notEqual(start, -1);
  const end = daily.indexOf('</PrayerBlock>', start);
  const exam = daily.slice(start, end);
  assert.doesNotMatch(exam, /latin=/);
  assert.match(daily, /!latin \? "col-span-full"/);
  assert.doesNotMatch(daily, /Texto devocional em português; original latino não identificado/);
});
