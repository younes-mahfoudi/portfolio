// Les moulages, et ce que le projecteur dessine dessus.
// Chaque œuvre : { groupe, centre, peindre(g, S, t, P), agir(), animer(t, dt) }
// P(x, y, z) donne le pixel de l'image projetée qui tombe sur ce point du moulage : c'est du vrai mapping.
import * as THREE from "three";
import { platre, HW, zc, SALLES, souffle, calme } from "./musee.js";
import { VEIL } from "../data/veil.js";
import { VOICE } from "../data/voice.js";
import { FILMS } from "../data/films.js";

const TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), lisse = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
export const forme = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
export function rectRond(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
export const extrude = (s, depth, b = 0.02, seg = 3) => new THREE.ExtrudeGeometry(s, { depth, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 20 });
function accroche(i) {
  const g = new THREE.Group(), c = SALLES[i].cote;
  if (c) { g.position.set(c * HW, 0, zc(i)); g.rotation.y = c < 0 ? Math.PI / 2 : -Math.PI / 2; } else g.position.set(0, 0, zc(i));
  return g;
}
// Normales d'une surface en grille, par différences entre voisins : dix fois plus rapide que computeVertexNormals
export function normales(geo, lignes, cols, sens = 1) {
  const p = geo.attributes.position.array, q = geo.attributes.normal, n = q.array;
  for (let l = 0; l < lignes; l++) { const h = (l ? l - 1 : 0) * cols, b = (l < lignes - 1 ? l + 1 : l) * cols; for (let c = 0; c < cols; c++) {
    const g = 3 * (l * cols + (c ? c - 1 : 0)), d = 3 * (l * cols + (c < cols - 1 ? c + 1 : c)), u = 3 * (h + c), v = 3 * (b + c), ax = p[d] - p[g], ay = p[d + 1] - p[g + 1], az = p[d + 2] - p[g + 2], bx = p[u] - p[v], by = p[u + 1] - p[v + 1], bz = p[u + 2] - p[v + 2];
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, k = sens / (Math.sqrt(x * x + y * y + z * z) || 1), e = 3 * (l * cols + c); n[e] = x * k; n[e + 1] = y * k; n[e + 2] = z * k;
  } }
  q.needsUpdate = true;
}
export const socle = (w, h, d, mat, z) => mesh(extrude(rectRond(w, h, 0.01), d, 0.015, 2), mat, 0, h / 2, z - d / 2);

// Tracé d'un contour 3D dans l'image projetée
export function tracer(g, P, pts, z) { g.beginPath(); pts.forEach(([x, y], k) => { const [a, b] = P(x, y, z); k ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); }
// Repère métrique posé sur un plan du moulage, pour y écrire
export function surPlan(g, P, x, y, z, fn) {
  const a = P(x, y, z), b = P(x + 1, y, z), c = P(x, y - 1, z);
  g.save(); g.transform((b[0] - a[0]) / 100, (b[1] - a[1]) / 100, (c[0] - a[0]) / 100, (c[1] - a[1]) / 100, a[0], a[1]); fn(); g.restore();
}
export const police = (g, px, f = "Federo") => (g.font = `${f === "Federo" ? 400 : 700} ${px}px ${f}, serif`);

/* 1. Projection Studio : le tableau de fleur livré comme exemple avec l'outil */
export function tableau() {
  const i = 1, groupe = accroche(i), mat = platre(i), k = 2.55 / 1540, cy = 1.83, C = [500, 590];
  const L = ([u, v]) => [(u - 500) * k, cy - (v - 770) * k];
  const petale = (o, deg, a0, a1, hw) => {
    const a = (deg / 360) * TAU, c = cos(a), s = sin(a), r = [], at = (u, d) => { const q = a0 + (a1 - a0) * u, w = d * hw * sin(Math.PI * u ** 1.35) ** 0.8; return [o[0] + c * q - s * w, o[1] + s * q + c * w]; };
    for (let n = 0; n <= 16; n++) r.push(at(n / 16, 1)); for (let n = 15; n > 0; n--) r.push(at(n / 16, -1)); return r.map(L);
  };
  const disque = (x, y, r) => Array.from({ length: 24 }, (_, n) => L([x + r * cos((n / 24) * TAU), y + r * sin((n / 24) * TAU)]));
  const boite = (x, y) => [[x, y], [1000 - x, y], [1000 - x, 1540 - y], [x, 1540 - y]].map(L);
  const F = [];
  for (let n = 0; n < 10; n++) F.push({ r: petale(C, n * 36 - 90, 78, n % 2 ? 262 : 292, n % 2 ? 46 : 56), c: n % 2 ? [255, 150, 0] : [255, 26, 8], n, z: 0.15 });
  F.push({ r: disque(...C, 25), c: [30, 110, 255], n: 10, z: 0.2 });
  for (let n = 0; n < 8; n++) F.push({ r: disque(C[0] + 53 * cos((n / 8) * TAU), C[1] + 53 * sin((n / 8) * TAU), 13), c: [70, 200, 255], n: 11 + n, z: 0.17 });
  F.push({ r: [[492, 900], [508, 900], [511, 1010], [516, 1120], [526, 1238], [506, 1238], [498, 1120], [494, 1010]].map(L), c: [20, 170, 70], n: 19, z: 0.13 });
  F.push({ r: petale([524, 1100], -34, 8, 230, 44), c: [30, 210, 60], n: 20, z: 0.15 }, { r: petale([484, 1150], -146, 8, 230, 44), c: [30, 210, 60], n: 21, z: 0.15 });
  const cadre = forme(boite(0, 0)); cadre.holes.push(new THREE.Path(boite(62, 62).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  groupe.add(mesh(extrude(cadre, 0.2, 0.03), mat), mesh(extrude(forme(boite(50, 50)), 0.05, 0.005, 1), mat), mesh(extrude(forme(boite(178, 236)), 0.045, 0.012), mat, 0, 0, 0.05));
  for (const f of F) groupe.add(mesh(extrude(forme(f.r), f.z - 0.12, 0.022, 4), mat, 0, 0, 0.085));
  const noms = ["Éclosion", "Vitrail", "Néon", "Respiration"]; let a = 0;
  return {
    groupe, centre: [0, cy, 0], lum: [0.45, 1.95, 7.75, 0.258], fixe: true, fov: 34, etat: () => noms[a], agir() { a = (a + 1) % noms.length; },
    peindre(g, S, t, P) {
      const rgb = (c, q) => `rgb(${c.map((v) => floor(clamp(v * q, 0, 255))).join()})`, neon = a === 2, vit = a === 1;
      tracer(g, P, boite(-90, -90), 0.02); g.fillStyle = "#10131d"; g.fill();
      tracer(g, P, boite(0, 0), 0.22); g.fillStyle = neon ? "#30200a" : "#e08a12"; g.fill();
      tracer(g, P, boite(62, 62), 0.05); g.fillStyle = neon ? "#02040c" : vit ? "#0648d8" : "#082f8a"; g.fill();
      tracer(g, P, boite(178, 236), 0.1); g.fillStyle = neon ? "#07060a" : vit ? "#3a1690" : "#5b5146"; g.fill();
      const [cx, cy2] = P(...L(C), 0.12), [ex] = P(L([800, 590])[0], L(C)[1], 0.12), R = abs(ex - cx);
      for (const f of F) {
        let q = 1; if (a === 3) q = 0.25 + 0.85 * (0.5 + 0.5 * sin(t * 1.5 - f.n * 0.63)); if (vit) q = 0.85 + 0.25 * sin(t * 1.1 + f.n * 2.4);
        tracer(g, P, f.r, f.z);
        if (neon) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = rgb(f.c, 0.5 + 0.5 * lisse(sin(t * 1.7 - f.n * 0.7) + 0.6)); g.lineWidth = S * 0.011; g.shadowColor = rgb(f.c, 1); g.shadowBlur = S * 0.02; g.stroke(); g.restore(); continue; }
        if (a === 0 && f.n < 10) {
          const w = (t * 0.22 + (f.n % 2) * 0.12) % 1, gr = g.createRadialGradient(cx, cy2, R * 0.2, cx, cy2, R * 1.05);
          for (let n = 0; n <= 8; n++) { const u = n / 8, d = abs(((u - w + 1.5) % 1) - 0.5) * 2; gr.addColorStop(u, rgb(f.c, 0.4 + 1.1 * (1 - d) ** 1.6)); }
          g.fillStyle = gr;
        } else g.fillStyle = rgb(f.c, q);
        g.fill(); if (vit) { g.strokeStyle = "#050308"; g.lineWidth = S * 0.007; g.stroke(); }
      }
    },
  };
}

/* 2. CHDK film simulation : un compact de 2005 sous une charte de couleurs */
const CHARTE = "#735244 #c29682 #627a9d #576c43 #8580b1 #67bdaa #d67e2c #505ba6 #c15a63 #5e3c6c #9dbc40 #e0a32e #383d96 #469449 #af363c #e7c71f #bb5695 #0885a1 #f3f3f2 #c8c8c8 #a0a0a0 #7a7a79 #555555 #343434".split(" ");
export function compact(surFilm) {
  const i = 2, groupe = accroche(i), mat = platre(i), app = new THREE.Group(); let film = -1, eclair = -9, t0 = 0, enAttente = null;
  const cyl = (r, h, x, y, z, r2 = r) => { const m = mesh(new THREE.CylinderGeometry(r2, r, h, 64), mat, x, y, z + h / 2); m.rotation.x = Math.PI / 2; return m; };
  app.add(mesh(extrude(rectRond(1.86, 1.12, 0.2), 0.44, 0.07, 6), mat, 0, 0, -0.22));
  app.add(mesh(extrude(rectRond(0.05, 1.0, 0.02), 0.02, 0.008), mat, -0.62, 0, 0.215));
  app.add(cyl(0.47, 0.06, 0.2, -0.04, 0.21), cyl(0.41, 0.16, 0.2, -0.04, 0.25), cyl(0.335, 0.15, 0.2, -0.04, 0.38, 0.325), cyl(0.255, 0.09, 0.2, -0.04, 0.5));
  const bague = mesh(new THREE.TorusGeometry(0.2, 0.035, 20, 64), mat, 0.2, -0.04, 0.595), verre = mesh(new THREE.SphereGeometry(0.21, 40, 20), mat, 0.2, -0.04, 0.475); verre.scale.z = 0.62; app.add(bague, verre);
  app.add(mesh(extrude(rectRond(0.36, 0.17, 0.03), 0.035, 0.012), mat, -0.31, 0.37, 0.21), mesh(extrude(rectRond(0.17, 0.115, 0.03), 0.03, 0.01), mat, 0.2, 0.455, 0.2), cyl(0.035, 0.03, -0.02, 0.36, 0.21));
  const dec = mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.07, 40), mat, -0.56, 0.585, 0), an = mesh(new THREE.TorusGeometry(0.16, 0.022, 14, 40), mat, -0.56, 0.565, 0); an.rotation.x = Math.PI / 2; app.add(dec, an);
  app.add(mesh(extrude(rectRond(0.1, 0.34, 0.04), 0.1, 0.02), mat, 0.955, 0.1, -0.05));
  app.position.set(0, 1.62, 0.95); app.rotation.set(-0.05, -0.2, 0.035);
  groupe.add(app, socle(1.35, 1.04, 0.8, mat, 0.95));
  return {
    groupe, centre: [0, 1.55, 0.9], lum: [0.7, 2.3, 5.9, 0.42], fov: 37, etat: () => (film < 0 ? "Sans pellicule" : FILMS[film].name), film: () => film,
    agir(saute) { film = film >= FILMS.length - 1 ? (saute === true ? 0 : -1) : film + 1; if (calme.matches) return surFilm(film); eclair = t0; enAttente = film; },
    animer(t) { t0 = t; if (enAttente !== null && t - eclair > 0.09) { surFilm(enAttente); enAttente = null; } },
    peindre(g, S, t, P) {
      const e = t - eclair; if (e < 0.09) return; // obturateur fermé
      const w = 0.54, x0 = -1.62, y0 = 2.78;
      for (let n = 0; n < 24; n++) {
        const x = x0 + (n % 6) * w, y = y0 - floor(n / 6) * w, z = 0.55, m = 0.022;
        tracer(g, P, [[x + m, y - m], [x + w - m, y - m], [x + w - m, y - w + m], [x + m, y - w + m]], z); g.fillStyle = CHARTE[n]; g.fill();
      }
      if (e < 0.4) { g.fillStyle = `rgba(255,250,240,${(1 - (e - 0.09) / 0.31) ** 2})`; g.fillRect(0, 0, S, S); }
    },
  };
}

/* 3. Surf Lacanau : la montre, et sept jours de houle en bas-relief */
// Prévisions réelles relevées le 24/12/2026 : jour, mini et maxi en centimètres
export const HOULE = [["Jeudi 24", 200, 450], ["Vendredi 25", 200, 300], ["Samedi 26", 200, 250], ["Dimanche 27", 200, 250], ["Lundi 28", 200, 250], ["Mardi 29", 230, 230], ["Mercredi 30", 200, 450]];
const metres = (cm) => String(cm / 100).replace(".", ","), taille = ([, a, b]) => (a === b ? `${metres(a)} m` : `${metres(a)} à ${metres(b)} m`);
export function montre() {
  const i = 3, groupe = accroche(i), mat = platre(i), cy = 1.86, R = 1.08, G = 72; let j = 0, amp = HOULE[0][2];
  const tour = mesh(new THREE.CylinderGeometry(R + 0.13, R + 0.17, 0.2, 96), mat, 0, cy, 0.14); tour.rotation.x = Math.PI / 2;
  const lunette = mesh(new THREE.TorusGeometry(R + 0.055, 0.085, 28, 120), mat, 0, cy, 0.27); groupe.add(tour, lunette);
  for (const s of [-1, 1]) {
    const b = forme([[-0.62, 0], [0.62, 0], [0.5, 0.62], [-0.5, 0.62]]); const m = mesh(extrude(b, 0.09, 0.03), mat, 0, cy + s * (R - 0.02), 0); if (s < 0) m.rotation.z = Math.PI; groupe.add(m);
    for (const h of [0.3, 0.42, 0.54]) groupe.add(mesh(extrude(rectRond(0.72, 0.035, 0.015), 0.03, 0.01), mat, 0, cy + s * (R + h - 0.02), 0.075));
  }
  for (const a of [0.52, Math.PI - 0.52, Math.PI, -0.52, Math.PI + 0.52]) { const b = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 24), mat, cos(a) * (R + 0.2), cy + sin(a) * (R + 0.2), 0.15); b.rotation.z = a - Math.PI / 2; groupe.add(b); }
  const geo = new THREE.PlaneGeometry(2, 2, G, G), p = geo.attributes.position, pts = p.array, base = [];
  for (let n = 0; n < p.count; n++) { const x = p.getX(n), y = p.getY(n); const X = x * Math.sqrt(1 - (y * y) / 2) * R, Y = y * Math.sqrt(1 - (x * x) / 2) * R; pts[3 * n] = X; pts[3 * n + 1] = Y; base.push([X, Y, (1 - lisse((Math.hypot(X, Y) / R - 0.86) / 0.14)) * (0.22 + 0.78 * lisse((Y / R + 0.22) / 0.5)), 0.62 + 0.38 * sin(X * 1.7 + Y * 2.1 + 1.0), sin(X * 1.5 + 0.6) * 0.75]); }
  const eau = mesh(geo, mat, 0, cy, 0.25); groupe.add(eau);
  const crete = (v, s) => (0.5 + 0.5 * sin(v)) ** s;
  const relief = (t) => {
    const A = amp / 450;
    for (let n = 0; n < p.count; n++) {
      const [x, y, bord, a, o] = base[n]; if (!bord) { pts[3 * n + 2] = 0.02; continue; }
      const q = y * 6.2 + o + t * 0.95, h = crete(q + 0.35 * sin(x * 3.1 - t * 0.6), 2.6) * a + 0.16 * crete(y * 15 + x * 5 + t * 1.7, 1.6) + 0.07 * crete(x * 17 - y * 9 - t * 1.3, 1.5);
      pts[3 * n + 2] = 0.02 + h * bord * (0.03 + 0.3 * A);
    }
    p.needsUpdate = true; normales(geo, G + 1, G + 1);
  };
  relief(0);
  return {
    groupe, vifs: [eau], lourd: true, centre: [0, cy, 0], lum: [1.3, 3.4, 5.0, 0.36], fov: 39, etat: () => `${HOULE[j][0]}, ${taille(HOULE[j])}`, agir() { j = (j + 1) % 7; }, jour: () => j,
    animer(t, dt) { amp += (HOULE[j][2] - amp) * (1 - Math.exp(-dt * 2.2)); relief(t); },
    peindre(g, S, t, P) {
      const [cx, c2] = P(0, cy, 0.3), [ex] = P(R, cy, 0.3), r = abs(ex - cx), haut = P(0, cy + R, 0.3)[1], bas = P(0, cy - R, 0.3)[1];
      const halo = g.createRadialGradient(cx, c2, r, cx, c2, r * 1.7); halo.addColorStop(0, "#6f8f8c"); halo.addColorStop(1, "#000"); g.fillStyle = halo; g.fillRect(0, 0, S, S);
      const gr = g.createLinearGradient(0, haut, 0, bas); gr.addColorStop(0, "#d9fff4"); gr.addColorStop(0.35, "#36c9d6"); gr.addColorStop(0.75, "#0c62c4"); gr.addColorStop(1, "#082a78");
      g.beginPath(); g.arc(cx, c2, r * 1.0, 0, TAU); g.fillStyle = gr; g.fill();
      surPlan(g, P, 0, cy, 0.36, () => {
        g.textAlign = "center"; g.fillStyle = "#fff"; police(g, 17, "Ysabeau"); g.fillText(HOULE[j][0], 0, 16); police(g, 40); g.fillText(taille(HOULE[j]), 0, 52);
        HOULE.forEach((d, n) => { const h = d[2] / 21; g.fillStyle = n === j ? "#ffffff" : "rgba(160,215,255,.55)"; g.fillRect(-45 + n * 13.3, 85 - h, 9.6, h); });
      });
    },
  };
}

/* 4. Reveal : une figure voilée. On l'écoute, on ne la voit pas. */
const b64 = (s, T) => new T(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer);
export function voilee(audio, surEtat) {
  const i = 4, groupe = accroche(i), mat = platre(i), z = 1.0, haut = 0.98, k = 1.08;
  const q = b64(VEIL.pos, Int16Array), geo = new THREE.BufferGeometry(), pos = new Float32Array(q.length);
  for (let n = 0; n < q.length; n++) pos[n] = q[n] * VEIL.scale;
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setIndex(new THREE.BufferAttribute(b64(VEIL.idx, Uint16Array), 1)); geo.computeVertexNormals();
  const v = mesh(geo, platre(i, { voile: true, double: true }), 0, haut, z); v.scale.setScalar(k); v.rotation.y = 0.12; groupe.add(v);
  groupe.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 1.3, 64), mat, 0, 0.65, z), mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.1, 64), mat, 0, 0.05, z), mesh(new THREE.TorusGeometry(0.3, 0.05, 20, 64).rotateX(Math.PI / 2), mat, 0, 0.14, z));
  let jeu = 0; const joue = () => !audio.paused && !audio.ended;
  for (const e of ["play", "pause", "ended"]) audio.addEventListener(e, surEtat);
  return {
    groupe, centre: [0, 1.62, 0.9], lum: [0.9, 2.6, 5.7, 0.36], fov: 36, gain: () => 1 + 1.8 * jeu, etat: () => "Profil fictif, voix synthétique", bouton: () => (joue() ? "Arrêter la voix" : "Écouter la voix"),
    agir() { if (joue()) { audio.pause(); audio.currentTime = 0; } else audio.play().catch(() => {}); },
    quitter() { if (joue()) audio.pause(); },
    animer(t, dt) {
      const ms = audio.currentTime * 1000, pk = joue() ? VOICE.peaks[min(VOICE.peaks.length - 1, floor((ms / VOICE.ms) * VOICE.peaks.length))] : 0;
      souffle.value += (pk - souffle.value) * (1 - Math.exp(-dt * 9)); jeu += ((joue() ? 1 : 0) - jeu) * (1 - Math.exp(-dt * 4));
    },
    peindre(g, S, t, P) {
      const [cx, cy] = P(0, 1.6, z), [ex] = P(1.9, 1.6, z), r = abs(ex - cx), gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, "#a98fd8"); gr.addColorStop(0.5, "#46307a"); gr.addColorStop(0.8, "#0a0512"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      g.fillStyle = `rgba(0,0,0,${0.4 * jeu})`; g.fillRect(0, 0, S, S); // la lampe monte avec la voix : on retient le fond pour que les mots ressortent
      const n = VOICE.peaks.length, u = audio.currentTime * 1000 / VOICE.ms, larg = 3.1;
      surPlan(g, P, 0, 1.36, 1.1, () => {
        for (let b = 0; b < n; b++) {
          const x = (b / (n - 1) - 0.5) * larg * 100, vif = jeu * Math.exp(-(((b / n - u) * 16) ** 2)), h = (VOICE.peaks[b] * (30 + 34 * vif) + 3) * (0.86 + 0.14 * sin(t * 2 + b * 0.8));
          g.fillStyle = b / n <= u ? "#ffffff" : "#cdb2ff"; g.beginPath(); g.roundRect(x - 1.5, 20 - h / 2, 3, h, 1.5); g.fill();
        }
        if (jeu < 0.5) { g.globalAlpha = 1 - jeu * 2; g.fillStyle = "#fff"; g.beginPath(); g.moveTo(-10, -32); g.lineTo(15, -18); g.lineTo(-10, -4); g.closePath(); g.fill(); g.globalAlpha = 1; }
      });
      if (joue()) {
        const ms = audio.currentTime * 1000, w = VOICE.words.filter((m) => m[1] <= ms).pop();
        if (w && ms - w[2] < 450) surPlan(g, P, 0, 2.72, 0, () => { const s = w[0].replace(/[.,]$/, ""); police(g, 62); const l = g.measureText(s).width; police(g, min(62, (62 * 236) / l)); g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(s, 0, 0); });
      }
    },
  };
}

/* 5. Ocab : trois places, un prix qui ne fait que baisser */
export function navette() {
  const i = 5, groupe = accroche(i), mat = platre(i), z = 1.05, bas = 0.42; let n = 1, prix = 60;
  const s = new THREE.Shape();
  s.moveTo(-1.72, 0.3); s.lineTo(-1.42, 0.28); s.absarc(-1.08, 0.3, 0.33, Math.PI, 0, true); s.lineTo(0.76, 0.28); s.absarc(1.1, 0.3, 0.33, Math.PI, 0, true); s.lineTo(1.72, 0.3);
  s.quadraticCurveTo(1.84, 0.34, 1.83, 0.55); s.quadraticCurveTo(1.82, 0.76, 1.6, 0.83); s.lineTo(1.3, 0.92); s.quadraticCurveTo(1.0, 1.38, 0.72, 1.45); s.quadraticCurveTo(-0.4, 1.56, -1.5, 1.46); s.quadraticCurveTo(-1.74, 1.42, -1.78, 1.1); s.lineTo(-1.82, 0.5); s.quadraticCurveTo(-1.82, 0.32, -1.72, 0.3);
  const vitres = [[[-1.56, 0.88], [-1.52, 1.27], [-0.86, 1.34], [-0.86, 0.88]], [[-0.72, 0.88], [-0.72, 1.34], [0.06, 1.33], [0.06, 0.88]], [[0.2, 0.88], [0.2, 1.32], [0.62, 1.27], [0.98, 0.94], [0.98, 0.88]]];
  for (const v of vitres) s.holes.push(new THREE.Path(v.map(([x, y]) => new THREE.Vector2(x, y))));
  const L = 1.0; groupe.add(mesh(new THREE.ExtrudeGeometry(s, { depth: L, bevelSize: 0.05, bevelThickness: 0.09, bevelOffset: -0.05, bevelSegments: 6, curveSegments: 24 }), mat, 0, bas, z - L / 2));
  for (const x of [-1.08, 1.1]) for (const d of [-1, 1]) {
    const r = mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 56), mat, x, bas + 0.28, z + d * 0.46), e = mesh(new THREE.TorusGeometry(0.2, 0.035, 16, 48), mat, x, bas + 0.28, z + d * 0.56); r.rotation.x = Math.PI / 2; groupe.add(r, e);
  }
  groupe.add(mesh(extrude(rectRond(0.62, 0.03, 0.012), 0.02, 0.006), mat, -0.35, bas + 0.68, z + L / 2 + 0.085), mesh(extrude(rectRond(0.2, 0.09, 0.03), 0.05, 0.02), mat, 1.62, bas + 0.6, z + L / 2 - 0.02));
  groupe.add(socle(4.1, bas, 1.5, mat, z));
  const profil = [[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.2], [0.075, 0.36], [0.06, 0.4], [0, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), gens = [];
  for (const x of [-0.33, -1.2, 0.5]) {
    const p = new THREE.Group(); p.add(mesh(new THREE.LatheGeometry(profil, 36), mat), mesh(new THREE.SphereGeometry(0.125, 32, 20), mat, 0, 0.47, 0)); p.position.set(x, bas + 0.7, z); p.userData.e = 0; groupe.add(p); gens.push(p);
  }
  return {
    groupe, vifs: gens, centre: [0, 1.55, 0.7], lum: [0.55, 2.4, 5.9, 0.46], fov: 41, etat: () => `${["Seul", "À deux", "À trois"][n - 1]}, ${60 / n} €`, bouton: () => (n === 3 ? "Vider la voiture" : "Ajouter un passager"),
    agir() { n = n === 3 ? 1 : n + 1; }, places: () => n,
    animer(t, dt) { gens.forEach((p, k) => { const c = k < n ? 1 : 0; p.userData.e += (c - p.userData.e) * (1 - Math.exp(-dt * 7)); const e = p.userData.e; p.visible = e > 0.02; p.scale.setScalar(max(0.001, e)); p.rotation.y = (1 - e) * 5; }); prix += (60 / n - prix) * (1 - Math.exp(-dt * 6)); },
    peindre(g, S, t, P) {
      const gr = g.createLinearGradient(0, P(0, 3.1, 0)[1], 0, P(0, 0.2, 1.6)[1]); gr.addColorStop(0, "#20306e"); gr.addColorStop(0.5, "#5f7dff"); gr.addColorStop(1, "#142a86"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      vitres.forEach((v, k) => { const p = [1, 0, 2].indexOf(k), e = gens[p].userData.e; tracer(g, P, v.map(([x, y]) => [x, y + bas]), z + L / 2); g.fillStyle = `rgb(${floor(20 + 235 * e)},${floor(26 + 190 * e)},${floor(60 + 70 * e)})`; g.fill(); });
      surPlan(g, P, 0, 2.42, 0, () => { g.textAlign = "center"; g.fillStyle = "#fff"; police(g, 92); g.fillText(`${Math.round(prix)} €`, 0, 0); police(g, 19, "Ysabeau"); g.fillText("par personne", 0, 24); });
    },
  };
}

/* 6. La sortie : le curseur lui-même, en plâtre */
export function curseur() {
  const i = 6, groupe = accroche(i), mat = platre(i), g3 = new THREE.Group();
  const pts = [[0, 0], [0, -2.0], [0.46, -1.57], [0.8, -2.36], [1.16, -2.2], [0.83, -1.43], [1.45, -1.43]];
  g3.add(mesh(extrude(forme(pts), 0.34, 0.05, 5), mat, -0.62, 1.2, -0.17)); g3.position.set(0, 1.72, -2.75); g3.rotation.set(0, -0.32, 0.0); groupe.add(g3, socle(1.7, 0.5, 1.0, mat, -2.75));
  return {
    groupe, vifs: [g3], centre: [0, 1.7, -2.75], lum: [0.9, 2.5, 2.3, 0.4], fixe: true, fov: 40, etat: () => "",
    animer(t) { g3.rotation.y = -0.32 + 0.12 * sin(t * 0.5); },
    peindre(g, S, t) { g.save(); g.translate(S / 2, S / 2); g.rotate(-0.5); const b = S / 7, d = (t * 34) % (b * 6); ["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"].concat(["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"]).forEach((c, n) => { g.fillStyle = c; g.fillRect(-S + n * b - d + S * 0.1, -S, b - S * 0.012, S * 2); }); g.restore(); },
  };
}

/* Entre deux salles : la mire d'alignement du projecteur */
export function mire(g, S, t) {
  const x = S * 0.13, w = S * 0.74, y = S * 0.27, h = S * 0.46;
  g.fillStyle = "#fff3df"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(60,20,10,.42)"; g.lineWidth = S * 0.0022; g.beginPath();
  for (let n = 1; n < 16; n++) { g.moveTo(x + (w * n) / 16, y); g.lineTo(x + (w * n) / 16, y + h); } for (let n = 1; n < 10; n++) { g.moveTo(x, y + (h * n) / 10); g.lineTo(x + w, y + (h * n) / 10); } g.stroke();
  g.lineWidth = S * 0.005; g.strokeStyle = "rgba(60,20,10,.7)"; g.beginPath(); g.arc(S / 2, S / 2, h * 0.4, 0, TAU); g.moveTo(S / 2 - h * 0.1, S / 2); g.lineTo(S / 2 + h * 0.1, S / 2); g.moveTo(S / 2, S / 2 - h * 0.1); g.lineTo(S / 2, S / 2 + h * 0.1); g.stroke();
  SALLES.slice(0, 6).forEach((s, n) => { g.fillStyle = ["#ff3a20", "#2458ff", "#ffb000", "#00a8a4", "#9a4dff", "#ff8560"][n]; g.fillRect(x + (w * n) / 6, y + h * 0.9, w / 6, h * 0.1); });
}
