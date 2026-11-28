import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { readWebpDimensions, isMysterySource, isMysteryBuildAsset } from './mystery-images.mjs';

function webp(tag, chunk) {
  const h = Buffer.alloc(20);
  h.write('RIFF'); h.writeUInt32LE(12+chunk.length+(chunk.length&1),4);
  h.write('WEBP',8); h.write(tag,12); h.writeUInt32LE(chunk.length,16);
  return Buffer.concat([h,chunk,Buffer.alloc(chunk.length&1)]);
}
test('WebP extended canvas dimensions',()=>{
  const b=Buffer.alloc(10); b.writeUIntLE(799,4,3); b.writeUIntLE(1199,7,3);
  assert.deepEqual(readWebpDimensions(webp('VP8X',b)),{width:800,height:1200});
});
test('WebP lossless dimensions',()=>{
  const b=Buffer.alloc(5); b[0]=0x2f; b.writeUInt32LE(639|(479<<14),1);
  assert.deepEqual(readWebpDimensions(webp('VP8L',b)),{width:640,height:480});
});
test('WebP lossy frame dimensions',()=>{
  const b=Buffer.alloc(10); b.set([0x9d,0x01,0x2a],3); b.writeUInt16LE(1024,6); b.writeUInt16LE(768,8);
  assert.deepEqual(readWebpDimensions(webp('VP8 ',b)),{width:1024,height:768});
});
test('invalid file rejected; unrelated public images excluded',()=>{
  assert.throws(()=>readWebpDimensions(Buffer.alloc(12)));
  assert.equal(isMysterySource('Bajulatio Crucis_1758067461552.webp'),true);
  assert.equal(isMysteryBuildAsset('Bajulatio Crucis_1758067461552-Abcd_123.webp'),true);
  assert.equal(isMysteryBuildAsset('praying-hands-rosary.png'),false);
});
test('all 15 originals have readable dimensions',async()=>{
  const names=(await readdir('attached_assets')).filter(isMysterySource);
  assert.equal(names.length,15);
  for(const name of names) {
    const {width,height}=readWebpDimensions(await readFile('attached_assets/'+name));
    assert.ok(width>0 && height>0,name);
    console.log(name,width+'×'+height);
  }
});
