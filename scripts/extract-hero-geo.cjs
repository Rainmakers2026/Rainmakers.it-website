// Extracts Italy (10m) and the surrounding land (50m) from world-atlas TopoJSON into a compact lon/lat JSON used by the
// hero globe (scripts/generate-art.cjs → scripts/data/hero-geo.json). Natural Earth data, public domain.
// <geoDir> must hold countries-10m.json and countries-50m.json from https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/
// Usage: node scripts/extract-hero-geo.cjs <geoDir> scripts/data/hero-geo.json
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node script */
const fs = require('fs');
const [geoDir, outJson] = process.argv.slice(2);

function decode(topo) {
  const { scale, translate } = topo.transform;
  const arcs = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => { x += dx; y += dy; return [x * scale[0] + translate[0], y * scale[1] + translate[1]]; });
  });
  const ring = (ids) => {
    const pts = [];
    for (const id of ids) {
      const a = id >= 0 ? arcs[id] : arcs[~id].slice().reverse();
      pts.push(...(pts.length ? a.slice(1) : a));
    }
    return pts;
  };
  return topo.objects.countries.geometries.map((g) => {
    const polys = g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : [];
    return { id: g.id, name: g.properties && g.properties.name, polys: polys.map((p) => p.map(ring)) };
  });
}

// Douglas–Peucker (planar, degrees)
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  // closed ring: split at the point farthest from the start, then simplify both halves
  let far = 1, fd = 0;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > fd) { fd = d; far = i; } }
  keep[far] = 1;
  const stack = [[0, far], [far, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let max = 0, idx = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-12;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > max) { max = d; idx = i; }
    }
    if (max > tol && idx > 0) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (r) => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; return Math.abs(s / 2); };
const round = (r) => r.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
const bbox = (r) => r.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [180, 90, -180, -90]);

const hi = decode(JSON.parse(fs.readFileSync(`${geoDir}/countries-10m.json`, 'utf8')));
const lo = decode(JSON.parse(fs.readFileSync(`${geoDir}/countries-50m.json`, 'utf8')));

// Italy: outer rings only (San Marino / Vatican holes ignored), islands above ~Capri size
const it = hi.find((c) => c.id === '380');
const italy = it.polys.map((p) => p[0]).filter((r) => area(r) > 0.004).map((r) => round(simplify(r, 0.012)));

// Neighbouring land: Europe, North Africa, Near East (outer rings), coarser
const REGION = [-26, 18, 62, 72];
const land = [];
for (const c of lo) {
  if (c.id === '380' || c.id === '674' || c.id === '336') continue; // Italy drawn on its own (+ San Marino, Vatican)
  for (const p of c.polys) {
    const r = p[0];
    const b = bbox(r);
    if (b[2] < REGION[0] || b[0] > REGION[2] || b[3] < REGION[1] || b[1] > REGION[3]) continue;
    if (area(r) < 0.05) continue;
    land.push(round(simplify(r, 0.06)));
  }
}
const out = { source: 'Natural Earth via world-atlas@2.0.2 (public domain)', italy, land };
fs.writeFileSync(outJson, JSON.stringify(out));
const n = (rs) => rs.reduce((s, r) => s + r.length, 0);
console.log('italy rings', italy.length, 'pts', n(italy), '| land rings', land.length, 'pts', n(land), '| bytes', fs.statSync(outJson).size);
