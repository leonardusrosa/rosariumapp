import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLiturgyHtml, parseFeedLiturgy, fetchDailyLiturgy, isValidLiturgyDate } from '../api/liturgyHandler.js';
const date = '2026-11-27';
const url = 'https://irmandadedocarmo.org/2026/11/27/liturgia-diaria-27-11-2026/';
const table = '<h3>Introito</h3><table><tr><td>Latin A</td><td>Português A</td></tr><tr><td>Latin B</td><td>Português B</td></tr></table>';
test('nested WordPress containers do not truncate proper; preserve rows', () => {
  const parsed = parseLiturgyHtml('<div class="entry-content"><div>image</div><h1>Féria</h1>'+table+'</div><h3>Outside</h3><table><td>wrong</td></table>', date, url);
  assert.equal(parsed.sections.length, 1);
  assert.equal(parsed.sections[0].latin, 'Latin A\n\nLatin B');
  assert.equal(parsed.sections[0].portuguese, 'Português A\n\nPortuguês B');
});
test('RSS matches exact item rather than spanning neighboring entries', () => {
  const item = (d, body) => '<item><title>Liturgia Diária – '+d+'</title><content:encoded><![CDATA['+body+']]></content:encoded></item>';
  const feed = '<rss>'+item('28/11/2026',table.replace('Latin A','wrong'))+item('27/11/2026',table)+'</rss>';
  assert.equal(parseFeedLiturgy(feed,date,url).sections[0].latin, 'Latin A\n\nLatin B');
  assert.equal(parseFeedLiturgy(feed,'2026-11-29',url),null);
});
test('invalid calendar dates rejected', () => {
  assert.equal(isValidLiturgyDate(date),true);
  assert.equal(isValidLiturgyDate('2026-02-30'),false);
});
test('failed retrieval is not cached and REST fallback can recover', async (t) => {
  let healthy = false;
  t.mock.method(globalThis,'fetch',async (u) => {
    if (healthy && u.includes('wp-json')) return new Response(JSON.stringify([{slug:'liturgia-diaria-27-11-2026',link:url,content:{rendered:table}}]),{status:200});
    return new Response('',{status:503});
  });
  assert.equal(await fetchDailyLiturgy(date),null);
  healthy = true;
  const recovered = await fetchDailyLiturgy(date);
  assert.equal(recovered.sections[0].latin,'Latin A\n\nLatin B');
});
