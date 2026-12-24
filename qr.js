/* Minimal QR encoder — byte mode, versions 1-3, EC level M, mask 0. Offline, no deps. */

const CAP = {
  1: { size: 21, data: 16, ec: 10 },
  2: { size: 25, data: 28, ec: 16 },
  3: { size: 29, data: 44, ec: 26 },
};

const EXP = new Array(512).fill(0);
const LOG = new Array(256).fill(0);
(function buildTables() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) EXP[i] = EXP[i - 255];
})();

function mul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function genPoly(n) {
  let p = [1];
  for (let i = 0; i < n; i += 1) {
    const next = new Array(p.length + 1).fill(0);
    next[0] = p[0];
    for (let j = 1; j < p.length; j += 1) next[j] = p[j] ^ mul(p[j - 1], EXP[i]);
    next[p.length] = mul(p[p.length - 1], EXP[i]);
    p = next;
  }
  return p;
}

function rsEncode(data, ecCount) {
  const gen = genPoly(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  data.forEach((v, i) => { res[i] = v; });
  for (let i = 0; i < data.length; i += 1) {
    const f = res[i];
    if (f === 0) continue;
    for (let j = 0; j < gen.length; j += 1) res[i + j] ^= mul(gen[j], f);
  }
  return res.slice(data.length);
}

function dataCodewords(bytes, version) {
  const bits = [];
  const push = (v, len) => { for (let i = len - 1; i >= 0; i -= 1) bits.push((v >> i) & 1); };
  push(4, 4);
  push(bytes.length, 8);
  bytes.forEach((b) => push(b, 8));
  const total = CAP[version].data * 8;
  for (let i = 0; i < 4 && bits.length < total; i += 1) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const cw = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j += 1) v = (v << 1) | bits[i + j];
    cw.push(v);
  }
  const pads = [0xec, 0x11];
  let k = 0;
  while (cw.length < CAP[version].data) {
    cw.push(pads[k % 2]);
    k += 1;
  }
  return cw;
}

export function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  let version = 1;
  while (version <= 3 && bytes.length > CAP[version].data - 2) version += 1;
  if (version > 3) return null;
  const data = dataCodewords(bytes, version);
  const all = [...data, ...rsEncode(data, CAP[version].ec)];
  const size = CAP[version].size;
  const m = Array.from({ length: size }, () => new Array(size).fill(null));

  const finder = (r0, c0) => {
    for (let r = -1; r <= 7; r += 1) {
      for (let c = -1; c <= 7; c += 1) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const dark =
          (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
          (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        m[rr][cc] = dark;
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  for (let i = 8; i < size - 8; i += 1) {
    if (m[i][6] === null) m[i][6] = i % 2 === 0;
    if (m[6][i] === null) m[6][i] = i % 2 === 0;
  }

  if (version > 1) {
    const centers = version === 2 ? [6, 18] : [6, 22];
    centers.forEach((r0) => centers.forEach((c0) => {
      if (m[r0][c0] !== null) return;
      for (let r = -2; r <= 2; r += 1) {
        for (let c = -2; c <= 2; c += 1) {
          m[r0 + r][c0 + c] = Math.max(Math.abs(r), Math.abs(c)) !== 1;
        }
      }
    }));
  }

  const bits = 0x5412; /* EC level M, mask 0 */
  for (let i = 0; i < 15; i += 1) {
    const dark = ((bits >> i) & 1) === 1;
    if (i < 6) m[i][8] = dark;
    else if (i < 8) m[i + 1][8] = dark;
    else m[size - 15 + i][8] = dark;
    if (i < 8) m[8][size - i - 1] = dark;
    else if (i < 9) m[8][15 - i] = dark;
    else m[8][15 - i - 1] = dark;
  }
  m[size - 8][8] = true;

  let inc = -1;
  let row = size - 1;
  let bitIndex = 7;
  let byteIndex = 0;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col -= 1;
    for (;;) {
      for (let c = 0; c < 2; c += 1) {
        const cc = col - c;
        if (m[row][cc] === null) {
          let dark = false;
          if (byteIndex < all.length) dark = ((all[byteIndex] >>> bitIndex) & 1) === 1;
          if ((row + cc) % 2 === 0) dark = !dark;
          m[row][cc] = dark;
          bitIndex -= 1;
          if (bitIndex === -1) {
            byteIndex += 1;
            bitIndex = 7;
          }
        }
      }
      row += inc;
      if (row < 0 || row >= size) {
        row -= inc;
        inc = -inc;
        break;
      }
    }
  }
  return m;
}

export function qrDataUrl(text, moduleSize = 5, quiet = 3) {
  if (typeof document === "undefined") return "";
  const m = qrMatrix(text);
  if (!m) return "";
  const n = m.length;
  const px = (n + quiet * 2) * moduleSize;
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, px, px);
  ctx.fillStyle = "#000000";
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (m[r][c]) ctx.fillRect((c + quiet) * moduleSize, (r + quiet) * moduleSize, moduleSize, moduleSize);
    }
  }
  return canvas.toDataURL("image/png");
}