// The shape of the land. Pure numbers, so tests can use it too. Invented, not Flanders.
export const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
export const SIZE = 14000;
export const front = n => 300 + 420 * Math.sin(n / 2100) + 160 * Math.sin(n / 700);          // east coordinate of no man's land
export const height = (n, e) => { const r = Math.exp(-(((e - 2300 - 500 * Math.sin(n / 2600)) / 1100) ** 2)) * 48; return 6 + r + noise(n / 900, e / 900) * 16 + noise(n / 260, e / 260) * 4; };
export const ground = (n, e) => Math.abs(n) < SIZE / 2 && Math.abs(e) < SIZE / 2 ? height(n, e) : 2;
