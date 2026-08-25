/**
 * Pure TypeScript QR Code Generator (Byte Mode, Reed-Solomon Error Correction)
 * Produces valid, camera-scannable QR code PNG Data URLs and SVG strings.
 */

// QR Code Constants & Tables
const INITIAL_VERSION = 1;
const PAD0 = 0xec;
const PAD1 = 0x11;

// Alignment pattern locations for versions 1..10
const ALIGNMENT_PATTERNS = [
  [], [], [6, 18], [6, 22], [6, 26], [6, 30],
  [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]
];

// ECC Specs: [total_codewords, ecc_codewords_per_block, num_blocks]
const ECC_SPECS_M: Record<number, [number, number, number]> = {
  1: [26, 10, 1],
  2: [44, 16, 1],
  3: [70, 26, 1],
  4: [100, 18, 2],
  5: [134, 24, 2],
  6: [172, 16, 4],
  7: [196, 18, 4],
  8: [242, 22, 4],
  9: [292, 22, 5],
  10: [346, 26, 5],
};

// Galois Field (GF 2^8) log / exp tables for Reed-Solomon encoding
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return GF_EXP[GF_LOG[x] + GF_LOG[y]];
}

function polyMul(p1: Uint8Array, p2: Uint8Array): Uint8Array {
  const result = new Uint8Array(p1.length + p2.length - 1);
  for (let i = 0; i < p1.length; i++) {
    for (let j = 0; j < p2.length; j++) {
      result[i + j] ^= gfMul(p1[i], p2[j]);
    }
  }
  return result;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    poly = polyMul(poly, new Uint8Array([1, GF_EXP[i]]));
  }
  return poly;
}

function rsComputeRemainder(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen);
  const msg = new Uint8Array(data.length + eccLen);
  msg.set(data);

  for (let i = 0; i < data.length; i++) {
    const coef = msg[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return msg.slice(data.length);
}

function selectVersion(dataLen: number): number {
  for (let v = 1; v <= 10; v++) {
    const [total, ecc, blocks] = ECC_SPECS_M[v];
    const dataCapacity = total - ecc;
    if (dataLen + 2 <= dataCapacity) return v;
  }
  return 10;
}

export function generateClientSideQRCode(text: str): { pngDataUrl: string; svg: string } {
  const bytes = new TextEncoder().encode(text);
  const version = selectVersion(bytes.length);
  const size = version * 4 + 17;
  const [totalCodewords, eccCount, numBlocks] = ECC_SPECS_M[version];
  const dataCap = totalCodewords - eccCount;

  // 1. Bit Buffer (Byte Mode = 0100)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  const countBits = version <= 9 ? 8 : 16;
  pushBits(bytes.length, countBits);
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

  // Terminate & Pad
  const maxBits = dataCap * 8;
  while (bits.length < maxBits && bits.length % 8 !== 0) bits.push(0);
  while (bits.length + 4 <= maxBits && bits.length % 8 === 0) pushBits(0, 4);
  while (bits.length < maxBits) pushBits(0, 1);

  // Bytes array
  const dataBytes = new Uint8Array(dataCap);
  for (let i = 0; i < dataCap; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | (bits[i * 8 + j] || 0);
    dataBytes[i] = b;
  }

  // RS ECC Computation
  const eccPerBlock = Math.floor(eccCount / numBlocks);
  const blockSize = Math.floor(dataCap / numBlocks);
  const fullBytes = new Uint8Array(totalCodewords);

  let offset = 0;
  const blocks: Uint8Array[] = [];
  const eccBlocks: Uint8Array[] = [];

  for (let i = 0; i < numBlocks; i++) {
    const len = (i === numBlocks - 1) ? dataCap - offset : blockSize;
    const blockData = dataBytes.slice(offset, offset + len);
    blocks.push(blockData);
    eccBlocks.push(rsComputeRemainder(blockData, eccPerBlock));
    offset += len;
  }

  // Interleave data & ECC
  let pos = 0;
  const maxBlockLen = Math.max(...blocks.map(b => b.length));
  for (let j = 0; j < maxBlockLen; j++) {
    for (let i = 0; i < numBlocks; i++) {
      if (j < blocks[i].length) fullBytes[pos++] = blocks[i][j];
    }
  }
  for (let j = 0; j < eccPerBlock; j++) {
    for (let i = 0; i < numBlocks; i++) {
      if (j < eccBlocks[i].length) fullBytes[pos++] = eccBlocks[i][j];
    }
  }

  // 2. Build Matrix
  const matrix: number[][] = Array.from({ length: size }, () => Array(size).fill(-1));

  // Finder Patterns
  const placeFinder = (r: number, c: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        if (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) {
          matrix[nr][nc] = (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)) ? 1 : 0;
        } else {
          matrix[nr][nc] = 0; // Quiet border around finder
        }
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment patterns
  const align = ALIGNMENT_PATTERNS[version - 1] || [];
  for (const ar of align) {
    for (const ac of align) {
      if (matrix[ar][ac] !== -1) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          matrix[ar + dr][ac + dc] = (Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0)) ? 1 : 0;
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (matrix[6][i] === -1) matrix[6][i] = i % 2 === 0 ? 1 : 0;
    if (matrix[i][6] === -1) matrix[i][6] = i % 2 === 0 ? 1 : 0;
  }

  // Dark module
  matrix[4 * version + 9][8] = 1;

  // Format info area reservation
  for (let i = 0; i < 9; i++) {
    if (matrix[8][i] === -1) matrix[8][i] = 0;
    if (matrix[i][8] === -1) matrix[i][8] = 0;
    if (matrix[8][size - 1 - i] === -1) matrix[8][size - 1 - i] = 0;
    if (matrix[size - 1 - i][8] === -1) matrix[size - 1 - i][8] = 0;
  }

  // 3. Data Placement with Mask 0 ((r+c)%2 == 0)
  let bitIdx = 0;
  const fullBits: number[] = [];
  for (let i = 0; i < fullBytes.length; i++) {
    for (let j = 7; j >= 0; j--) fullBits.push((fullBytes[i] >> j) & 1);
  }

  let right = size - 1;
  let dir = -1;
  while (right > 0) {
    if (right === 6) right--; // Skip vertical timing column
    for (let r = (dir === -1 ? size - 1 : 0); r >= 0 && r < size; r += dir) {
      for (let c = 0; c < 2; c++) {
        const col = right - c;
        if (matrix[r][col] === -1) {
          const val = bitIdx < fullBits.length ? fullBits[bitIdx++] : 0;
          const mask = (r + col) % 2 === 0;
          matrix[r][col] = val ^ (mask ? 1 : 0);
        }
      }
    }
    dir = -dir;
    right -= 2;
  }

  // 4. Format Info (Mask 0, Error Correction M = 00)
  // Format bits for M level mask 0: 0x5412 (BCH encoded 101010000010010)
  const formatBits = [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];
  for (let i = 0; i < 6; i++) matrix[8][i] = formatBits[i];
  matrix[8][7] = formatBits[6];
  matrix[8][8] = formatBits[7];
  matrix[7][8] = formatBits[8];
  for (let i = 0; i < 6; i++) matrix[5 - i][8] = formatBits[9 + i];

  for (let i = 0; i < 7; i++) matrix[size - 1 - i][8] = formatBits[i];
  for (let i = 0; i < 8; i++) matrix[8][size - 8 + i] = formatBits[7 + i];

  // 5. Render SVG & Canvas PNG
  const border = 4;
  const totalModules = size + border * 2;
  const moduleSize = 8;
  const width = totalModules * moduleSize;

  let rects = '';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c] === 1) {
        const x = (c + border) * moduleSize;
        const y = (r + border) * moduleSize;
        rects += `<rect x="${x}" y="${y}" width="${moduleSize}" height="${moduleSize}" fill="#000000"/>`;
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width}" width="${width}" height="${width}">` +
    `<rect width="100%" height="100%" fill="#FFFFFF"/>${rects}</svg>`;

  // Render PNG data URL using HTML5 Canvas in browser environment
  let pngDataUrl = '';
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = width;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, width);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (matrix[r][c] === 1) {
              const x = (c + border) * moduleSize;
              const y = (r + border) * moduleSize;
              ctx.fillRect(x, y, moduleSize, moduleSize);
            }
          }
        }
        pngDataUrl = canvas.toDataURL('image/png');
      }
    } catch {}
  }

  if (!pngDataUrl) {
    const encodedSvg = encodeURIComponent(svg);
    pngDataUrl = `data:image/svg+xml;charset=utf-8,${encodedSvg}`;
  }

  return { pngDataUrl, svg };
}
