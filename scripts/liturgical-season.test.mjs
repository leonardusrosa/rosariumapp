import test from 'node:test';
import assert from 'node:assert/strict';
import { getLiturgicalSeason } from '../client/src/lib/liturgicalSeason.ts';

const localDate = (iso) => new Date(...iso.split('-').map((v,i)=>Number(v)-(i===1?1:0)));
const cases = [
  ['2026-01-31','ordinary'], ['2026-02-01','septuagesima'],
  ['2026-02-17','septuagesima'], ['2026-02-18','lent'],
  ['2026-03-21','lent'], ['2026-03-22','passion'],
  ['2026-04-04','passion'], ['2026-04-05','easter'],
  ['2026-05-30','easter'], ['2026-05-31','ordinary'],
  ['2026-11-28','ordinary'], ['2026-11-29','advent'],
  ['2026-12-01','advent'], ['2026-12-24','advent'], ['2026-12-25','ordinary'],
  ['2027-01-23','ordinary'], ['2027-01-24','septuagesima'],
  ['2027-02-10','lent'], ['2027-03-14','passion'], ['2027-03-28','easter'],
  ['2027-05-22','easter'], ['2027-05-23','ordinary'], ['2027-11-28','advent'],
  ['2028-02-29','septuagesima'], ['2028-03-01','lent'], ['2028-04-16','easter'], ['2028-12-03','advent'],
];
for (const [date, expected] of cases) {
  test(`${date}: ${expected}`, () => assert.equal(getLiturgicalSeason(localDate(date)), expected));
}
