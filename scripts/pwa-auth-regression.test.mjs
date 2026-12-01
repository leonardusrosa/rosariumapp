import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {owns} from '../api/requestAuth.js';
test('owner authorization rejects mismatched and missing identities',()=>{
  assert.equal(owns({id:'a'},'a'),true);
  assert.equal(owns({id:'a'},'b'),false);
  assert.equal(owns(null,'a'),false);
});
test('worker source has no automatic update or private API caching',async()=>{
  const source=await readFile('scripts/sw-template.js','utf8');
  assert.ok(source.includes("req.headers.has('Authorization')"));
  assert.ok(source.includes("url.pathname === '/api/liturgy'"));
  const manualActivation = /self\.addEventListener\('message', event => \{\s*if \(event\.data\?\.type === 'SKIP_WAITING'\) event\.waitUntil\(self\.skipWaiting\(\)\);\s*\}\);/s;
  assert.match(source, manualActivation);
  assert.ok(!source.replace(manualActivation, '').includes('self.skipWaiting('));
});
