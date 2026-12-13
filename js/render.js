// Tekenen van schijf, schoten, foto en groepsstatistiek in mm-coördinaten.
import { ringDia, lowRing, blackR, unitMm, extent, groupStats } from './targets.js';

// view: {s: px per mm, ox, oy} (css pixels); scherm = mm*s + o
export function drawScene(ctx, W, H, view, o) {
  const { target: t, photo, geom, showPhoto, selected = -1, cal = 5.6, mono, mpi = true, sheet = null } = o;
  const all = o.shots || [], vis = i => sheet == null || (all[i].sh || 0) === sheet;
  const shots = all.filter((_, i) => vis(i));
  const dpr = ctx.canvas.width / W;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = mono ? '#e9e9e9' : '#f8e7c2';
  ctx.fillRect(0, 0, W, H);
  if (showPhoto && photo && geom) {
    const [m0, m1, m2] = geom.M, k = view.s * (geom.U || unitMm(t));
    const a = k * m0, b = k * m1, d = k * m2;
    ctx.setTransform(dpr * a, dpr * b, dpr * b, dpr * d, dpr * (view.ox - (a * geom.cx + b * geom.cy)), dpr * (view.oy - (b * geom.cx + d * geom.cy)));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  } else drawTarget(ctx, t, view, mono);
  // schoten
  all.forEach((sh, i) => {
    if (!vis(i)) return;
    const x = view.ox + sh.x * view.s, y = view.oy + sh.y * view.s, r = Math.max(4, cal / 2 * view.s);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    const col = sh.doubt ? '#ff9800' : (mono ? '#d8342a' : '#1f5fe0');
    if (showPhoto) { ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.stroke(); }
    else { ctx.fillStyle = mono ? '#d8342acc' : col; ctx.fill(); if (sh.doubt) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); } }
    if (i === selected) { ctx.lineWidth = 3; ctx.strokeStyle = '#00e5ff'; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke(); }
    if (o.labels && r > 6) {
      ctx.fillStyle = '#fff'; ctx.font = `600 ${Math.min(14, r)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (!showPhoto) ctx.fillText(String(i + 1), x, y + 0.5);
    }
  });
  if (mpi && shots.length > 1 && !showPhoto) {
    const g = groupStats(shots);
    const x = view.ox + g.mx * view.s, y = view.oy + g.my * view.s;
    ctx.strokeStyle = '#e0201b'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, g.meanR * view.s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.lineTo(x + 7, y); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke();
  }
}

export function drawTarget(ctx, t, view, mono) {
  if (t.kind === 'oval') return drawOval(ctx, t, view, mono);
  const { s, ox, oy } = view, br = blackR(t) * s, low = lowRing(t);
  if (t.black > 0) { ctx.fillStyle = '#26221f'; ctx.beginPath(); ctx.arc(ox, oy, br, 0, Math.PI * 2); ctx.fill(); }
  ctx.lineWidth = Math.max(0.8, Math.min(1.6, 0.2 * s));
  for (let k = low; k <= 10; k++) {
    const r = ringDia(t, k) / 2 * s, inBlack = t.black > 0 && r < br - 0.5;
    ctx.strokeStyle = inBlack ? (mono ? '#fff' : '#f3e2bd') : '#2a2420';
    ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.stroke();
  }
  if (t.inner > 0) {
    ctx.setLineDash([2, 2]); ctx.strokeStyle = t.black > 0 ? '#f3e2bd' : '#2a2420';
    ctx.beginPath(); ctx.arc(ox, oy, t.inner / 2 * s, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  // ringnummers op de assen
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let k = low; k <= 9; k++) {
    const a = ringDia(t, k) / 2, b = ringDia(t, k + 1) / 2, fs = Math.min(18, (a - b) * s * 0.45);
    if (fs < 7) continue;
    const rm = (a + b) / 2 * s;
    ctx.font = `600 ${fs}px system-ui`;
    ctx.fillStyle = t.black > 0 && rm < br ? '#f3e2bd' : '#2a2420';
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.fillText(String(k), ox + dx * rm, oy + dy * rm);
  }
}

// ovale (stadion) zones op een zwart rechthoekig vlak (Militair Pistool / Service Pistol)
function stadium(ctx, t, f, view) {
  const { s, ox, oy } = view, r = t.r0 * f * s, c = t.c0 * f * s;
  ctx.beginPath();
  ctx.arc(ox, oy - c, r, Math.PI, 0);
  ctx.lineTo(ox + r, oy + c);
  ctx.arc(ox, oy + c, r, 0, Math.PI);
  ctx.closePath();
}
function drawOval(ctx, t, view, mono) {
  const { s, ox, oy } = view;
  ctx.fillStyle = '#1e1c1b';
  ctx.fillRect(ox - t.w / 2 * s, oy - t.h / 2 * s, t.w * s, t.h * s);
  ctx.strokeStyle = mono ? '#fff' : '#f3e2bd';
  ctx.lineWidth = Math.max(0.8, Math.min(2, 0.5 * s));
  for (let f = 1; f <= 5; f++) { stadium(ctx, t, f, view); ctx.stroke(); }
  const fs = Math.min(22, t.r0 * s * 0.5);
  if (fs >= 7) {
    ctx.font = `600 ${fs}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = mono ? '#fff' : '#f3e2bd';
    for (let f = 1; f <= 4; f++) {
      const rm = t.r0 * (f + 0.5) * s, cy = t.c0 * (f + 0.5) * s;
      if (rm < t.w / 2 * s - fs * 0.6) { ctx.fillText(String(10 - f), ox + rm, oy); ctx.fillText(String(10 - f), ox - rm, oy); }
      ctx.fillText(String(10 - f), ox, oy - cy - rm); ctx.fillText(String(10 - f), ox, oy + cy + rm);
    }
    ctx.fillText('10', ox, oy);
  }
}

// standaard aanzicht: hele schijf in beeld
export function fitView(t, W, H, pad = 8) {
  const { hw, hh } = extent(t);
  const s = Math.min((W / 2 - pad) / hw, (H / 2 - pad) / hh);
  return { s, ox: W / 2, oy: H / 2 };
}

const thumbCache = new Map();
export function targetThumb(t, size = 168) {
  const key = t.id + JSON.stringify([t.d, t.black, t.w, t.h]) + size;
  if (thumbCache.has(key)) return thumbCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8e7c2'; ctx.fillRect(0, 0, size, size);
  drawTarget(ctx, t, fitView(t, size, size, 4));
  const url = c.toDataURL();
  thumbCache.set(key, url);
  return url;
}
