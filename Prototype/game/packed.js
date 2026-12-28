// Heights as Tools/terrain/flanders.py and somme.py packed them: m rows of m, the change from one to the next, in steps of 0.2 m
export function unpack(text, m) {
  const raw = atob(text),
    g = new Float32Array(m * m);
  for (let j = 0, i = 0; j < m; j++)
    for (let k = 0, z = 0; k < m; k++) {
      let v = raw.charCodeAt(i++);
      if (v === 128) {
        v = raw.charCodeAt(i) * 256 + raw.charCodeAt(i + 1) - 32768;
        i += 2;
      } else if (v > 127) v -= 256;
      z += v;
      g[j * m + k] = z * 0.2;
    }
  return g;
}
