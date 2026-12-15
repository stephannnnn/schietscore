// Beeldanalyse van een schietkaart, zonder externe bibliotheken.
// 1. zwart richtvlak vinden: rond (ellips door perspectief) of rechthoek (Militair/Service Pistol)
// 2. kaarttype herkennen via het radiale ringprofiel / de verhouding van de rechthoek
// 3. kogelgaten zoeken: lichter of donkerder dan de bedrukking, ringcijfers en lijnen overslaan
import { TARGETS, ringDia, outerR, unitMm, lowRing, scoreShot, borderDistance, borderTol, digitSpots, ovalDistance, bullsOf } from './targets.js';

const MAXDIM = 1400;

export async function loadImage(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch { bmp = await createImageBitmap(file); }
  const s = Math.min(1, MAXDIM / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, w, h);
  return { canvas: cv, img: ctx.getImageData(0, 0, w, h) };
}

const tick = () => new Promise(r => setTimeout(r, 0));

function grayOf(img) {
  const { data, width, height } = img, n = width * height;
  const g = new Uint8Array(n), m = new Uint8Array(n), M = new Uint8Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const r = data[j], gg = data[j + 1], b = data[j + 2];
    g[i] = (r * 77 + gg * 150 + b * 29) >> 8;
    m[i] = Math.min(r, gg, b);
    M[i] = Math.max(r, gg, b);
  }
  return { g, m, M };
}

function otsu(g) {
  const h = new Float64Array(256);
  for (let i = 0; i < g.length; i++) h[g[i]]++;
  const n = g.length; let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * h[i];
  let sB = 0, wB = 0, best = 0, t = 128;
  for (let i = 0; i < 256; i++) {
    wB += h[i]; if (!wB) continue;
    const wF = n - wB; if (!wF) break;
    sB += i * h[i];
    const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2;
    if (v > best) { best = v; t = i; }
  }
  return t;
}

// binaire erosie/dilatatie met vierkant venster (scheidbaar)
function morph(mask, w, h, r, erode) {
  if (r < 1) return mask;
  const tmp = new Uint8Array(mask.length), out = new Uint8Array(mask.length);
  const pass = (src, dst, horiz) => {
    const L = horiz ? w : h, M = horiz ? h : w;
    for (let a = 0; a < M; a++) {
      let cnt = 0; // aantal "aan" in venster
      const idx = b => horiz ? a * w + b : b * w + a;
      for (let b = -r; b <= r; b++) if (b >= 0 && b < L && src[idx(b)]) cnt++;
      for (let b = 0; b < L; b++) {
        const win = Math.min(L - 1, b + r) - Math.max(0, b - r) + 1;
        dst[idx(b)] = erode ? (cnt === win ? 1 : 0) : (cnt > 0 ? 1 : 0);
        const o = b - r, i = b + r + 1;
        if (o >= 0 && src[idx(o)]) cnt--;
        if (i < L && src[idx(i)]) cnt++;
      }
    }
  };
  pass(mask, tmp, true); pass(tmp, out, false);
  return out;
}
const opening = (m, w, h, r) => morph(morph(m, w, h, r, true), w, h, r, false);

// connected components (4-buren), geeft lijst met pixelindices per component
function components(mask, w, h, minArea = 1) {
  const lab = new Int32Array(mask.length), comps = [];
  const stack = new Int32Array(mask.length);
  let id = 0;
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || lab[s]) continue;
    id++; let sp = 0; stack[sp++] = s; lab[s] = id;
    const px = [];
    let minx = w, miny = h, maxx = 0, maxy = 0;
    while (sp) {
      const p = stack[--sp]; px.push(p);
      const x = p % w, y = (p - x) / w;
      if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y;
      if (x > 0 && mask[p - 1] && !lab[p - 1]) { lab[p - 1] = id; stack[sp++] = p - 1; }
      if (x < w - 1 && mask[p + 1] && !lab[p + 1]) { lab[p + 1] = id; stack[sp++] = p + 1; }
      if (y > 0 && mask[p - w] && !lab[p - w]) { lab[p - w] = id; stack[sp++] = p - w; }
      if (y < h - 1 && mask[p + w] && !lab[p + w]) { lab[p + w] = id; stack[sp++] = p + w; }
    }
    if (px.length >= minArea) comps.push({ px, minx, miny, maxx, maxy });
  }
  return comps;
}

// vult gaten binnen een component (kogelgaten in het zwart)
function filledPixels(c, w) {
  const bw = c.maxx - c.minx + 3, bh = c.maxy - c.miny + 3;
  const sub = new Uint8Array(bw * bh); // 1 = component
  for (const p of c.px) { const x = p % w, y = (p - x) / w; sub[(y - c.miny + 1) * bw + (x - c.minx + 1)] = 1; }
  const out = new Uint8Array(bw * bh); // 1 = buiten
  const st = [0]; out[0] = 1;
  while (st.length) {
    const p = st.pop(), x = p % bw, y = (p - x) / bw;
    for (const q of [x > 0 ? p - 1 : -1, x < bw - 1 ? p + 1 : -1, y > 0 ? p - bw : -1, y < bh - 1 ? p + bw : -1])
      if (q >= 0 && !sub[q] && !out[q]) { out[q] = 1; st.push(q); }
  }
  const pts = [];
  for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++)
    if (!out[y * bw + x]) pts.push([x + c.minx - 1, y + c.miny - 1]);
  return pts;
}

// 2x2 symmetrische matrix functies
function symPow(a, b, c, p) { // [[a,b],[b,c]]^p
  const tr = a + c, det = a * c - b * b, disc = Math.sqrt(Math.max(0, tr * tr / 4 - det));
  const l1 = tr / 2 + disc, l2 = tr / 2 - disc;
  let v1x, v1y;
  if (Math.abs(b) > 1e-12) { v1x = l1 - c; v1y = b; } else if (a >= c) { v1x = 1; v1y = 0; } else { v1x = 0; v1y = 1; }
  const n = Math.hypot(v1x, v1y); v1x /= n; v1y /= n;
  const v2x = -v1y, v2y = v1x, p1 = Math.pow(l1, p), p2 = Math.pow(l2, p);
  return [p1 * v1x * v1x + p2 * v2x * v2x, p1 * v1x * v1y + p2 * v2x * v2y, p1 * v1y * v1y + p2 * v2y * v2y];
}

function solve(A, bvec) { // gauss met pivot
  const n = bvec.length, M = A.map((r, i) => [...r, bvec[i]]);
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    if (Math.abs(M[i][i]) < 1e-12) return null;
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}

// ellips fitten: A x² + B xy + C y² + D x + E y = 1  (coördinaten genormaliseerd rond c0)
function fitEllipse(pts, c0x, c0y, sc) {
  const N = Array.from({ length: 5 }, () => new Array(5).fill(0)), rhs = new Array(5).fill(0);
  for (const [px, py] of pts) {
    const x = (px - c0x) / sc, y = (py - c0y) / sc, v = [x * x, x * y, y * y, x, y];
    for (let i = 0; i < 5; i++) { rhs[i] += v[i]; for (let j = 0; j < 5; j++) N[i][j] += v[i] * v[j]; }
  }
  const s = solve(N, rhs); if (!s) return null;
  const [A, B, C, D, E] = s, qa = A, qb = B / 2, qc = C;
  const det = qa * qc - qb * qb; if (det <= 0) return null;
  const cx = -(qc * D - qb * E) / (2 * det), cy = -(-qb * D + qa * E) / (2 * det);
  const k = 1 + qa * cx * cx + 2 * qb * cx * cy + qc * cy * cy; if (k <= 0) return null;
  // M: px -> eenheidscirkel (u). Q/k in genormaliseerde coörd, dus delen door sc
  const [m11, m12, m22] = symPow(qa / k, qb / k, qc / k, 0.5);
  return { cx: cx * sc + c0x, cy: cy * sc + c0y, M: [m11 / sc, m12 / sc, m22 / sc] };
}

function invSym([a, b, c]) { const d = a * c - b * b; return [c / d, -b / d, a / d]; }

export function makeGeom(cx, cy, M) {
  const Mi = invSym(M);
  return {
    cx, cy, M, Mi,
    toU: (x, y) => { const dx = x - cx, dy = y - cy; return [M[0] * dx + M[1] * dy, M[1] * dx + M[2] * dy]; },
    toPx: (u, v) => [cx + Mi[0] * u + Mi[1] * v, cy + Mi[1] * u + Mi[2] * v],
    rPx: Math.sqrt(Mi[0] * Mi[2] - Mi[1] * Mi[1]),
  };
}

function bilinear(g, w, h, x, y) {
  if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return -1;
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, i = y0 * w + x0;
  return (g[i] * (1 - fx) + g[i + 1] * fx) * (1 - fy) + (g[i + w] * (1 - fx) + g[i + w + 1] * fx) * fy;
}

function median(arr) { if (!arr.length) return 0; const a = Float64Array.from(arr).sort(); return a[a.length >> 1]; }

const closing = (m, w, h, r) => morph(morph(m, w, h, r, false), w, h, r, true);

function quadArea(q) {
  let a = 0;
  for (let i = 0; i < 4; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % 4]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}
// hoekpunten LB, RB, RO, LO (in beeldcoördinaten) via extreme x+y en x-y
function extremeCorners(pts) {
  let tl = pts[0], tr = pts[0], br = pts[0], bl = pts[0];
  for (const p of pts) {
    if (p[0] + p[1] < tl[0] + tl[1]) tl = p;
    if (p[0] + p[1] > br[0] + br[1]) br = p;
    if (p[0] - p[1] > tr[0] - tr[1]) tr = p;
    if (p[0] - p[1] < bl[0] - bl[1]) bl = p;
  }
  return [tl, tr, br, bl];
}

// --- stap 1: zwarte vlakken (rond of rechthoekig) ---
// meerdere drempels proberen: bij donkere omgeving (zand, klemmen, schaduw) loopt het zwart anders "over" in de achtergrond
function findShapes(img, g) {
  const { width: w, height: h } = img;
  const t0 = Math.min(otsu(g), 110), shapes = [];
  for (const [f, oR] of [[1, 2], [0.75, 3], [0.55, 4], [0.75, 7], [1.3, 4], [1.3, 8], [1.6, 8]]) {
    const t = Math.min(150, Math.round(t0 * f));
    let mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) mask[i] = g[i] < t ? 1 : 0;
    mask = closing(mask, w, h, 3); // witte ringlijnen in het zwart overbruggen
    mask = opening(mask, w, h, oR);
    const comps = components(mask, w, h, w * h * 0.004)
      .filter(c => c.minx > 0 && c.miny > 0 && c.maxx < w - 1 && c.maxy < h - 1)
      .sort((a, b) => b.px.length - a.px.length).slice(0, 6);
    for (const c of comps) {
      const bw = c.maxx - c.minx + 1, bh = c.maxy - c.miny + 1, asp = bw / bh;
      if (asp < 0.3 || asp > 3.3) continue;
      const pts = filledPixels(c, w), fill = pts.length / (bw * bh);
      const q = extremeCorners(pts), ratio = pts.length / quadArea(q);
      const cx = (c.minx + c.maxx) / 2, cy = (c.miny + c.maxy) / 2;
      let sh = null;
      if (ratio > 1.3 && ratio < 1.85 && asp > 0.5 && asp < 2 && fill > 0.6 && fill < 0.9) sh = { kind: 'round', n: pts.length, pts, c, t };
      else if ((ratio > 0.88 && ratio < 1.12 && fill > 0.55) || (ratio > 0.7 && ratio < 1.12 && pts.length > w * h * 0.15)) sh = { kind: 'rect', n: pts.length, pts, c, q, t, ratio };
      if (!sh) continue;
      // zelfde vlak al gevonden bij een andere drempel? dan de grootste (meest complete) houden
      const dup = shapes.findIndex(o => o.kind === sh.kind && Math.abs((o.c.minx + o.c.maxx) / 2 - cx) < bw * 0.15 && Math.abs((o.c.miny + o.c.maxy) / 2 - cy) < bh * 0.15);
      if (dup < 0) shapes.push(sh); else if (sh.n > shapes[dup].n) shapes[dup] = sh;
    }
  }
  shapes.sort((a, b) => b.n - a.n);
  return { shapes, t: t0 };
}

// rond: ellips fitten op de rand van het zwart
function refineEllipse(g, w, h, pts, t) {
  let mx = 0, my = 0;
  for (const [x, y] of pts) { mx += x; my += y; }
  mx /= pts.length; my /= pts.length;
  let a = 0, b = 0, c = 0;
  for (const [x, y] of pts) { const dx = x - mx, dy = y - my; a += dx * dx; b += dx * dy; c += dy * dy; }
  const n = pts.length, S = symPow(a / n, b / n, c / n, -0.5);
  let geom = makeGeom(mx, my, [S[0] / 2, S[1] / 2, S[2] / 2]);
  for (let iter = 0; iter < 2; iter++) {
    const edge = [];
    const R = geom.rPx, steps = Math.max(40, Math.round(R * 0.3));
    for (let k = 0; k < 360; k++) {
      const th = k * Math.PI / 180, ct = Math.cos(th), st = Math.sin(th);
      const vals = [];
      for (let s = 0; s <= steps; s++) {
        const r = 0.8 + 0.4 * s / steps, [px, py] = geom.toPx(r * ct, r * st);
        vals.push(bilinear(g, w, h, px, py));
      }
      const ahead = Math.max(2, Math.round(steps * 0.1)); // verder moet het licht blijven (geen ringlijn)
      let bestG = 0, bestR = 0;
      for (let s = 1; s < vals.length - ahead; s++) {
        if (vals[s] < 0 || vals[s - 1] < 0) continue;
        let lightAhead = true;
        for (let a = 1; a <= ahead; a++) if (vals[s + a] < t + 15) { lightAhead = false; break; }
        const d = vals[s] - vals[s - 1];
        if (lightAhead && d > bestG) { bestG = d; bestR = 0.8 + 0.4 * (s - 0.5) / steps; }
      }
      if (bestG > 25) edge.push({ r: bestR, p: geom.toPx(bestR * ct, bestR * st) });
    }
    if (edge.length < 60) break;
    const mr = median(edge.map(e => e.r));
    const good = edge.filter(e => Math.abs(e.r - mr) < 0.03).map(e => e.p);
    const f = fitEllipse(good, geom.cx, geom.cy, geom.rPx);
    if (!f) break;
    geom = makeGeom(f.cx, f.cy, f.M);
  }
  return geom;
}

// rechthoek: randpixels per zijde, rechte lijnen fitten, snijpunten = hoeken
function fitLine(ps) {
  let mx = 0, my = 0; for (const [x, y] of ps) { mx += x; my += y; } mx /= ps.length; my /= ps.length;
  let a = 0, b = 0, c = 0; for (const [x, y] of ps) { const dx = x - mx, dy = y - my; a += dx * dx; b += dx * dy; c += dy * dy; }
  const th = 0.5 * Math.atan2(2 * b, a - c);
  return { p: [mx, my], d: [Math.cos(th), Math.sin(th)] };
}
function intersect(l1, l2) {
  const det = l1.d[0] * -l2.d[1] - l1.d[1] * -l2.d[0];
  if (Math.abs(det) < 1e-9) return null;
  const rx = l2.p[0] - l1.p[0], ry = l2.p[1] - l1.p[1];
  const s = (rx * -l2.d[1] - ry * -l2.d[0]) / det;
  return [l1.p[0] + s * l1.d[0], l1.p[1] + s * l1.d[1]];
}
function refineQuad(shape, w) {
  const { pts, c } = shape;
  const bw = c.maxx - c.minx + 3, bh = c.maxy - c.miny + 3, sub = new Uint8Array(bw * bh);
  for (const [x, y] of pts) sub[(y - c.miny + 1) * bw + (x - c.minx + 1)] = 1;
  const bnd = [];
  for (let y = 1; y < bh - 1; y++) for (let x = 1; x < bw - 1; x++) {
    const i = y * bw + x;
    if (sub[i] && (!sub[i - 1] || !sub[i + 1] || !sub[i - bw] || !sub[i + bw])) bnd.push([x + c.minx - 1, y + c.miny - 1]);
  }
  let q = shape.q.map(p => p.slice());
  for (let iter = 0; iter < 3; iter++) {
    const groups = [[], [], [], []];
    const side = q.map((p, i) => {
      const p2 = q[(i + 1) % 4], L = Math.hypot(p2[0] - p[0], p2[1] - p[1]);
      return { p, d: [(p2[0] - p[0]) / L, (p2[1] - p[1]) / L], L };
    });
    for (const b of bnd) {
      let bi = -1, bd = Infinity;
      side.forEach((s, i) => {
        const rx = b[0] - s.p[0], ry = b[1] - s.p[1], tt = rx * s.d[0] + ry * s.d[1];
        if (tt < s.L * 0.08 || tt > s.L * 0.92) return;
        const d = Math.abs(rx * s.d[1] - ry * s.d[0]);
        if (d < bd) { bd = d; bi = i; }
      });
      if (bi >= 0 && bd < Math.max(4, side[bi].L * (iter ? 0.01 : 0.03))) groups[bi].push(b);
    }
    if (groups.some(gr => gr.length < 20)) break;
    const lines = groups.map(fitLine);
    const nq = q.map((_, i) => intersect(lines[(i + 3) % 4], lines[i]));
    if (nq.some(p => !p)) break;
    q = nq;
  }
  return q;
}

// rechthoek verfijnen met stralen vanuit het midden: zoek de overgang zwart -> lichte rand (ca. 1 cm wit)
function refineQuadRays(g, w, h, q) {
  const all = Array.from(g).sort((a, b) => a - b), Lw = all[Math.floor(all.length * 0.95)];
  for (let iter = 0; iter < 3; iter++) {
    const C = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    const inner = [];
    for (let i = 0; i < 400; i++) {
      const a = q[0], b = q[1], c = q[2], d = q[3], u = 0.2 + 0.6 * ((i * 7) % 20) / 20, v = 0.2 + 0.6 * ((i * 13) % 20) / 20;
      const x = (1 - v) * ((1 - u) * a[0] + u * b[0]) + v * ((1 - u) * d[0] + u * c[0]), y = (1 - v) * ((1 - u) * a[1] + u * b[1]) + v * ((1 - u) * d[1] + u * c[1]);
      const val = bilinear(g, w, h, x, y); if (val >= 0) inner.push(val);
    }
    const Lb = median(inner), thr = Lb + 0.5 * (Lw - Lb);
    const shortPx = Math.min(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]));
    const L = Math.max(4, Math.round(shortPx / 430 * 7)); // ca. 7 mm licht = de witte rand, geen cijfer of lijn
    const lines = [];
    for (let i = 0; i < 4; i++) {
      const A = q[i], B = q[(i + 1) % 4];
      let nx = B[1] - A[1], ny = A[0] - B[0]; const nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      if ((M[0] - C[0]) * nx + (M[1] - C[1]) * ny < 0) { nx = -nx; ny = -ny; }
      const pts = [];
      for (let k = 0; k < 30; k++) {
        const t = 0.1 + 0.8 * k / 29, P = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
        const S = [C[0] + (P[0] - C[0]) * 0.55, C[1] + (P[1] - C[1]) * 0.55];
        const D = Math.max(w, h), vals = [];
        for (let r = 0; r < D; r++) { const v = bilinear(g, w, h, S[0] + nx * r, S[1] + ny * r); if (v < 0) break; vals.push(v); }
        for (let j = 3; j < vals.length - L; j++) {
          if (vals[j] < thr || vals[j - 3] < 0 || vals[j - 3] >= thr) continue;
          let n = 0; for (let a = 0; a < L; a++) if (vals[j + a] >= thr) n++;
          if (n >= L * 0.8) { pts.push([S[0] + nx * j, S[1] + ny * j]); break; }
        }
      }
      if (pts.length < 8) return null;
      // robuust: lijn door elk paar punten, de lijn met de meeste punten dichtbij wint
      let best = null;
      for (let a = 0; a < pts.length; a++) for (let b = a + 1; b < pts.length; b++) {
        const dx = pts[b][0] - pts[a][0], dy = pts[b][1] - pts[a][1], l = Math.hypot(dx, dy);
        if (l < 5) continue;
        const inl = pts.filter(p => Math.abs((p[0] - pts[a][0]) * dy - (p[1] - pts[a][1]) * dx) / l < 3);
        if (!best || inl.length > best.length) best = inl;
      }
      if (!best || best.length < 6) return null;
      const line = fitLine(best);
      lines.push(line);
    }
    const nq = q.map((_, i) => intersect(lines[(i + 3) % 4], lines[i]));
    if (nq.some(p => !p || p[0] < -w * 0.1 || p[1] < -h * 0.1 || p[0] > w * 1.1 || p[1] > h * 1.1)) return null;
    q = nq;
  }
  return q;
}

function homography(src, dst) {
  const A = [], b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [X, Y] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
  }
  const hh = solve(A, b);
  return hh ? [...hh, 1] : null;
}
const applyH = (H, x, y) => { const z = H[6] * x + H[7] * y + H[8]; return [(H[0] * x + H[1] * y + H[2]) / z, (H[3] * x + H[4] * y + H[5]) / z]; };

// rechtgetrokken kaart maken (mm-raster), zodat perspectief verdwijnt
function rectify(img, H, t, sc, margin) {
  const W = Math.round((t.w + 2 * margin) * sc), Hh = Math.round((t.h + 2 * margin) * sc);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const out = ctx.createImageData(W, Hh), od = out.data, sd = img.data, iw = img.width, ih = img.height;
  const ox = t.w / 2 + margin, oy = t.h / 2 + margin;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const [px, py] = applyH(H, (x + 0.5) / sc - ox, (y + 0.5) / sc - oy), o = (y * W + x) * 4;
    od[o + 3] = 255;
    if (px < 0 || py < 0 || px >= iw - 1 || py >= ih - 1) { od[o] = od[o + 1] = od[o + 2] = 128; continue; }
    const x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, i = (y0 * iw + x0) * 4, j = i + iw * 4;
    for (let k = 0; k < 3; k++)
      od[o + k] = (sd[i + k] * (1 - fx) + sd[i + 4 + k] * fx) * (1 - fy) + (sd[j + k] * (1 - fx) + sd[j + 4 + k] * fx) * fy;
  }
  ctx.putImageData(out, 0, 0);
  return { canvas: cv, img: out };
}

// ovale zones zoeken in de rechtgetrokken kaart: verschuiving + schaal waarbij de witte zonelijnen het best passen
function refineOval(img, sc, t) {
  const { width: w, height: h } = img, { g } = grayOf(img), cx0 = w / 2, cy0 = h / 2;
  const samples = []; // punten op de zonegrenzen in mm (voor schaal 1), met normaal
  for (let f = 1; f <= 5; f++) for (let k = 0; k < 96; k++) {
    const th = k / 96 * Math.PI * 2, c = Math.cos(th), sn = Math.sin(th);
    samples.push({ x: t.r0 * f * c, y: t.r0 * f * sn + Math.sign(sn || 1) * t.c0 * f, nx: c, ny: sn });
    if (Math.abs(c) > 0.98) for (const yy of [-0.5, 0.5]) samples.push({ x: t.r0 * f * Math.sign(c), y: yy * t.c0 * f * 2 * 0.9, nx: Math.sign(c), ny: 0 });
  }
  const d = 2.5 * sc / 1.5;
  const score = (dx, dy, s, sy = s) => {
    let tot = 0, n = 0;
    for (const p of samples) {
      const X = p.x * s + dx, Y = p.y * sy + dy;
      if (Math.abs(X) > t.w / 2 - 3 || Math.abs(Y) > t.h / 2 - 3) continue;
      const px = cx0 + X * sc, py = cy0 + Y * sc;
      const v = bilinear(g, w, h, px, py), a = bilinear(g, w, h, px + p.nx * d * 2, py + p.ny * d * 2), b = bilinear(g, w, h, px - p.nx * d * 2, py - p.ny * d * 2);
      if (v < 0 || a < 0 || b < 0) continue;
      const v2 = Math.max(v, bilinear(g, w, h, px + p.nx, py + p.ny), bilinear(g, w, h, px - p.nx, py - p.ny));
      tot += v2 - (a + b) / 2; n++;
    }
    return n > 50 ? tot / n : -1e9;
  };
  let best = { dx: 0, dy: 0, s: 1, v: score(0, 0, 1) };
  for (let s = 0.85; s <= 1.151; s += 0.03) for (let dx = -15; dx <= 15; dx += 3) for (let dy = -30; dy <= 30; dy += 3) {
    const v = score(dx, dy, s); if (v > best.v) best = { dx, dy, s, v };
  }
  const b0 = { ...best };
  for (let s = b0.s - 0.03; s <= b0.s + 0.031; s += 0.006) for (let dx = b0.dx - 3; dx <= b0.dx + 3; dx += 0.6) for (let dy = b0.dy - 3; dy <= b0.dy + 3; dy += 0.6) {
    const v = score(dx, dy, s); if (v > best.v) best = { dx, dy, s, sy: s, v };
  }
  // perspectief is nooit perfect: breedte en hoogte apart bijstellen
  const b1 = { ...best, sy: best.s };
  for (let s = b1.s - 0.05; s <= b1.s + 0.051; s += 0.01) for (let sy = b1.sy - 0.05; sy <= b1.sy + 0.051; sy += 0.01) for (let dx = b1.dx - 2; dx <= b1.dx + 2; dx += 1) for (let dy = b1.dy - 4; dy <= b1.dy + 4; dy += 1) {
    const v = score(dx, dy, s, sy); if (v > best.v) best = { dx, dy, s, sy, v };
  }
  best.sy = best.sy || best.s;
  return best;
}

// --- stap 2: radiaal profiel en kaartherkenning (ronde kaarten) ---
function radialProfile(g, w, h, geom, rMax) {
  const dr = 0.5 / geom.rPx, N = Math.ceil(rMax / dr), prof = new Float64Array(N), valid = new Uint8Array(N);
  const A = 144, cs = [], sn = [];
  for (let k = 0; k < A; k++) { cs.push(Math.cos(2 * Math.PI * k / A)); sn.push(Math.sin(2 * Math.PI * k / A)); }
  const vals = new Float64Array(A);
  for (let i = 0; i < N; i++) {
    const r = i * dr; let n = 0;
    for (let k = 0; k < A; k++) {
      const [x, y] = geom.toPx(r * cs[k], r * sn[k]), v = bilinear(g, w, h, x, y);
      if (v >= 0) vals[n++] = v;
    }
    if (n > A * 0.4) { prof[i] = median(Array.from(vals.subarray(0, n))); valid[i] = 1; }
  }
  return { prof, valid, dr };
}

function ringResponse({ prof, valid, dr }) {
  const N = prof.length, resp = new Float64Array(N), win = Math.max(3, Math.round(0.03 / dr));
  for (let i = 0; i < N; i++) {
    if (!valid[i]) continue;
    let s = 0, n = 0;
    for (let j = Math.max(0, i - win); j <= Math.min(N - 1, i + win); j++) if (valid[j]) { s += prof[j]; n++; }
    const trend = s / n, r = i * dr;
    resp[i] = Math.max(0, r < 1 ? prof[i] - trend : trend - prof[i]);
  }
  return resp;
}

export function classify(resp, dr, targets, prefer = []) {
  const N = resp.length, results = [];
  let mean = 0, sd = 0;
  for (let i = 0; i < N; i++) mean += resp[i];
  mean /= N;
  for (let i = 0; i < N; i++) sd += (resp[i] - mean) ** 2;
  sd = Math.sqrt(sd / N) + 1e-6;
  for (const t of targets) {
    const peaks = [], B = unitMm(t) * 2;
    for (let k = lowRing(t); k <= 10; k++) {
      const ru = ringDia(t, k) / B;
      if (Math.abs(ru - 1) < 0.03 || ru < 0.05) continue;
      const i0 = Math.round(ru / dr), tol = Math.max(2, Math.round(0.006 / dr));
      if (i0 + tol >= N) continue;
      let m = 0; for (let j = i0 - tol; j <= i0 + tol; j++) m = Math.max(m, resp[j]);
      peaks.push(m);
    }
    if (peaks.length < 3) { results.push({ t, score: -9 }); continue; }
    const pm = peaks.reduce((a, b) => a + b, 0) / peaks.length;
    results.push({ t, score: (pm - mean) / sd * Math.min(1, peaks.length / 6) + (prefer.includes(t.id) ? 1.5 : (t.prior || 0)) });
  }
  results.sort((a, b) => b.score - a.score);
  return results;
}

// draaiing van de kaart (0..90°) uit de positie van de lichte ringcijfers in het zwart
function digitPhase(g, w, h, geom, t) {
  const radii = digitSpots(t).filter(s => s.x > 0 && s.y === 0 && s.x < unitMm(t) * 0.95).map(s => s.x / unitMm(t));
  if (!radii.length) return 0;
  const acc = new Float64Array(90);
  for (let a = 0; a < 360; a++) {
    const th = a * Math.PI / 180; let s = 0, n = 0;
    for (const r of radii) { const [x, y] = geom.toPx(r * Math.cos(th), r * Math.sin(th)), v = bilinear(g, w, h, x, y); if (v >= 0) { s += v; n++; } }
    if (n) acc[a % 90] += s / n;
  }
  let bi = 0; for (let i = 1; i < 90; i++) if (acc[i] > acc[bi]) bi = i;
  const mean = acc.reduce((a, b) => a + b, 0) / 90;
  return acc[bi] - mean > 6 ? bi * Math.PI / 180 : 0;
}

// --- stap 3: kogelgaten ---
function kmeans(pts, k) {
  const cs = [pts[0].slice()];
  while (cs.length < k) {
    let bp = null, bd = -1;
    for (const p of pts) { const d = Math.min(...cs.map(c => (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2)); if (d > bd) { bd = d; bp = p; } }
    cs.push(bp.slice());
  }
  for (let it = 0; it < 15; it++) {
    const acc = cs.map(() => [0, 0, 0]);
    for (const p of pts) {
      let bi = 0, bd = Infinity;
      cs.forEach((c, i) => { const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2; if (d < bd) { bd = d; bi = i; } });
      acc[bi][0] += p[0]; acc[bi][1] += p[1]; acc[bi][2]++;
    }
    acc.forEach((a, i) => { if (a[2]) cs[i] = [a[0] / a[2], a[1] / a[2]]; });
  }
  return cs;
}

// lokaal gemiddelde via integraalbeeld
// lokaal gemiddelde via integraalbeeld, alleen over pixels van dezelfde zone (zwart / karton)
function boxMean(g, zone, w, h, r, x0, y0, x1, y1, clip) {
  const W = x1 - x0 + 1, H = y1 - y0 + 1, S = W + 1;
  const I = [null, new Float64Array(S * (H + 1)), new Float64Array(S * (H + 1))];
  const C = [null, new Float64Array(S * (H + 1)), new Float64Array(S * (H + 1))];
  for (let z = 1; z <= 2; z++) {
    const Iz = I[z], Cz = C[z];
    for (let y = 0; y < H; y++) {
      let s = 0, c = 0;
      for (let x = 0; x < W; x++) {
        const i = (y + y0) * w + x + x0;
        if (zone[i] === z) { s += Math.min(clip[z][1], Math.max(clip[z][0], g[i])); c++; }
        Iz[(y + 1) * S + x + 1] = Iz[y * S + x + 1] + s; Cz[(y + 1) * S + x + 1] = Cz[y * S + x + 1] + c;
      }
    }
  }
  return (x, y, z) => {
    const ax = Math.max(0, x - x0 - r), bx = Math.min(W, x - x0 + r + 1), ay = Math.max(0, y - y0 - r), by = Math.min(H, y - y0 + r + 1);
    const q = A => A[by * S + bx] - A[ay * S + bx] - A[by * S + ax] + A[ay * S + ax];
    const c = q(C[z]);
    return c > 0 ? q(I[z]) / c : -1;
  };
}

function findHoles(img, geom, t, calMm, phase = 0, expected = 10) {
  const { width: w, height: h } = img, { g, m: mn, M: mx3 } = grayOf(img);
  const U = unitMm(t), pxPerMm = geom.rPx / U, holeR = Math.max(2, calMm / 2 * pxPerMm);
  const oval = t.kind === 'oval';
  const inBlack = oval ? () => true : (x, y) => Math.hypot(x, y) < U;
  const inSearch = oval ? (x, y) => Math.abs(x) < t.w / 2 - 1 && Math.abs(y) < t.h / 2 - 1 && ovalDistance(t, 5, x, y) < 12 : (x, y) => Math.hypot(x, y) < outerR(t) + calMm / 2;
  const mmOf = (px, py) => { const [u, v] = geom.toU(px, py); return [u * U, v * U]; };
  const pxOf = (x, y) => geom.toPx(x / U, y / U);
  // referenties: zwart (Lb) en karton/rand (Lp, Wp = min-kanaal)
  const blk = [], pap = [], papM = [], papS = [];
  for (let k = 0; k < 720; k++) {
    const th = k * Math.PI / 360, f = ((k * 7) % 10) / 10;
    let bx, by, qx, qy;
    if (oval) {
      bx = Math.cos(th) * t.w * 0.45 * f; by = Math.sin(th) * t.h * 0.45 * f;
      const s = 1 / Math.max(Math.abs(Math.cos(th)) / (t.w / 2), Math.abs(Math.sin(th)) / (t.h / 2)), e = 3 + 4 * ((k * 3) % 10) / 10;
      qx = Math.cos(th) * s + Math.sign(Math.cos(th)) * e * (Math.abs(Math.cos(th)) > 0.5); qy = Math.sin(th) * s + Math.sign(Math.sin(th)) * e * (Math.abs(Math.sin(th)) > 0.5);
    } else {
      const rb = (0.3 + 0.6 * f) * U, rp = U + (outerR(t) - U) * (0.15 + 0.7 * ((k * 3) % 10) / 10) + (outerR(t) <= U ? 4 : 0);
      bx = rb * Math.cos(th); by = rb * Math.sin(th); qx = rp * Math.cos(th); qy = rp * Math.sin(th);
    }
    let [x, y] = pxOf(bx, by), v = bilinear(g, w, h, x, y); if (v >= 0) blk.push(v);
    [x, y] = pxOf(qx, qy); v = bilinear(g, w, h, x, y); if (v >= 0) { pap.push(v); const a = bilinear(mn, w, h, x, y), bm = bilinear(mx3, w, h, x, y); papM.push(a); papS.push((bm - a) / Math.max(1, bm)); }
  }
  const Lb = median(blk), Lp = pap.length ? median(pap) : 200, Wp = papM.length ? median(papM) : 190;
  const satP = papS.length ? median(papS) : 0.15;
  const dW = Math.max(14, (255 - Wp) * 0.4);
  const lightBlack = Wp < 215 ? Wp + dW : Lb + 0.6 * (Wp - Lb), lightPaper = Wp + dW;
  // zoekgebied
  const E = oval ? [t.w / 2, t.h / 2] : [outerR(t) + 2, outerR(t) + 2];
  const cs = [[-E[0], -E[1]], [E[0], -E[1]], [-E[0], E[1]], [E[0], E[1]]].map(([x, y]) => pxOf(x, y));
  const x0 = Math.max(0, Math.floor(Math.min(...cs.map(c => c[0])))), x1 = Math.min(w - 1, Math.ceil(Math.max(...cs.map(c => c[0]))));
  const y0 = Math.max(0, Math.floor(Math.min(...cs.map(c => c[1])))), y1 = Math.min(h - 1, Math.ceil(Math.max(...cs.map(c => c[1]))));
  const zone = new Uint8Array(w * h), edgeBand = oval ? 0 : Math.max(2, U * 0.02); // smalle band rond de rand van het zwart overslaan
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const [mx, my] = mmOf(x, y);
    if (!inSearch(mx, my) || (!oval && Math.abs(Math.hypot(mx, my) - U) < edgeBand)) continue;
    zone[y * w + x] = inBlack(mx, my) ? 1 : 2;
  }
  const bg = boxMean(g, zone, w, h, Math.round(holeR * 3), x0, y0, x1, y1, [null, [Lb * 0.45, Lb * 1.3 + 10], [Lp * 0.7, 255]]); // cijfers en gaten tellen niet mee in de achtergrond
  const spots = digitSpots(t).map(s => ({ ...s, x: s.x * Math.cos(phase) - s.y * Math.sin(phase), y: s.x * Math.sin(phase) + s.y * Math.cos(phase) }));
  const inDigit = (x, y) => spots.some(s => Math.abs(s.x - x) < s.sz * 0.6 && Math.abs(s.y - y) < s.sz * 0.6);
  const lineTol = Math.max(0.8, 1.5 / pxPerMm); // witte zonelijnen in het zwart niet als licht gat zien
  const onLine = oval ? (x, y) => { for (let f = 1; f <= 5; f++) if (Math.abs(ovalDistance(t, f, x, y)) < lineTol) return true; return false; }
    : (x, y) => { const r = Math.hypot(x, y); for (const d of t.d) if (Math.abs(r - d / 2) < lineTol) return true; return false; };
  const mL = new Uint8Array(w * h), mS = new Uint8Array(w * h), mD = new Uint8Array(w * h), mX = new Uint8Array(w * h);
  const lightMid = Lb + 0.45 * (Wp - Lb);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x, z = zone[i];
    if (!z) continue;
    const b = bg(x, y, z);
    if (z === 1) {
      mD[i] = g[i] < b - Math.max(22, 0.28 * b) ? 1 : 0;
      if (mn[i] > lightMid && !(oval && mn[i] <= lightBlack && onLine(...mmOf(x, y)))) {
        mL[i] = 1;
        mS[i] = mn[i] > lightBlack ? 1 : 0;
      }
    } else if (Math.abs(b - Lp) < Lp * 0.15) { // alleen waar de omgeving op karton lijkt
      mL[i] = mS[i] = mn[i] > lightPaper ? 1 : 0;
      mD[i] = g[i] < b * 0.6 ? 1 : 0;
    }
    // gemengd: donkere kern met lichte gescheurde rand (kogelgat met rafels)
    if (mD[i]) mX[i] = 1;
    else if (mL[i]) { const [mx, my] = mmOf(x, y); if (!inDigit(mx, my)) mX[i] = 1; }
  }
  const oR = Math.max(1, Math.round(holeR * 0.3));
  const unit = Math.PI * (holeR * 0.85) ** 2;
  const cands = [];
  const cR = Math.max(1, Math.round(holeR * 0.2));
  const cX = Math.max(1, Math.round(holeR * 0.3));
  for (const [mask, light] of [[opening(closing(mL, w, h, cR), w, h, oR), true], [opening(closing(mD, w, h, cR), w, h, oR), false], [opening(closing(mX, w, h, cX), w, h, oR), null]]) {
    for (const c of components(mask, w, h, Math.max(4, unit * 0.25))) {
      const n = c.px.length / unit;
      const bw = c.maxx - c.minx + 1, bh = c.maxy - c.miny + 1, asp = Math.max(bw, bh) / Math.min(bw, bh);
      if (n > 10) continue; // grote vlek (schaduw, tape)
      if (n < 1.3 && asp > 2.2) continue; // lijnstuk
      const pts = c.px.map(p => { const x = p % w; return [x, (p - x) / w]; });
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      const [mx, my] = mmOf(cx, cy);
      const textLight = oval || inBlack(mx, my);
      if (oval && n < 0.6 && onLine(mx, my)) continue; // stukje ringlijn (of de donkere rand die de camera ernaast maakt)
      if (light === null) { // gemengd: moet een donkere kern én een lichte rand hebben
        const df = c.px.reduce((a, p) => a + mD[p], 0) / c.px.length, lf = c.px.reduce((a, p) => a + mL[p], 0) / c.px.length;
        if (df < 0.04 || lf < 0.1) continue;
      }
      if (light !== true && !inBlack(mx, my)) { // donkere vlek op karton: rondom moet karton (of zwart) zijn
        let ok = 0;
        for (let a = 0; a < 16; a++) {
          const px = Math.round(cx + Math.cos(a * Math.PI / 8) * (Math.max(bw, bh) / 2 + holeR)), py = Math.round(cy + Math.sin(a * Math.PI / 8) * (Math.max(bw, bh) / 2 + holeR));
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const q = py * w + px; if (zone[q] === 1 || Math.abs(g[q] - Lp) < Lp * 0.2) ok++;
        }
        if (ok < 12) continue;
      }
      const digit = light === textLight && inDigit(mx, my);
      const strong = light ? c.px.reduce((a, p) => a + mS[p], 0) / c.px.length : 1;
      if (light === true) { // gekleurd (crème) = bedrukking, geen gat
        const sat = c.px.reduce((a, p) => a + (mx3[p] - mn[p]) / Math.max(1, mx3[p]), 0) / c.px.length;
        if (sat > Math.max(0.08, satP * 0.6)) continue;
      }
      if (digit && (strong < 0.3 || n < 0.75)) continue; // licht ringcijfer
      if (light && strong < 0.3 && n < 0.22) continue;
      cands.push({ pts, n, cx, cy, light, digit, asp, strong });
    }
  }
  // overheersende kleur van de gaten in het zwart bepalen; de andere kleur is verdacht (logo, schaduw, glans)
  const inB = cands.filter(c => !c.digit && (!c.light || c.strong >= 0.3) && inBlack(...mmOf(c.cx, c.cy)));
  const nl = inB.filter(c => c.light === true).length, nd = inB.length - nl;
  const domLight = nl >= Math.max(3, nd * 2) ? true : nd >= Math.max(3, nl * 2) ? false : null;
  for (const c of cands) c.odd = domLight !== null && c.light !== null && c.light !== domLight;
  if (domLight === false) for (let i = cands.length - 1; i >= 0; i--) if (cands[i].light && cands[i].digit) cands.splice(i, 1);
  // genoeg duidelijke gaten? dan twijfelachtige lichte vlekken (cijfers, glans) negeren
  const clear = cands.filter(c => !c.digit && (!c.light || c.strong >= 0.3)).reduce((a, c) => a + Math.max(1, Math.round(c.n)), 0);
  if (clear >= expected * 0.7) for (let i = cands.length - 1; i >= 0; i--) if (cands[i].light && cands[i].strong < 0.3) cands.splice(i, 1);
  // dezelfde plek in beide polariteiten: grootste houden
  cands.sort((a, b) => b.n - a.n);
  const keep = [];
  for (const c of cands) if (!keep.some(k => Math.hypot(k.cx - c.cx, k.cy - c.cy) < holeR * 1.6)) keep.push(c);
  // werkelijke grootte van één gat schatten uit losse gaten (gescheurd papier is vaak groter dan het kaliber)
  const singles = keep.filter(c => c.n > 0.6 && c.n < 2.2 && c.asp < 1.5).map(c => c.n);
  const one = singles.length >= 3 ? Math.min(1.8, Math.max(0.8, median(singles))) : 1;
  for (const c of keep) c.n /= one;
  const shots = [];
  for (const c of keep) {
    const k = Math.max(1, Math.round(c.n));
    const centers = k === 1 ? [[c.cx, c.cy]] : kmeans(c.pts, Math.min(k, 6));
    let conf = Math.max(0, 1 - Math.abs(c.n - k) * 1.6);
    if (k > 1) conf *= 0.75;
    if (c.n < 0.5) conf *= 0.5;
    if (c.digit) conf *= 0.3;
    if (c.strong < 0.3) conf *= 0.8;
    if (c.odd) conf *= 0.5;
    for (const [px, py] of centers) {
      const [x, y] = mmOf(px, py);
      if (!oval && !inBlack(x, y)) conf *= 0.92;
      shots.push({ x, y, conf, merged: k > 1, area: c.n, digit: c.digit });
    }
  }
  return { shots, refs: { Lb, Lp, Wp } };
}

// Kaart met 5 visuelen (KKK / KKG 12 meter). Elk visueel krijgt een eigen ellips (perspectief) en wordt apart doorzocht.
// De schoten komen terug in kaartcoördinaten (mm), met de visuelen op hun vaste plek; de kaart mag gedraaid zijn.
function injections(n, k) { // alle manieren om k gevonden visuelen aan n vaste plekken te koppelen
  const out = [];
  const rec = (acc, used) => {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (let j = 0; j < n; j++) if (!used[j]) { used[j] = 1; acc.push(j); rec(acc, used); acc.pop(); used[j] = 0; }
  };
  rec([], []);
  return out;
}

// gelijkvormigheidstransformatie (schaal + draaiing + verschuiving) van vaste plekken N naar gevonden punten P, als complex getal
function similarity(N, P) {
  const k = N.length;
  const mn = [N.reduce((a, n) => a + n[0], 0) / k, N.reduce((a, n) => a + n[1], 0) / k];
  const mp = [P.reduce((a, p) => a + p[0], 0) / k, P.reduce((a, p) => a + p[1], 0) / k];
  let re = 0, im = 0, nn = 0;
  for (let i = 0; i < k; i++) {
    const nx = N[i][0] - mn[0], ny = N[i][1] - mn[1], px = P[i][0] - mp[0], py = P[i][1] - mp[1];
    re += nx * px + ny * py; im += nx * py - ny * px; nn += nx * nx + ny * ny;
  }
  const ar = re / nn, ai = im / nn;
  let res = 0;
  for (let i = 0; i < k; i++) {
    const nx = N[i][0] - mn[0], ny = N[i][1] - mn[1], px = P[i][0] - mp[0], py = P[i][1] - mp[1];
    const ex = ar * nx - ai * ny - px, ey = ai * nx + ar * ny - py;
    res += ex * ex + ey * ey;
  }
  return { scale: Math.hypot(ar, ai), phi: Math.atan2(ai, ar), res, nn };
}

function analyzeMulti(img, g, shapes, main, mainGeom, target, cal, per, ranking, confident, progress) {
  const { width: w, height: h } = img;
  const cluster = shapes.filter(s => s.kind === 'round' && s.n > main.n * 0.6 && s.n < main.n * 1.6).slice(0, 5);
  if (cluster.length < 3) return null; // te weinig visuelen: gewone enkele schijf
  const U = unitMm(target), nominal = bullsOf(target);
  const geoms = cluster.map(s => refineEllipse(g, w, h, s.pts, s.t));
  const centres = geoms.map(gm => [gm.cx, gm.cy]);
  const expScale = mainGeom.rPx / U;
  // beste koppeling aan de vaste plekken: kleinste restfout, schaal moet kloppen met de maat van de visuelen
  let best = null;
  for (const inj of injections(nominal.length, cluster.length)) {
    const fit = similarity(inj.map(j => nominal[j]), centres);
    const cost = fit.res + fit.nn * (fit.scale - expScale) ** 2 * 2;
    if (!best || cost < best.cost) best = { inj, fit, cost };
  }
  const { inj, fit } = best;
  const cs = Math.cos(fit.phi), sn = Math.sin(fit.phi);
  const raw = [], mult = [], info = {};
  cluster.forEach((s, i) => {
    progress(`Kogelgaten zoeken (visueel ${i + 1} van ${cluster.length})…`, 0.5 + 0.4 * i / cluster.length);
    const gm = geoms[i], b = nominal[inj[i]];
    const phase = digitPhase(g, w, h, gm, target);
    const { shots } = findHoles(img, gm, target, cal, phase, per);
    for (const sh of shots) { // beeldmm -> kaart-mm: terugdraaien met -phi
      const x = sh.x * cs + sh.y * sn, y = sh.y * cs - sh.x * sn;
      raw.push({ ...sh, x: b[0] + x, y: b[1] + y, sh: 0 });
    }
    // lineaire afbeelding pixel -> kaart-mm voor de fotoweergave
    const [m0, m1, m2] = gm.M;
    const A = [U * (cs * m0 + sn * m1), U * (cs * m1 + sn * m2), U * (-sn * m0 + cs * m1), U * (-sn * m1 + cs * m2)];
    mult.push({ cx: gm.cx, cy: gm.cy, A, ox: b[0], oy: b[1] });
  });
  const shots = finalizeShots(raw, target, cal, per, info);
  const geom = { multi: mult, U };
  return {
    ok: true, kind: 'round', target: target.id, geom, sheets: [{ geom, canvas: null }],
    ranking: ranking.map(r => ({ id: r.t.id, score: Math.round(r.score * 100) / 100 })),
    targetConfident: confident, shots, width: w, height: h, dropped: info.dropped, visuals: cluster.length,
  };
}

const pick = (targets, id) => targets.find(t => t.id === id);

export async function analyze(img, opts = {}, progress = () => {}) {
  const all = opts.targets || TARGETS;
  const { width: w, height: h } = img;
  const cal = opts.calMm || 5.6;
  progress('Beeld voorbereiden…', 0.1); await tick();
  const { g } = grayOf(img);
  progress('Richtvlak zoeken…', 0.25); await tick();
  const { shapes, t: thr } = findShapes(img, g);
  const forced = opts.forceTarget && pick(all, opts.forceTarget);
  let main = shapes[0];
  if (forced) main = shapes.find(s => s.kind === (forced.kind === 'oval' ? 'rect' : 'round')) || main;
  if (!main) return { ok: false, error: 'Het zwarte richtvlak is niet gevonden. Fotografeer de hele kaart recht van voren, met de kaart vullend in beeld en een rand eromheen.' };

  if (main.kind === 'round') {
    const geom = refineEllipse(g, w, h, main.pts, main.t || thr);
    progress('Kaart herkennen…', 0.45); await tick();
    const auto = all.filter(t => t.kind !== 'oval' && !t.noAuto && t.black);
    const rMax = Math.min(3.2, Math.max(...auto.map(t => outerR(t) / unitMm(t))) + 0.1);
    const rp = radialProfile(g, w, h, geom, rMax);
    const ranking = classify(ringResponse(rp), rp.dr, auto, opts.prefer || []);
    let target = ranking[0].t;
    const confident = ranking[0].score > 1 && (ranking.length < 2 || ranking[0].score - ranking[1].score > 0.4);
    if (forced && forced.kind !== 'oval') target = forced;
    progress('Kogelgaten zoeken…', 0.7); await tick();
    const phase = digitPhase(g, w, h, geom, target);
    const per = opts.perSheet || opts.expected || 10;
    const { shots: raw, refs } = findHoles(img, geom, target, cal, phase, per);
    progress('Score berekenen…', 0.9); await tick();
    if (target.bulls) { // kaart met 5 visuelen
      const multi = analyzeMulti(img, g, shapes, main, geom, target, cal, per, ranking, confident, progress);
      if (multi) return multi;
    }
    const info = {};
    const shots = finalizeShots(raw.map(s => ({ ...s, sh: 0 })), target, cal, per, info);
    const gm = { cx: geom.cx, cy: geom.cy, M: geom.M, U: unitMm(target) };
    return {
      ok: true, kind: 'round', target: target.id, geom: gm, sheets: [{ geom: gm, canvas: null }], dropped: info.dropped,
      ranking: ranking.map(r => ({ id: r.t.id, score: Math.round(r.score * 100) / 100 })),
      targetConfident: confident, shots, refs, width: w, height: h,
    };
  }

  // rechthoekige kaart(en): Militair Pistool / Service Pistol
  progress('Kaart herkennen…', 0.4); await tick();
  let quads = shapes.filter(s => s.kind === 'rect').slice(0, 5).map(r => {
    const q = refineQuadRays(g, w, h, refineQuad(r, w)) || refineQuad(r, w);
    const L = i => Math.hypot(q[(i + 1) % 4][0] - q[i][0], q[(i + 1) % 4][1] - q[i][1]);
    const horiz = (L(0) + L(2)) / 2, vert = (L(1) + L(3)) / 2;
    const ctr = q.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4], [0, 0]);
    return { q, landscape: horiz > vert, ratio: Math.max(horiz, vert) / Math.min(horiz, vert), long: Math.max(horiz, vert), area: quadArea(q), ctr };
  }).filter(o => o.ratio > 1.3 && o.ratio < 1.95);
  // dubbele (zelfde kaart via andere drempel) weg, alleen kaarten van vergelijkbare grootte
  quads.sort((a, b) => b.area - a.area);
  quads = quads.filter((o, i) => !quads.slice(0, i).some(p => Math.hypot(p.ctr[0] - o.ctr[0], p.ctr[1] - o.ctr[1]) < Math.sqrt(p.area) * 0.3));
  if (quads.length) quads = quads.filter(o => o.area > quads[0].area * 0.5).slice(0, 3);
  quads.sort((a, b) => Math.abs(a.ctr[0] - b.ctr[0]) > Math.abs(a.ctr[1] - b.ctr[1]) ? a.ctr[0] - b.ctr[0] : a.ctr[1] - b.ctr[1]);
  if (!quads.length) return { ok: false, error: 'De kaart is niet goed te herkennen. Fotografeer de hele kaart recht van voren, met de witte rand rondom zichtbaar.' };
  const ovals = all.filter(t => t.kind === 'oval');
  const ratio = median(quads.map(q => q.ratio));
  const ranking = ovals.map(t => ({ t, d: Math.abs(Math.log(ratio) - Math.log(t.h / t.w)) })).sort((a, b) => a.d - b.d);
  let target = ranking[0].t;
  const confident = ranking.length < 2 || ranking[1].d - ranking[0].d > 0.06;
  if (forced && forced.kind === 'oval') target = forced;
  const sheets = [], raw = [], info = {};
  const per = opts.perSheet || Math.round((opts.expected || 10) / quads.length);
  for (let si = 0; si < quads.length; si++) {
    progress(`Kogelgaten zoeken${quads.length > 1 ? ` (schijf ${si + 1})` : ''}…`, 0.5 + 0.4 * si / quads.length); await tick();
    const { q, landscape, long } = quads[si];
    const [tl, tr, br, bl] = q, hw = target.w / 2, hh = target.h / 2;
    const src = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    const dst = landscape ? [bl, tl, tr, br] : [tl, tr, br, bl];
    const H = homography(src, dst);
    if (!H) continue;
    const sc = Math.max(2, Math.min(2.5, long / target.h * 1.2)), margin = 14;
    const rc = rectify(img, H, target, sc, margin);
    const fit = refineOval(rc.img, sc, target);
    const U = unitMm(target);
    const geom = makeGeom(rc.canvas.width / 2 + fit.dx * sc, rc.canvas.height / 2 + fit.dy * sc, [1 / (sc * fit.s * U), 0, 1 / (sc * fit.sy * U)]);
    const { shots } = findHoles(rc.img, geom, target, cal, 0, per);
    raw.push(...finalizeShots(shots.map(s => ({ ...s, sh: sheets.length })), target, cal, per, info));
    sheets.push({ geom: { cx: geom.cx, cy: geom.cy, M: geom.M, U }, canvas: rc.canvas, fit });
  }
  if (!sheets.length) return { ok: false, error: 'De kaart kon niet worden rechtgetrokken.' };
  progress('Score berekenen…', 0.92); await tick();
  const shots = raw;
  return {
    ok: true, kind: 'oval', target: target.id, geom: sheets[0].geom, sheets,
    ranking: ranking.map(r => ({ id: r.t.id, score: Math.round((1 - r.d) * 100) / 100 })),
    targetConfident: confident, shots, width: w, height: h, dropped: info.dropped,
  };
}

// Nooit meer gaten markeren dan er schoten op de kaart mogen: de meest betrouwbare blijven over.
// info.dropped telt de genegeerde kandidaten.
export function finalizeShots(raw, t, cal, expected, info = {}) {
  const sorted = [...raw].sort((a, b) => b.conf - a.conf);
  const keep = sorted.slice(0, Math.max(1, expected));
  info.dropped = (info.dropped || 0) + sorted.slice(keep.length).filter(x => x.conf >= 0.5 && !x.digit).length;
  return keep.map(s => {
    const reasons = [];
    if (s.digit) reasons.push('mogelijk een ringcijfer');
    else if (s.conf < 0.55) reasons.push(s.merged ? 'overlappende gaten' : 'onduidelijk gat');
    if (borderDistance(t, s.x, s.y, cal) < borderTol(t)) reasons.push('op de lijn');
    return { x: s.x, y: s.y, sh: s.sh || 0, doubt: reasons.length ? reasons.join(', ') : '', src: 'auto', ...scoreShot(t, s.x, s.y, cal) };
  });
}
