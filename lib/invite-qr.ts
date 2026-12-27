/** QR Code Model 2, version 5, error correction L, byte mode and mask 0.
 * A fixed version keeps the invite renderer small. It accepts up to 106 UTF-8 bytes.
 */
export function inviteQr(text: string): boolean[][] | null {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > 106) return null;
  const bits: number[] = [];
  const append = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  append(4, 4);
  append(bytes.length, 8);
  bytes.forEach((b) => append(b, 8));
  append(0, Math.min(4, 864 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    data.push(bits.slice(i, i + 8).reduce((n, bit) => (n << 1) | bit, 0));
  }
  for (let i = 0; data.length < 108; i++) data.push(i % 2 ? 0x11 : 0xec);

  const multiply = (a: number, b: number) => {
    let result = 0;
    for (; b; b >>>= 1) {
      if (b & 1) result ^= a;
      a <<= 1;
      if (a & 0x100) a ^= 0x11d;
    }
    return result;
  };
  let generator = [1];
  let root = 1;
  for (let i = 0; i < 26; i++) {
    const next = Array<number>(generator.length + 1).fill(0);
    generator.forEach((v, j) => { next[j] ^= v; next[j + 1] ^= multiply(v, root); });
    generator = next;
    root = multiply(root, 2);
  }
  const remainder = [...data, ...Array<number>(26).fill(0)];
  for (let i = 0; i < data.length; i++) {
    const factor = remainder[i];
    for (let j = 0; j < generator.length; j++) remainder[i + j] ^= multiply(generator[j], factor);
  }
  const codewords = [...data, ...remainder.slice(-26)];
  const size = 37;
  const grid = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) {
      grid[y][x] = dark;
      reserved[y][x] = true;
    }
  };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      set(cx + dx, cy + dy, d !== 2 && d !== 4);
    }
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    set(30 + dx, 30 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  const format = 0x77c4;
  const bit = (i: number) => ((format >>> i) & 1) !== 0;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);
  let index = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right--;
    for (let step = 0; step < size; step++) {
      const y = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const x = right - dx;
        if (reserved[y][x]) continue;
        const value = index < codewords.length * 8 && ((codewords[index >>> 3] >>> (7 - (index & 7))) & 1) !== 0;
        grid[y][x] = value !== ((x + y) % 2 === 0);
        index++;
      }
    }
    upward = !upward;
  }
  return grid;
}
