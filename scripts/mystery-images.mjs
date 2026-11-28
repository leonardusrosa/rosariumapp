// Read the exact dimensions of the existing WebP files, without re-encoding.
const sourcePattern = /_175806(?:2913765|746155[1-4])\.webp$/i;
const outputPattern = /_175806(?:2913765|746155[1-4])-[\w-]+\.webp$/i;
export const isMysterySource = name => sourcePattern.test(name);
export const isMysteryBuildAsset = name => outputPattern.test(name);

export function readWebpDimensions(bytes) {
  if (bytes.length < 20 || bytes.toString('ascii',0,4) !== 'RIFF' || bytes.toString('ascii',8,12) !== 'WEBP') {
    throw new Error('Invalid WebP header');
  }
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const tag = bytes.toString('ascii',offset,offset+4);
    const length = bytes.readUInt32LE(offset+4);
    const start = offset+8;
    if (start+length > bytes.length) throw new Error('Truncated WebP chunk');
    let width, height;
    if (tag === 'VP8X' && length >= 10) {
      width = 1+bytes.readUIntLE(start+4,3);
      height = 1+bytes.readUIntLE(start+7,3);
    } else if (tag === 'VP8L' && length >= 5 && bytes[start] === 0x2f) {
      const packed = bytes.readUInt32LE(start+1);
      width = 1+(packed & 0x3fff);
      height = 1+((packed >>> 14) & 0x3fff);
    } else if (tag === 'VP8 ' && length >= 10 && bytes[start+3] === 0x9d && bytes[start+4] === 0x01 && bytes[start+5] === 0x2a) {
      width = bytes.readUInt16LE(start+6) & 0x3fff;
      height = bytes.readUInt16LE(start+8) & 0x3fff;
    }
    if (width && height) return {width,height};
    offset = start+length+(length&1);
  }
  throw new Error('WebP canvas dimensions not found');
}
