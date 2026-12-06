export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QrMatrix {
  version: number;
  size: number;
  ecLevel: QrErrorCorrectionLevel;
  mask: number;
  modules: boolean[][];
}

interface EcBlockSpec {
  ecPerBlock: number;
  g1Blocks: number;
  g1DataCw: number;
  g2Blocks: number;
  g2DataCw: number;
}

type VersionEcTable = Record<QrErrorCorrectionLevel, EcBlockSpec>;

const MIN_VERSION = 1;
const MAX_VERSION = 14;

/**
 * ISO/IEC 18004 Table 9 — Error correction block structures for Versions 1–14.
 */
const EC_TABLE: Record<number, VersionEcTable> = {
  1: {
    L: { ecPerBlock: 7, g1Blocks: 1, g1DataCw: 19, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 10, g1Blocks: 1, g1DataCw: 16, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 13, g1Blocks: 1, g1DataCw: 13, g2Blocks: 0, g2DataCw: 0 },
    H: { ecPerBlock: 17, g1Blocks: 1, g1DataCw: 9, g2Blocks: 0, g2DataCw: 0 },
  },
  2: {
    L: { ecPerBlock: 10, g1Blocks: 1, g1DataCw: 34, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 16, g1Blocks: 1, g1DataCw: 28, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 22, g1Blocks: 1, g1DataCw: 22, g2Blocks: 0, g2DataCw: 0 },
    H: { ecPerBlock: 28, g1Blocks: 1, g1DataCw: 16, g2Blocks: 0, g2DataCw: 0 },
  },
  3: {
    L: { ecPerBlock: 15, g1Blocks: 1, g1DataCw: 55, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 26, g1Blocks: 1, g1DataCw: 44, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 17, g2Blocks: 0, g2DataCw: 0 },
    H: { ecPerBlock: 22, g1Blocks: 2, g1DataCw: 13, g2Blocks: 0, g2DataCw: 0 },
  },
  4: {
    L: { ecPerBlock: 20, g1Blocks: 1, g1DataCw: 80, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 32, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 26, g1Blocks: 2, g1DataCw: 24, g2Blocks: 0, g2DataCw: 0 },
    H: { ecPerBlock: 16, g1Blocks: 4, g1DataCw: 9, g2Blocks: 0, g2DataCw: 0 },
  },
  5: {
    L: { ecPerBlock: 26, g1Blocks: 1, g1DataCw: 108, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 24, g1Blocks: 2, g1DataCw: 43, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 15, g2Blocks: 2, g2DataCw: 16 },
    H: { ecPerBlock: 22, g1Blocks: 2, g1DataCw: 11, g2Blocks: 2, g2DataCw: 12 },
  },
  6: {
    L: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 68, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 16, g1Blocks: 4, g1DataCw: 27, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 24, g1Blocks: 4, g1DataCw: 19, g2Blocks: 0, g2DataCw: 0 },
    H: { ecPerBlock: 28, g1Blocks: 4, g1DataCw: 15, g2Blocks: 0, g2DataCw: 0 },
  },
  7: {
    L: { ecPerBlock: 20, g1Blocks: 2, g1DataCw: 78, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 18, g1Blocks: 4, g1DataCw: 31, g2Blocks: 0, g2DataCw: 0 },
    Q: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 14, g2Blocks: 4, g2DataCw: 15 },
    H: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 13, g2Blocks: 1, g2DataCw: 14 },
  },
  8: {
    L: { ecPerBlock: 24, g1Blocks: 2, g1DataCw: 97, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 22, g1Blocks: 2, g1DataCw: 38, g2Blocks: 2, g2DataCw: 39 },
    Q: { ecPerBlock: 22, g1Blocks: 4, g1DataCw: 18, g2Blocks: 2, g2DataCw: 19 },
    H: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 14, g2Blocks: 2, g2DataCw: 15 },
  },
  9: {
    L: { ecPerBlock: 30, g1Blocks: 2, g1DataCw: 116, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 22, g1Blocks: 3, g1DataCw: 36, g2Blocks: 2, g2DataCw: 37 },
    Q: { ecPerBlock: 20, g1Blocks: 4, g1DataCw: 16, g2Blocks: 4, g2DataCw: 17 },
    H: { ecPerBlock: 24, g1Blocks: 4, g1DataCw: 12, g2Blocks: 4, g2DataCw: 13 },
  },
  10: {
    L: { ecPerBlock: 18, g1Blocks: 2, g1DataCw: 68, g2Blocks: 2, g2DataCw: 69 },
    M: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 43, g2Blocks: 1, g2DataCw: 44 },
    Q: { ecPerBlock: 24, g1Blocks: 6, g1DataCw: 19, g2Blocks: 2, g2DataCw: 20 },
    H: { ecPerBlock: 28, g1Blocks: 6, g1DataCw: 15, g2Blocks: 2, g2DataCw: 16 },
  },
  11: {
    L: { ecPerBlock: 20, g1Blocks: 4, g1DataCw: 81, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 30, g1Blocks: 1, g1DataCw: 50, g2Blocks: 4, g2DataCw: 51 },
    Q: { ecPerBlock: 28, g1Blocks: 4, g1DataCw: 22, g2Blocks: 4, g2DataCw: 23 },
    H: { ecPerBlock: 24, g1Blocks: 3, g1DataCw: 12, g2Blocks: 8, g2DataCw: 13 },
  },
  12: {
    L: { ecPerBlock: 24, g1Blocks: 2, g1DataCw: 92, g2Blocks: 2, g2DataCw: 93 },
    M: { ecPerBlock: 22, g1Blocks: 6, g1DataCw: 36, g2Blocks: 2, g2DataCw: 37 },
    Q: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 20, g2Blocks: 6, g2DataCw: 21 },
    H: { ecPerBlock: 28, g1Blocks: 7, g1DataCw: 14, g2Blocks: 4, g2DataCw: 15 },
  },
  13: {
    L: { ecPerBlock: 26, g1Blocks: 4, g1DataCw: 107, g2Blocks: 0, g2DataCw: 0 },
    M: { ecPerBlock: 22, g1Blocks: 8, g1DataCw: 37, g2Blocks: 1, g2DataCw: 38 },
    Q: { ecPerBlock: 24, g1Blocks: 8, g1DataCw: 20, g2Blocks: 4, g2DataCw: 21 },
    H: { ecPerBlock: 22, g1Blocks: 12, g1DataCw: 11, g2Blocks: 4, g2DataCw: 12 },
  },
  14: {
    L: { ecPerBlock: 30, g1Blocks: 3, g1DataCw: 115, g2Blocks: 1, g2DataCw: 116 },
    M: { ecPerBlock: 24, g1Blocks: 4, g1DataCw: 40, g2Blocks: 5, g2DataCw: 41 },
    Q: { ecPerBlock: 20, g1Blocks: 11, g1DataCw: 16, g2Blocks: 5, g2DataCw: 17 },
    H: { ecPerBlock: 24, g1Blocks: 11, g1DataCw: 12, g2Blocks: 5, g2DataCw: 13 },
  },
};

/**
 * ISO/IEC 18004 Table E.1 — Alignment pattern center coordinates.
 */
const ALIGNMENT_TRACKS: Record<number, readonly number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
  11: [6, 30, 54],
  12: [6, 32, 58],
  13: [6, 34, 62],
  14: [6, 26, 46, 66],
};

/**
 * ISO/IEC 18004 Table 1 — Remainder bits per version.
 */
const REMAINDER_BITS: Record<number, number> = {
  1: 0,
  2: 7,
  3: 7,
  4: 7,
  5: 7,
  6: 7,
  7: 0,
  8: 0,
  9: 0,
  10: 0,
  11: 0,
  12: 0,
  13: 0,
  14: 3,
};

const EC_LEVEL_BITS: Record<QrErrorCorrectionLevel, number> = {
  L: 0b01,
  M: 0b00,
  Q: 0b11,
  H: 0b10,
};

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11D)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let value = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = value;
    GF_LOG[value] = i;
    value <<= 1;
    if (value & 0x100) {
      value ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const root = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], root);
    }
    poly = next;
  }
  return poly;
}

function computeRsEc(data: Uint8Array, ecCount: number): Uint8Array {
  const generator = buildRsGenerator(ecCount);
  const work = new Uint8Array(data.length + ecCount);
  work.set(data, 0);

  for (let i = 0; i < data.length; i += 1) {
    const factor = work[i];
    if (factor === 0) continue;
    for (let j = 0; j < generator.length; j += 1) {
      work[i + j] ^= gfMul(generator[j], factor);
    }
  }

  return work.slice(data.length);
}

function getTotalDataCodewords(spec: EcBlockSpec): number {
  return spec.g1Blocks * spec.g1DataCw + spec.g2Blocks * spec.g2DataCw;
}

function getCharCountBits(version: number): number {
  return version <= 9 ? 8 : 16;
}

function selectVersion(byteLength: number, ecLevel: QrErrorCorrectionLevel): number {
  for (let version = MIN_VERSION; version <= MAX_VERSION; version += 1) {
    const spec = EC_TABLE[version][ecLevel];
    const capacityBits = getTotalDataCodewords(spec) * 8;
    const requiredBits = 4 + getCharCountBits(version) + byteLength * 8;
    if (requiredBits <= capacityBits) {
      return version;
    }
  }
  throw new Error(
    `QR payload length (${byteLength} bytes) exceeds maximum supported capacity for EC level ${ecLevel} (Versions ${MIN_VERSION}–${MAX_VERSION}).`,
  );
}

function pushBits(target: number[], value: number, bitCount: number): void {
  for (let i = bitCount - 1; i >= 0; i -= 1) {
    target.push((value >>> i) & 1);
  }
}

function encodeDataCodewords(
  bytes: Uint8Array,
  version: number,
  ecLevel: QrErrorCorrectionLevel,
): Uint8Array {
  const spec = EC_TABLE[version][ecLevel];
  const totalDataCw = getTotalDataCodewords(spec);
  const totalDataBits = totalDataCw * 8;
  const bits: number[] = [];

  // Byte mode (0100) + character count indicator + payload bytes
  pushBits(bits, 0b0100, 4);
  pushBits(bits, bytes.length, getCharCountBits(version));
  for (let i = 0; i < bytes.length; i += 1) {
    pushBits(bits, bytes[i], 8);
  }

  // Terminator (up to 4 zero bits)
  const terminatorLen = Math.min(4, totalDataBits - bits.length);
  for (let i = 0; i < terminatorLen; i += 1) {
    bits.push(0);
  }

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const codewords = new Uint8Array(totalDataCw);
  const dataByteCount = bits.length / 8;
  for (let i = 0; i < dataByteCount; i += 1) {
    let byte = 0;
    for (let b = 0; b < 8; b += 1) {
      byte = (byte << 1) | bits[i * 8 + b];
    }
    codewords[i] = byte;
  }

  // Pad alternating 0xEC, 0x11 codewords
  const padBytes = [0xec, 0x11];
  for (let i = dataByteCount; i < totalDataCw; i += 1) {
    codewords[i] = padBytes[(i - dataByteCount) % 2];
  }

  return codewords;
}

function buildFinalBitStream(
  dataCodewords: Uint8Array,
  version: number,
  ecLevel: QrErrorCorrectionLevel,
): number[] {
  const spec = EC_TABLE[version][ecLevel];
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  let offset = 0;
  for (let i = 0; i < spec.g1Blocks; i += 1) {
    const block = dataCodewords.slice(offset, offset + spec.g1DataCw);
    dataBlocks.push(block);
    ecBlocks.push(computeRsEc(block, spec.ecPerBlock));
    offset += spec.g1DataCw;
  }
  for (let i = 0; i < spec.g2Blocks; i += 1) {
    const block = dataCodewords.slice(offset, offset + spec.g2DataCw);
    dataBlocks.push(block);
    ecBlocks.push(computeRsEc(block, spec.ecPerBlock));
    offset += spec.g2DataCw;
  }

  const interleaved: number[] = [];
  const maxDataCw = Math.max(spec.g1DataCw, spec.g2DataCw);

  for (let i = 0; i < maxDataCw; i += 1) {
    for (let b = 0; b < dataBlocks.length; b += 1) {
      if (i < dataBlocks[b].length) {
        pushBits(interleaved, dataBlocks[b][i], 8);
      }
    }
  }

  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < ecBlocks.length; b += 1) {
      pushBits(interleaved, ecBlocks[b][i], 8);
    }
  }

  const remainder = REMAINDER_BITS[version] ?? 0;
  for (let i = 0; i < remainder; i += 1) {
    interleaved.push(0);
  }

  return interleaved;
}

function computeFormatBits(ecLevel: QrErrorCorrectionLevel, mask: number): number {
  const data = (EC_LEVEL_BITS[ecLevel] << 3) | mask;
  let rem = data << 10;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >>> bit) & 1) {
      rem ^= 0x537 << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version << 12;
  for (let bit = 17; bit >= 12; bit -= 1) {
    if ((rem >>> bit) & 1) {
      rem ^= 0x1f25 << (bit - 12);
    }
  }
  return (version << 12) | rem;
}

function createGrid<T>(size: number, fill: T): T[][] {
  return Array.from({ length: size }, () => Array<T>(size).fill(fill));
}

function cloneGrid(grid: boolean[][]): boolean[][] {
  return grid.map((row) => row.slice());
}

function placeFinderWithSeparator(
  modules: boolean[][],
  reserved: boolean[][],
  topRow: number,
  leftCol: number,
  size: number,
): void {
  for (let dr = -1; dr <= 7; dr += 1) {
    const r = topRow + dr;
    if (r < 0 || r >= size) continue;
    for (let dc = -1; dc <= 7; dc += 1) {
      const c = leftCol + dc;
      if (c < 0 || c >= size) continue;
      reserved[r][c] = true;
      if (dr === -1 || dr === 7 || dc === -1 || dc === 7) {
        modules[r][c] = false;
      } else {
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        modules[r][c] = isBorder || isCenter;
      }
    }
  }
}

function placeAlignmentPattern(
  modules: boolean[][],
  reserved: boolean[][],
  centerRow: number,
  centerCol: number,
): void {
  for (let dr = -2; dr <= 2; dr += 1) {
    for (let dc = -2; dc <= 2; dc += 1) {
      const r = centerRow + dr;
      const c = centerCol + dc;
      reserved[r][c] = true;
      const dist = Math.max(Math.abs(dr), Math.abs(dc));
      modules[r][c] = dist === 2 || dist === 0;
    }
  }
}

function buildFunctionTemplate(version: number): {
  modules: boolean[][];
  reserved: boolean[][];
} {
  const size = version * 4 + 17;
  const modules = createGrid(size, false);
  const reserved = createGrid(size, false);

  // Three 7x7 finder patterns + 1-module light separators
  placeFinderWithSeparator(modules, reserved, 0, 0, size);
  placeFinderWithSeparator(modules, reserved, 0, size - 7, size);
  placeFinderWithSeparator(modules, reserved, size - 7, 0, size);

  // 5x5 alignment patterns (V2+), skipping finder+separator overlap
  const tracks = ALIGNMENT_TRACKS[version];
  for (const r of tracks) {
    for (const c of tracks) {
      if (reserved[r][c]) continue;
      placeAlignmentPattern(modules, reserved, r, c);
    }
  }

  // Timing patterns
  for (let i = 8; i <= size - 9; i += 1) {
    const isDark = i % 2 === 0;
    if (!reserved[6][i]) {
      modules[6][i] = isDark;
      reserved[6][i] = true;
    }
    if (!reserved[i][6]) {
      modules[i][6] = isDark;
      reserved[i][6] = true;
    }
  }

  // Dark module
  const darkRow = 4 * version + 9;
  modules[darkRow][8] = true;
  reserved[darkRow][8] = true;

  // Reserve format info cells (15 bits around top-left, bottom-left, top-right)
  for (let i = 0; i <= 8; i += 1) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 7; i += 1) {
    reserved[size - 1 - i][8] = true;
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8][size - 8 + i] = true;
  }

  // Version info cells (V >= 7)
  if (version >= 7) {
    const verBits = computeVersionBits(version);
    for (let i = 0; i < 18; i += 1) {
      const bit = ((verBits >>> i) & 1) === 1;
      const major = Math.floor(i / 3);
      const minor = size - 11 + (i % 3);

      // Top-right 6x3
      modules[major][minor] = bit;
      reserved[major][minor] = true;

      // Bottom-left 3x6
      modules[minor][major] = bit;
      reserved[minor][major] = true;
    }
  }

  return { modules, reserved };
}

function placeDataBits(
  modules: boolean[][],
  reserved: boolean[][],
  bitStream: number[],
): void {
  const size = modules.length;
  let bitIndex = 0;
  let upward = true;

  for (let rightCol = size - 1; rightCol > 0; rightCol -= 2) {
    if (rightCol === 6) {
      rightCol -= 1;
    }

    for (let step = 0; step < size; step += 1) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const col = rightCol - dc;
        if (reserved[row][col]) continue;
        const bit = bitIndex < bitStream.length ? bitStream[bitIndex] === 1 : false;
        modules[row][col] = bit;
        bitIndex += 1;
      }
    }

    upward = !upward;
  }
}

function shouldFlipForMask(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function writeFormatInfo(
  modules: boolean[][],
  ecLevel: QrErrorCorrectionLevel,
  mask: number,
): void {
  const size = modules.length;
  const format = computeFormatBits(ecLevel, mask);

  for (let i = 0; i < 15; i += 1) {
    const bit = ((format >>> i) & 1) === 1;

    // Copy 1 (top-left)
    if (i < 6) {
      modules[i][8] = bit;
    } else if (i === 6) {
      modules[7][8] = bit;
    } else if (i === 7) {
      modules[8][8] = bit;
    } else if (i === 8) {
      modules[8][7] = bit;
    } else {
      modules[8][14 - i] = bit;
    }

    // Copy 2 (top-right and bottom-left)
    if (i < 8) {
      modules[8][size - 1 - i] = bit;
    } else {
      modules[size - 15 + i][8] = bit;
    }
  }
}

const N3_PATTERN_A = [true, false, true, true, true, false, true, false, false, false, false];
const N3_PATTERN_B = [false, false, false, false, true, false, true, true, true, false, true];

function matchesN3Pattern(line: boolean[], start: number, pattern: boolean[]): boolean {
  for (let i = 0; i < 11; i += 1) {
    if (line[start + i] !== pattern[i]) return false;
  }
  return true;
}

function scorePenalty(modules: boolean[][]): number {
  const size = modules.length;
  let penalty = 0;

  // N1: 5+ consecutive same-color modules in rows and columns
  // N3: 10111010000 or 00001011101 in rows and columns
  const colLine = new Array<boolean>(size);
  for (let r = 0; r < size; r += 1) {
    const rowLine = modules[r];
    let runLen = 1;
    for (let c = 1; c < size; c += 1) {
      if (rowLine[c] === rowLine[c - 1]) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += runLen - 2;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += runLen - 2;

    for (let c = 0; c <= size - 11; c += 1) {
      if (matchesN3Pattern(rowLine, c, N3_PATTERN_A)) penalty += 40;
      if (matchesN3Pattern(rowLine, c, N3_PATTERN_B)) penalty += 40;
    }
  }

  for (let c = 0; c < size; c += 1) {
    for (let r = 0; r < size; r += 1) {
      colLine[r] = modules[r][c];
    }
    let runLen = 1;
    for (let r = 1; r < size; r += 1) {
      if (colLine[r] === colLine[r - 1]) {
        runLen += 1;
      } else {
        if (runLen >= 5) penalty += runLen - 2;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += runLen - 2;

    for (let r = 0; r <= size - 11; r += 1) {
      if (matchesN3Pattern(colLine, r, N3_PATTERN_A)) penalty += 40;
      if (matchesN3Pattern(colLine, r, N3_PATTERN_B)) penalty += 40;
    }
  }

  // N2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r += 1) {
    for (let c = 0; c < size - 1; c += 1) {
      const color = modules[r][c];
      if (
        modules[r][c + 1] === color &&
        modules[r + 1][c] === color &&
        modules[r + 1][c + 1] === color
      ) {
        penalty += 3;
      }
    }
  }

  // N4: dark module ratio deviation from 50%
  let darkCount = 0;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r][c]) darkCount += 1;
    }
  }
  const totalModules = size * size;
  const darkPercent = (darkCount * 100) / totalModules;
  penalty += Math.floor(Math.abs(darkPercent - 50) / 5) * 10;

  return penalty;
}

export function generateQrMatrix(
  text: string,
  ecLevel: QrErrorCorrectionLevel = 'M',
): QrMatrix {
  if (text.length === 0) {
    throw new Error('QR payload text must not be empty.');
  }

  const bytes = new TextEncoder().encode(text);
  const version = selectVersion(bytes.length, ecLevel);
  const size = version * 4 + 17;

  const dataCodewords = encodeDataCodewords(bytes, version, ecLevel);
  const bitStream = buildFinalBitStream(dataCodewords, version, ecLevel);

  const { modules: baseModules, reserved } = buildFunctionTemplate(version);
  placeDataBits(baseModules, reserved, bitStream);

  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestModules = baseModules;

  for (let mask = 0; mask < 8; mask += 1) {
    const candidate = cloneGrid(baseModules);
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (!reserved[r][c] && shouldFlipForMask(mask, r, c)) {
          candidate[r][c] = !candidate[r][c];
        }
      }
    }
    writeFormatInfo(candidate, ecLevel, mask);
    const penalty = scorePenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  return {
    version,
    size,
    ecLevel,
    mask: bestMask,
    modules: bestModules,
  };
}

export function qrMatrixToSvgPath(matrix: QrMatrix, quietZone = 4): string {
  const { modules, size } = matrix;
  const segments: string[] = [];

  for (let r = 0; r < size; r += 1) {
    const row = modules[r];
    let c = 0;
    while (c < size) {
      if (!row[c]) {
        c += 1;
        continue;
      }
      const startCol = c;
      while (c < size && row[c]) {
        c += 1;
      }
      const runLen = c - startCol;
      segments.push(`M${startCol + quietZone} ${r + quietZone}h${runLen}v1h-${runLen}z`);
    }
  }

  return segments.join('');
}

export function buildLobbyJoinUrl(origin: string, pin: string): string {
  const cleanPin = pin.replace(/\s+/g, '');
  const url = new URL('/play', origin);
  if (/^\d{6}$/.test(cleanPin)) {
    url.searchParams.set('pin', cleanPin);
  }
  return url.toString();
}
