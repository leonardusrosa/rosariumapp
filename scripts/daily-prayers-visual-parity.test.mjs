import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const daily = readFileSync(new URL('../client/src/components/DailyPrayersContent.tsx', import.meta.url), 'utf8');
const rosary = readFileSync(new URL('../client/src/components/PrayerContent.tsx', import.meta.url), 'utf8');

test('daily prayer cards reuse the Rosary sacred card and heading treatment', () => {
  for (const pattern of [
    /sacred-content-card rounded-2xl sacred-border animate-fade-in-up/,
    /<CardContent className="p-8">/,
    /font-cinzel text-2xl font-medium text-ancient-gold sacred-header-glow/,
    /w-20 h-0\.5 bg-gradient-to-r/,
    /<Collapsible defaultOpen=\{true\}>/,
  ]) {
    assert.match(daily, pattern);
    assert.match(rosary, pattern);
  }
});

test('daily bilingual columns reuse the Rosary typography and responsive grid', () => {
  for (const pattern of [
    /className="prayer-grid"/,
    /className="prayer-column"/,
    /className=\{\`prayer-latin \\?\$\{textClassName\}\`\}/,
    /className=\{\`prayer-portuguese \\?\$\{textClassName\}\`\}/,
    /lang="la"/,
    /lang="pt-BR"/,
  ]) assert.match(daily, pattern);
  assert.match(daily, /font-family: var\(--font-cormorant\)/);
});

test('mobile language selector matches Rosary labels, selected state, and Latin-first default', () => {
  assert.match(daily, /useState<"latin" \| "portuguese">\("latin"\)/);
  assert.match(daily, /role="group" aria-label="Idioma da oração"/);
  assert.match(daily, /shadow-sm/);
  assert.match(daily, /hover:bg-ancient-gold\/10/);
  assert.match(daily, /Latim/);
  assert.match(daily, /Português/);
});

test('Exame de consciência stays Portuguese-only and spans the prayer card', () => {
  const start = daily.indexOf('<PrayerBlock title="Exame de consciência"');
  assert.notEqual(start, -1);
  const end = daily.indexOf('</PrayerBlock>', start);
  const exam = daily.slice(start, end);
  assert.doesNotMatch(exam, /latin=/);
  assert.match(daily, /!latin \? "col-span-full"/);
  assert.doesNotMatch(daily, /Texto devocional em português; original latino não identificado/);
});
