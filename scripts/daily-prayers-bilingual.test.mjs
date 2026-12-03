import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dailyPrayerLatin, shortLessonsLatin } from '../client/src/lib/dailyPrayerLatin.ts';

const component = readFileSync(new URL('../client/src/components/DailyPrayersContent.tsx', import.meta.url), 'utf8');

test('traditional Latin prayer blocks are present and all UI references resolve', () => {
  assert.equal(Object.keys(dailyPrayerLatin).length, 22);
  for (const [, key] of component.matchAll(/\bla\.(\w+)/g)) {
    assert.ok(dailyPrayerLatin[key]?.trim(), key);
  }
  assert.equal((component.match(/latin=\{/g) || []).length, 19);
});

test('seasonal lessons cover all existing prayer variants', () => {
  assert.deepEqual(Object.keys(shortLessonsLatin).sort(), ['advent','easter','lent','ordinary','passion','septuagesima']);
  assert.equal(shortLessonsLatin.ordinary, shortLessonsLatin.septuagesima);
  assert.match(component, /shortLessonsLatin\[season\]/);
});

test('historical source directives do not leak into displayed text', () => {
  for (const [key, value] of Object.entries({...dailyPrayerLatin, ...shortLessonsLatin})) {
    assert.ok(value.trim(), key);
    assert.doesNotMatch(value, /<[^>]+>|\{::\}|\/:|\$[A-Za-z]|@Psalterium|^[vr]\. /m, key);
  }
});

test('traditional prayers retain representative incipits and devotional exception', () => {
  assert.match(dailyPrayerLatin.initial, /Credo in Deum,/);
  assert.match(dailyPrayerLatin.primeHymn, /^Jam lucis orto sídere/);
  assert.match(dailyPrayerLatin.nightHymn, /^Te lucis ante términum/);
  assert.match(dailyPrayerLatin.confession, /mea culpa, mea culpa, mea máxima culpa/);
  assert.match(dailyPrayerLatin.salve, /Grátiam tuam/);
  assert.match(component, /title="Exame de consciência" textClassName=\{textClassName\}>/);
});

test('mobile language choice and automatic/manual season remain available', () => {
  assert.ok(component.includes('aria-pressed={language === "latin"}'));
  assert.ok(component.includes('aria-pressed={language === "portuguese"}'));
  assert.match(component, /useState<SeasonSelection>\("auto"\)/);
  assert.match(component, /seasonSelection === "auto" \? automaticSeason : seasonSelection/);
});

test('night prayers have the requested order and exactly one Ave Maria per Marian block', () => {
  const ids = ['night-confession', 'night-communion', 'night-invocation', 'night-canticle', 'night-chapter', 'night-guardian-angel', 'night-libera-me', 'night-marian-protection', 'night-marian-purity', 'night-marian-consecration', 'night-sign'];
  let previous = -1;
  for (const id of ids) {
    const next = component.indexOf(id, previous + 1);
    assert.ok(next > previous, id);
    previous = next;
  }
  for (const [id, key] of [['night-marian-protection', 'marianProtection'], ['night-marian-purity', 'marianPurity'], ['night-marian-consecration', 'marianConsecration']]) {
    const start = component.indexOf('prayerId="' + id + '"');
    const block = component.slice(start, component.indexOf('</PrayerBlock>', start));
    assert.equal((block.match(/Ave, Maria, cheia de graça/g) || []).length, 1);
    assert.equal((dailyPrayerLatin[key].match(/Ave María, grátia plena/g) || []).length, 1);
  }
  assert.match(dailyPrayerLatin.liberaMe, /Líbera me, Dómine, de morte ætérna/);
  assert.match(dailyPrayerLatin.closingSign, /^In nómine Patris/);
});

test('Marian antiphon is absent at night while morning Angelus and Regina Caeli remain', () => {
  assert.doesNotMatch(component, /night-antiphon|la\.salve|title=\{paschalTime \? "Regina Caeli" : "Salve Rainha"\}/);
  assert.match(component, /title=\{paschalTime \? "Regina Caeli" : "Angelus"\}/);
  assert.match(component, /latin=\{paschalTime \? la\.regina : la\.angelus\}/);
});

test('spiritual communion follows Indulgentiam and precedes Converte nos', () => {
  const confession = component.indexOf('prayerId="night-confession"');
  const communion = component.indexOf('prayerId="night-communion"');
  const invocation = component.indexOf('prayerId="night-invocation"');
  assert.ok(confession < component.indexOf('Indulgência, absolvição', confession));
  assert.ok(component.indexOf('Indulgência, absolvição', confession) < communion);
  assert.ok(communion < invocation);
  assert.ok(invocation < component.indexOf('Convertei-nos, ó Deus', invocation));
  assert.match(dailyPrayerLatin.confession, /Indulgéntiam[^]*R\. Amen\.$/);
  assert.doesNotMatch(dailyPrayerLatin.confession, /Convérte nos/);
  assert.match(dailyPrayerLatin.nightInvocation, /^V\. Convérte nos/);
});

test('Libera me omits only the final full refrain in both languages', () => {
  const start = component.indexOf('prayerId="night-libera-me"');
  const block = component.slice(start, component.indexOf('</PrayerBlock>', start));
  assert.equal((block.match(/Livrai-me, Senhor, da morte eterna/g) || []).length, 1);
  assert.equal((dailyPrayerLatin.liberaMe.match(/Líbera me, Dómine, de morte ætérna/g) || []).length, 1);
  assert.match(block, /Dai-lhes, Senhor, o repouso eterno, e brilhe para eles a luz perpétua\.<\/Response>\s*$/);
  assert.match(dailyPrayerLatin.liberaMe, /et lux perpétua lúceat eis\.$/);
});

test('petition for a good death concludes with the invocation to the Most Pure Virgin before Ave Maria', () => {
  const start = component.indexOf('prayerId="night-marian-protection"');
  const block = component.slice(start, component.indexOf('</PrayerBlock>', start));
  assert.match(block, /Virgem Puríssima, refúgio dos pecadores, socorrei-me na última hora e conduzi-me à vida eterna\.<\/p>[^]*Ave, Maria, cheia de graça/);
  assert.match(dailyPrayerLatin.marianProtection, /Virgo puríssima, refúgium peccatórum, succúrre mihi in última hora et perduc me ad vitam ætérnam\.\n\nAve María/);
});
