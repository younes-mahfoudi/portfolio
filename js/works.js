// The casts, and what the projector draws on them.
// Each work: { group, center, paint(g, S, t, P), act(), animate(t, dt) }
// P(x, y, z) gives the pixel of the projected image that lands on this point of the cast: real projection mapping.
import * as THREE from "three";
import { plaster, HW, zc, ROOMS, breath, reducedMotion } from "./museum.js";
import { VEIL } from "../data/veil.js";
import { VOICES } from "../data/voices.js";
import { FILMS } from "../data/films.js";
import { lang, text } from "./strings.js";

const VOICE = VOICES[lang], TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
export const polygon = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
export function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
export const extrude = (s, depth, b = 0.02, seg = 3) => new THREE.ExtrudeGeometry(s, { depth, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 20 });
function mountOnWall(i) {
  const g = new THREE.Group(), c = ROOMS[i].side;
  if (c) { g.position.set(c * HW, 0, zc(i)); g.rotation.y = c < 0 ? Math.PI / 2 : -Math.PI / 2; } else g.position.set(0, 0, zc(i));
  return g;
}
// Normals of a grid surface, from the differences between neighbors: ten times faster than computeVertexNormals
export function gridNormals(geo, rows, cols, dir = 1) {
  const p = geo.attributes.position.array, q = geo.attributes.normal, n = q.array;
  for (let l = 0; l < rows; l++) { const h = (l ? l - 1 : 0) * cols, b = (l < rows - 1 ? l + 1 : l) * cols; for (let c = 0; c < cols; c++) {
    const g = 3 * (l * cols + (c ? c - 1 : 0)), d = 3 * (l * cols + (c < cols - 1 ? c + 1 : c)), u = 3 * (h + c), v = 3 * (b + c), ax = p[d] - p[g], ay = p[d + 1] - p[g + 1], az = p[d + 2] - p[g + 2], bx = p[u] - p[v], by = p[u + 1] - p[v + 1], bz = p[u + 2] - p[v + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, k = dir / (Math.sqrt(x * x + y * y + z * z) || 1), e = 3 * (l * cols + c); n[e] = x * k; n[e + 1] = y * k; n[e + 2] = z * k;
  } }
  q.needsUpdate = true;
}
export const plinth = (w, h, d, mat, z) => mesh(extrude(roundedRect(w, h, 0.01), d, 0.015, 2), mat, 0, h / 2, z - d / 2);

// Traces a 3D outline in the projected image
export function trace(g, P, pts, z) { g.beginPath(); pts.forEach(([x, y], k) => { const [a, b] = P(x, y, z); k ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); }
// Metric frame laid on a plane of the cast, to write on it
export function onPlane(g, P, x, y, z, fn) {
  const a = P(x, y, z), b = P(x + 1, y, z), c = P(x, y - 1, z);
  g.save(); g.transform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 100, (c[1] - a[1]) / 100, a[0], a[1]); fn(); g.restore();
}
export const setFont = (g, px, f = "Federo") => (g.font = `${f === "Federo" ? 400 : 700} ${px}px ${f}, serif`);

/* 1. Projection Studio: the flower panel that ships with the tool as an example */
export function flowerPanel() {
  const i = 1, group = mountOnWall(i), mat = plaster(i), k = 2.55 / 1540, cy = 1.83, C = [500, 590];
  const L = ([u, v]) => [(u - 500) * k, cy - (v - 770) * k];
  const petal = (o, deg, a0, a1, hw) => {
    const a = (deg / 360) * TAU, c = cos(a), s = sin(a), r = [], at = (u, d) => { const q = a0 + (a1 - a0) * u, w = d * hw * sin(Math.PI * u ** 1.35) ** 0.8; return [o[0] + c * q - s * w, o[1] + s * q + c * w]; };
    for (let n = 0; n <= 16; n++) r.push(at(n / 16, 1)); for (let n = 15; n > 0; n--) r.push(at(n / 16, -1)); return r.map(L);
  };
  const disc = (x, y, r) => Array.from({ length: 24 }, (_, n) => L([x + r * cos((n / 24) * TAU), y + r * sin((n / 24) * TAU)]));
  const box = (x, y) => [[x, y], [1000 - x, y], [1000 - x, 1540 - y], [x, 1540 - y]].map(L);
  const F = [];
  for (let n = 0; n < 10; n++) F.push({ r: petal(C, n * 36 - 90, 78, n % 2 ? 262 : 292, n % 2 ? 46 : 56), c: n % 2 ? [255, 150, 0] : [255, 26, 8], n, z: 0.15 });
  F.push({ r: disc(...C, 25), c: [30, 110, 255], n: 10, z: 0.2 });
  for (let n = 0; n < 8; n++) F.push({ r: disc(C[0] + 53 * cos((n / 8) * TAU), C[1] + 53 * sin((n / 8) * TAU), 13), c: [70, 200, 255], n: 11 + n, z: 0.17 });
  F.push({ r: [[492, 900], [508, 900], [511, 1010], [516, 1120], [526, 1238], [506, 1238], [498, 1120], [494, 1010]].map(L), c: [20, 170, 70], n: 19, z: 0.13 });
  F.push({ r: petal([524, 1100], -34, 8, 230, 44), c: [30, 210, 60], n: 20, z: 0.15 }, { r: petal([484, 1150], -146, 8, 230, 44), c: [30, 210, 60], n: 21, z: 0.15 });
  const frame = polygon(box(0, 0)); frame.holes.push(new THREE.Path(box(62, 62).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  group.add(mesh(extrude(frame, 0.2, 0.03), mat), mesh(extrude(polygon(box(50, 50)), 0.05, 0.005, 1), mat), mesh(extrude(polygon(box(178, 236)), 0.045, 0.012), mat, 0, 0, 0.05));
  for (const f of F) group.add(mesh(extrude(polygon(f.r), f.z - 0.12, 0.022, 4), mat, 0, 0, 0.085));
  const names = text.moods; let a = 0;
  return {
    group, center: [0, cy, 0], lamp: [0.45, 1.95, 7.75, 0.258], fixed: true, fov: 34, status: () => names[a], act() { a = (a + 1) % names.length; },
    paint(g, S, t, P) {
      const rgb = (c, q) => `rgb(${c.map((v) => floor(clamp(v * q, 0, 255))).join()})`, neon = a === 2, stained = a === 1;
      trace(g, P, box(-90, -90), 0.02); g.fillStyle = "#10131d"; g.fill();
      trace(g, P, box(0, 0), 0.22); g.fillStyle = neon ? "#30200a" : "#e08a12"; g.fill();
      trace(g, P, box(62, 62), 0.05); g.fillStyle = neon ? "#02040c" : stained ? "#0648d8" : "#082f8a"; g.fill();
      trace(g, P, box(178, 236), 0.1); g.fillStyle = neon ? "#07060a" : stained ? "#3a1690" : "#5b5146"; g.fill();
      const [cx, cy2] = P(...L(C), 0.12), [ex] = P(L([800, 590])[0], L(C)[1], 0.12), R = abs(ex - cx);
      for (const f of F) {
        let q = 1; if (a === 3) q = 0.25 + 0.85 * (0.5 + 0.5 * sin(t * 1.5 - f.n * 0.63)); if (stained) q = 0.85 + 0.25 * sin(t * 1.1 + f.n * 2.4);
        trace(g, P, f.r, f.z);
        if (neon) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = rgb(f.c, 0.5 + 0.5 * smooth(sin(t * 1.7 - f.n * 0.7) + 0.6)); g.lineWidth = S * 0.011; g.shadowColor = rgb(f.c, 1); g.shadowBlur = S * 0.02; g.stroke(); g.restore(); continue; }
        if (a === 0 && f.n < 10) {
          const w = (t * 0.22 + (f.n % 2) * 0.12) % 1, gr = g.createRadialGradient(cx, cy2, R * 0.2, cx, cy2, R * 1.05);
          for (let n = 0; n <= 8; n++) { const u = n / 8, d = abs(((u - w + 1.5) % 1) - 0.5) * 2; gr.addColorStop(u, rgb(f.c, 0.4 + 1.1 * (1 - d) ** 1.6)); }
          g.fillStyle = gr;
        } else g.fillStyle = rgb(f.c, q);
        g.fill(); if (stained) { g.strokeStyle = "#050308"; g.lineWidth = S * 0.007; g.stroke(); }
      }
    },
  };
}

/* 2. CHDK film simulation: a 2005 compact camera under a color chart */
const CHART = "#735244 #c29682 #627a9d #576c43 #8580b1 #67bdaa #d67e2c #505ba6 #c15a63 #5e3c6c #9dbc40 #e0a32e #383d96 #469449 #af363c #e7c71f #bb5695 #0885a1 #f3f3f2 #c8c8c8 #a0a0a0 #7a7a79 #555555 #343434".split(" ");
export function compactCamera(onFilm) {
  const i = 2, group = mountOnWall(i), mat = plaster(i), body = new THREE.Group(); let film = -1, flashAt = -9, t0 = 0, pending = null;
  const cyl = (r, h, x, y, z, r2 = r) => { const m = mesh(new THREE.CylinderGeometry(r2, r, h, 64), mat, x, y, z + h / 2); m.rotation.x = Math.PI / 2; return m; };
  body.add(mesh(extrude(roundedRect(1.86, 1.12, 0.2), 0.44, 0.07, 6), mat, 0, 0, -0.22));
  body.add(mesh(extrude(roundedRect(0.05, 1.0, 0.02), 0.02, 0.008), mat, -0.62, 0, 0.215));
  body.add(cyl(0.47, 0.06, 0.2, -0.04, 0.21), cyl(0.41, 0.16, 0.2, -0.04, 0.25), cyl(0.335, 0.15, 0.2, -0.04, 0.38, 0.325), cyl(0.255, 0.09, 0.2, -0.04, 0.5));
  const ring = mesh(new THREE.TorusGeometry(0.2, 0.035, 20, 64), mat, 0.2, -0.04, 0.595), glass = mesh(new THREE.SphereGeometry(0.21, 40, 20), mat, 0.2, -0.04, 0.475); glass.scale.z = 0.62; body.add(ring, glass);
  body.add(mesh(extrude(roundedRect(0.36, 0.17, 0.03), 0.035, 0.012), mat, -0.31, 0.37, 0.21), mesh(extrude(roundedRect(0.17, 0.115, 0.03), 0.03, 0.01), mat, 0.2, 0.455, 0.2), cyl(0.035, 0.03, -0.02, 0.36, 0.21));
  const shutter = mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.07, 40), mat, -0.56, 0.585, 0), zoomRing = mesh(new THREE.TorusGeometry(0.16, 0.022, 14, 40), mat, -0.56, 0.565, 0); zoomRing.rotation.x = Math.PI / 2; body.add(shutter, zoomRing);
  body.add(mesh(extrude(roundedRect(0.1, 0.34, 0.04), 0.1, 0.02), mat, 0.955, 0.1, -0.05));
  body.position.set(0, 1.62, 0.95); body.rotation.set(-0.05, -0.2, 0.035);
  group.add(body, plinth(1.35, 1.04, 0.8, mat, 0.95));
  return {
    group, center: [0, 1.55, 0.9], lamp: [0.7, 2.3, 5.9, 0.42], fov: 37, status: () => (film < 0 ? text.noFilm : FILMS[film].name), film: () => film,
    act(skipEmpty) { film = film >= FILMS.length - 1 ? (skipEmpty === true ? 0 : -1) : film + 1; if (reducedMotion.matches) return onFilm(film); flashAt = t0; pending = film; },
    animate(t) { t0 = t; if (pending !== null && t - flashAt > 0.09) { onFilm(pending); pending = null; } },
    paint(g, S, t, P) {
      const e = t - flashAt; if (e < 0.09) return; // shutter closed
      const w = 0.54, x0 = -1.62, y0 = 2.78;
      for (let n = 0; n < 24; n++) {
        const x = x0 + (n % 6) * w, y = y0 - floor(n / 6) * w, z = 0.55, m = 0.022;
        trace(g, P, [[x + m, y - m], [x + w - m, y - m], [x + w - m, y - w + m], [x + m, y - w + m]], z); g.fillStyle = CHART[n]; g.fill();
      }
      if (e < 0.4) { g.fillStyle = `rgba(255,250,240,${(1 - (e - 0.09) / 0.31) ** 2})`; g.fillRect(0, 0, S, S); }
    },
  };
}

/* 3. Surf Lacanau: the watch, and seven days of swell in low relief */
// Real forecast recorded on 2026-12-24: lowest and highest, in centimeters. The days are in strings.js
export const SWELL = [[200, 450], [200, 300], [200, 250], [200, 250], [200, 250], [230, 230], [200, 450]];
const waveHeight = ([low, high]) => (low === high ? `${text.meters(low)} m` : `${text.meters(low)} ${text.to} ${text.meters(high)} m`);
export function watch() {
  const i = 3, group = mountOnWall(i), mat = plaster(i), cy = 1.86, R = 1.08, G = 72; let j = 0, amp = SWELL[0][1];
  const rim = mesh(new THREE.CylinderGeometry(R + 0.13, R + 0.17, 0.2, 96), mat, 0, cy, 0.14); rim.rotation.x = Math.PI / 2;
  const bezel = mesh(new THREE.TorusGeometry(R + 0.055, 0.085, 28, 120), mat, 0, cy, 0.27); group.add(rim, bezel);
  for (const s of [-1, 1]) {
    const b = polygon([[-0.62, 0], [0.62, 0], [0.5, 0.62], [-0.5, 0.62]]); const m = mesh(extrude(b, 0.09, 0.03), mat, 0, cy + s * (R - 0.02), 0); if (s < 0) m.rotation.z = Math.PI; group.add(m);
    for (const h of [0.3, 0.42, 0.54]) group.add(mesh(extrude(roundedRect(0.72, 0.035, 0.015), 0.03, 0.01), mat, 0, cy + s * (R + h - 0.02), 0.075));
  }
  for (const a of [0.52, Math.PI - 0.52, Math.PI, -0.52, Math.PI + 0.52]) { const b = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 24), mat, cos(a) * (R + 0.2), cy + sin(a) * (R + 0.2), 0.15); b.rotation.z = a - Math.PI / 2; group.add(b); }
  const geo = new THREE.PlaneGeometry(2, 2, G, G), p = geo.attributes.position, pts = p.array, base = [];
  for (let n = 0; n < p.count; n++) { const x = p.getX(n), y = p.getY(n); const X = x * Math.sqrt(1 - (y * y) / 2) * R, Y = y * Math.sqrt(1 - (x * x) / 2) * R; pts[3 * n] = X; pts[3 * n + 1] = Y; base.push([X, Y, (1 - smooth((Math.hypot(X, Y) / R - 0.86) / 0.14)) * (0.22 + 0.78 * smooth((Y / R + 0.22) / 0.5)), 0.62 + 0.38 * sin(X * 1.7 + Y * 2.1 + 1.0), sin(X * 1.5 + 0.6) * 0.75]); }
  const water = mesh(geo, mat, 0, cy, 0.25); group.add(water);
  const crest = (v, s) => (0.5 + 0.5 * sin(v)) ** s;
  const relief = (t) => {
    const A = amp / 450;
    for (let n = 0; n < p.count; n++) {
      const [x, y, edge, a, o] = base[n]; if (!edge) { pts[3 * n + 2] = 0.02; continue; }
      const q = y * 6.2 + o + t * 0.95, h = crest(q + 0.35 * sin(x * 3.1 - t * 0.6), 2.6) * a + 0.16 * crest(y * 15 + x * 5 + t * 1.7, 1.6) + 0.07 * crest(x * 17 - y * 9 - t * 1.3, 1.5);
      pts[3 * n + 2] = 0.02 + h * edge * (0.03 + 0.3 * A);
    }
    p.needsUpdate = true; gridNormals(geo, G + 1, G + 1);
  };
  relief(0);
  return {
    group, moving: [water], heavy: true, center: [0, cy, 0], lamp: [1.3, 3.4, 5.0, 0.36], fov: 39, status: () => `${text.days[j]}, ${waveHeight(SWELL[j])}`, act() { j = (j + 1) % 7; }, day: () => j,
    animate(t, dt) { amp += (SWELL[j][1] - amp) * (1 - Math.exp(-dt * 2.2)); relief(t); },
    paint(g, S, t, P) {
      const [cx, c2] = P(0, cy, 0.3), [ex] = P(R, cy, 0.3), r = abs(ex - cx), top = P(0, cy + R, 0.3)[1], bottom = P(0, cy - R, 0.3)[1];
      const halo = g.createRadialGradient(cx, c2, r, cx, c2, r * 1.7); halo.addColorStop(0, "#6f8f8c"); halo.addColorStop(1, "#000"); g.fillStyle = halo; g.fillRect(0, 0, S, S);
      const gr = g.createLinearGradient(0, top, 0, bottom); gr.addColorStop(0, "#d9fff4"); gr.addColorStop(0.35, "#36c9d6"); gr.addColorStop(0.75, "#0c62c4"); gr.addColorStop(1, "#082a78");
      g.beginPath(); g.arc(cx, c2, r * 1.0, 0, TAU); g.fillStyle = gr; g.fill();
      onPlane(g, P, 0, cy, 0.36, () => {
        g.textAlign = "center"; g.fillStyle = "#fff"; setFont(g, 17, "Ysabeau"); g.fillText(text.days[j], 0, 16); setFont(g, 40); g.fillText(waveHeight(SWELL[j]), 0, 52);
        SWELL.forEach((d, n) => { const h = d[1] / 21; g.fillStyle = n === j ? "#ffffff" : "rgba(160,215,255,.55)"; g.fillRect(-45 + n * 13.3, 85 - h, 9.6, h); });
      });
    },
  };
}

/* 4. Reveal: a veiled figure. You hear it, you do not see it. */
const b64 = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
export function veiledBust(audio, onStatus) {
  const i = 4, group = mountOnWall(i), mat = plaster(i), z = 1.0, top = 0.98, k = 1.08;
  const q = b64(VEIL.pos, Int16Array), geo = new THREE.BufferGeometry(), pos = new Float32Array(q.length);
  for (let n = 0; n < q.length; n++) pos[n] = q[n] * VEIL.scale;
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(b64(VEIL.idx, Uint16Array), 1)); geo.computeVertexNormals();
  const v = mesh(geo, plaster(i, { veil: true, double: true }), 0, top, z); v.scale.setScalar(k); v.rotation.y = 0.12; group.add(v);
  group.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.3, 64), mat, 0, 0.65, z), mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.1, 64), mat, 0, 0.05, z), mesh(new THREE.TorusGeometry(0.3, 0.05, 20, 64).rotateX(Math.PI / 2), mat, 0, 0.14, z));
  let playing = 0; const isPlaying = () => !audio.paused && !audio.ended;
  for (const e of ["play", "pause", "ended"]) audio.addEventListener(e, onStatus);
  return {
    group, center: [0, 1.62, 0.9], lamp: [0.9, 2.6, 5.7, 0.36], fov: 36, gain: () => 1 + 1.8 * playing, status: () => text.voiceNote, buttonText: () => (isPlaying() ? text.stopVoice : text.playVoice),
    act() { if (isPlaying()) { audio.pause(); audio.currentTime = 0; } else audio.play().catch(() => {}); },
    leave() { if (isPlaying()) audio.pause(); },
    animate(t, dt) {
      const ms = audio.currentTime * 1000, pk = isPlaying() ? VOICE.peaks[min(VOICE.peaks.length - 1, floor((ms / VOICE.ms) * VOICE.peaks.length))] : 0;
      breath.value += (pk - breath.value) * (1 - Math.exp(-dt * 9)); playing += ((isPlaying() ? 1 : 0) - playing) * (1 - Math.exp(-dt * 4));
    },
    paint(g, S, t, P) {
      const [cx, cy] = P(0, 1.6, z), [ex] = P(1.9, 1.6, z), r = abs(ex - cx), gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, "#a98fd8"); gr.addColorStop(0.5, "#46307a"); gr.addColorStop(0.8, "#0a0512"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      g.fillStyle = `rgba(0,0,0,${0.4 * playing})`; g.fillRect(0, 0, S, S); // the lamp rises with the voice: hold the background back so that the words stand out
      const n = VOICE.peaks.length, u = audio.currentTime * 1000 / VOICE.ms, span = 3.1;
      onPlane(g, P, 0, 1.36, 1.1, () => {
        for (let b = 0; b < n; b++) {
          const x = (b / (n - 1) - 0.5) * span * 100, boost = playing * Math.exp(-(((b / n - u) * 16) ** 2)), h = (VOICE.peaks[b] * (30 + 34 * boost) + 3) * (0.86 + 0.14 * sin(t * 2 + b * 0.8));
          g.fillStyle = b / n <= u ? "#ffffff" : "#cdb2ff"; g.beginPath(); g.roundRect(x - 1.5, 20 - h / 2, 3, h, 1.5); g.fill();
        }
        if (playing < 0.5) { g.globalAlpha = 1 - playing * 2; g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-10, -32); g.lineTo(15, -18); g.lineTo(-10, -4); g.closePath(); g.fill(); g.globalAlpha = 1; }
      });
      if (isPlaying()) {
        const ms = audio.currentTime * 1000, w = VOICE.words.filter((m) => m[1] <= ms).pop();
        if (w && ms - w[2] < 450) onPlane(g, P, 0, 2.72, 0, () => { const s = w[0].replace(/[.,]$/, ""); setFont(g, 62); const l = g.measureText(s).width; setFont(g, min(62, (62 * 236) / l)); g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(s, 0, 0); });
      }
    },
  };
}

/* 5. Ocab: three seats, and a price that only goes down */
export function shuttle() {
  const i = 5, group = mountOnWall(i), mat = plaster(i), z = 1.05, bottom = 0.42; let n = 1, price = 60;
  const s = new THREE.Shape();
  s.moveTo(-1.72, 0.3); s.lineTo(-1.42, 0.28); s.absarc(-1.08, 0.3, 0.33, Math.PI, 0, true); s.lineTo(0.76, 0.28); s.absarc(1.1, 0.3, 0.33, Math.PI, 0, true); s.lineTo(1.72, 0.3);
  s.quadraticCurveTo(1.84, 0.34, 1.83, 0.55); s.quadraticCurveTo(1.82, 0.76, 1.6, 0.83); s.lineTo(1.3, 0.92); s.quadraticCurveTo(1.0, 1.38, 0.72, 1.45); s.quadraticCurveTo(-0.4, 1.56, -1.5, 1.46); s.quadraticCurveTo(-1.74, 1.42, -1.78, 1.1); s.lineTo(-1.82, 0.5); s.quadraticCurveTo(-1.82, 0.32, -1.72, 0.3);
  const windows = [[[-1.56, 0.88], [-1.52, 1.27], [-0.86, 1.34], [-0.86, 0.88]], [[-0.72, 0.88], [-0.72, 1.34], [0.06, 1.33], [0.06, 0.88]], [[0.2, 0.88], [0.2, 1.32], [0.62, 1.27], [0.98, 0.94], [0.98, 0.88]]];
  for (const v of windows) s.holes.push(new THREE.Path(v.map(([x, y]) => new THREE.Vector2(x, y))));
  const L = 1.0; group.add(mesh(new THREE.ExtrudeGeometry(s, { depth: L, bevelSize: 0.05, bevelThickness: 0.09, bevelOffset: -0.05, bevelSegments: 6, curveSegments: 24 }), mat, 0, bottom, z - L / 2));
  for (const x of [-1.08, 1.1]) for (const d of [-1, 1]) {
    const r = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 56), mat, x, bottom + 0.28, z + d * 0.46), e = mesh(new THREE.TorusGeometry(0.2, 0.035, 16, 48), mat, x, bottom + 0.28, z + d * 0.56); r.rotation.x = Math.PI / 2; group.add(r, e);
  }
  group.add(mesh(extrude(roundedRect(0.62, 0.03, 0.012), 0.02, 0.006), mat, -0.35, bottom + 0.68, z + L / 2 + 0.085), mesh(extrude(roundedRect(0.2, 0.09, 0.03), 0.05, 0.02), mat, 1.62, bottom + 0.6, z + L / 2 - 0.02));
  group.add(plinth(4.1, bottom, 1.5, mat, z));
  const profile = [[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.2], [0.075, 0.36], [0.06, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), people = [];
  for (const x of [-0.33, -1.2, 0.5]) {
    const p = new THREE.Group(); p.add(mesh(new THREE.LatheGeometry(profile, 36), mat), mesh(new THREE.SphereGeometry(0.125, 32, 20), mat, 0, 0.47, 0)); p.position.set(x, bottom + 0.7, z); p.userData.e = 0; group.add(p); people.push(p);
  }
  return {
    group, moving: people, center: [0, 1.55, 0.7], lamp: [0.55, 2.4, 5.9, 0.46], fov: 41, status: () => `${text.riders[n - 1]}, ${text.price(60 / n)}`, buttonText: () => (n === 3 ? text.emptyCar : text.addRider),
    act() { n = n === 3 ? 1 : n + 1; }, seats: () => n,
    animate(t, dt) { people.forEach((p, k) => { const c = k < n ? 1 : 0; p.userData.e += (c - p.userData.e) * (1 - Math.exp(-dt * 7)); const e = p.userData.e; p.visible = e > 0.02; p.scale.setScalar(max(0.001, e)); p.rotation.y = (1 - e) * 5; }); price += (60 / n - price) * (1 - Math.exp(-dt * 6)); },
    paint(g, S, t, P) {
      const gr = g.createLinearGradient(0, P(0, 3.1, 0)[1], 0, P(0, 0.2, 1.6)[1]); gr.addColorStop(0, "#20306e"); gr.addColorStop(0.5, "#5f7dff"); gr.addColorStop(1, "#142a86"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      windows.forEach((v, k) => { const p = [1, 0, 2].indexOf(k), e = people[p].userData.e; trace(g, P, v.map(([x, y]) => [x, y + bottom]), z + L / 2); g.fillStyle = `rgb(${floor(20 + 235 * e)},${floor(26 + 190 * e)},${floor(60 + 70 * e)})`; g.fill(); });
      onPlane(g, P, 0, 2.42, 0, () => { g.textAlign = "center"; g.fillStyle = "#fff"; setFont(g, 92); g.fillText(text.price(Math.round(price)), 0, 0); setFont(g, 19, "Ysabeau"); g.fillText(text.perPerson, 0, 24); });
    },
  };
}

/* 6. The exit: the cursor itself, in plaster */
export function cursor() {
  const i = 6, group = mountOnWall(i), mat = plaster(i), g3 = new THREE.Group();
  const pts = [[0, 0], [0, -2.0], [0.46, -1.57], [0.8, -2.36], [1.16, -2.2], [0.83, -1.43], [1.45, -1.43]];
  g3.add(mesh(extrude(polygon(pts), 0.34, 0.05, 5), mat, -0.62, 1.2, -0.17)); g3.position.set(0, 1.72, -2.75); g3.rotation.set(0, -0.32, 0.0); group.add(g3, plinth(1.7, 0.5, 1.0, mat, -2.75));
  return {
    group, moving: [g3], center: [0, 1.7, -2.75], lamp: [0.9, 2.5, 2.3, 0.4], fixed: true, fov: 40, status: () => "",
    animate(t) { g3.rotation.y = -0.32 + 0.12 * sin(t * 0.5); },
    paint(g, S, t) { g.save(); g.translate(S / 2, S / 2); g.rotate(-0.5); const b = S / 7, d = (t * 34) % (b * 6); ["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"].concat(["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"]).forEach((c, n) => { g.fillStyle = c; g.fillRect(-S + n * b - d + S * 0.1, -S, b - S * 0.012, S * 2); }); g.restore(); },
  };
}

/* Between two rooms: the alignment test card of the projector */
export function testCard(g, S, t) {
  const x = S * 0.13, w = S * 0.74, y = S * 0.27, h = S * 0.46;
  g.fillStyle = "#fff3df"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(60,20,10,.42)"; g.lineWidth = S * 0.0022; g.beginPath();
  for (let n = 1; n < 16; n++) { g.moveTo(x + (w * n) / 16, y); g.lineTo(x + (w * n) / 16, y + h); } for (let n = 1; n < 10; n++) { g.moveTo(x, y + (h * n) / 10); g.lineTo(x + w, y + (h * n) / 10); } g.stroke();
  g.lineWidth = S * 0.005; g.strokeStyle = "rgba(60,20,10,.7)"; g.beginPath(); g.arc(S / 2, S / 2, h * 0.4, 0, TAU); g.moveTo(S / 2 - h * 0.1, S / 2); g.lineTo(S / 2 + h * 0.1, S / 2); g.moveTo(S / 2, S / 2 - h * 0.1); g.lineTo(S / 2, S / 2 + h * 0.1); g.stroke();
  ROOMS.slice(0, 6).forEach((s, n) => { g.fillStyle = ["#ff3a20", "#2458ff", "#ffb000", "#00a8a4", "#9a4dff", "#ff8560"][n]; g.fillRect(x + (w * n) / 6, y + h * 0.9, w / 6, h * 0.1); });
}
