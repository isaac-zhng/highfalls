// A decorative, demo-only QR graphic. It is drawn from a fixed seed so the
// pattern is stable between renders. It does not encode a real link.

const SIZE = 25;

function makeMatrix() {
  const modules = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
  const used = Array.from({ length: SIZE }, () => Array(SIZE).fill(false));

  const put = (row, col, value) => {
    modules[row][col] = value;
    used[row][col] = true;
  };

  const finder = (row, col) => {
    for (let y = -1; y <= 7; y += 1) {
      for (let x = -1; x <= 7; x += 1) {
        const r = row + y;
        const c = col + x;
        if (r < 0 || c < 0 || r >= SIZE || c >= SIZE) continue;
        const inside = y >= 0 && y <= 6 && x >= 0 && x <= 6;
        const on =
          inside &&
          (y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4));
        put(r, c, on ? 1 : 0);
      }
    }
  };

  finder(0, 0);
  finder(0, SIZE - 7);
  finder(SIZE - 7, 0);

  for (let k = 8; k < SIZE - 8; k += 1) {
    const v = k % 2 === 0 ? 1 : 0;
    put(6, k, v);
    put(k, 6, v);
  }

  for (let y = -2; y <= 2; y += 1) {
    for (let x = -2; x <= 2; x += 1) {
      const ring = Math.max(Math.abs(y), Math.abs(x)) === 2;
      const core = y === 0 && x === 0;
      put(18 + y, 18 + x, ring || core ? 1 : 0);
    }
  }

  let seed = 20261212;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (used[r][c]) continue;
      put(r, c, random() > 0.48 ? 1 : 0);
    }
  }

  return modules;
}

export function qrSvg() {
  const modules = makeMatrix();
  let path = '';
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      if (modules[r][c]) path += `M${c + 2} ${r + 2}h1v1h-1z`;
    }
  }

  return `<svg viewBox="0 0 29 29" aria-hidden="true" shape-rendering="crispEdges" focusable="false">
    <rect width="29" height="29" fill="#ffffff" />
    <path d="${path}" fill="#1e4b39" />
  </svg>`;
}
