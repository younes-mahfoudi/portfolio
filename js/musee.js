// L'architecture : sept salles en enfilade, voûtées, aux murs pigmentés.
import * as THREE from "three";
import { GLYPHS } from "../data/glyphs.js";

export const HW = 5, H = 3.3, RISE = 1.65, D = 8.4, T = 0.5, HALL = 4.6; // HALL : la profondeur en plus derrière le visiteur, dans l'entrée
const DOOR = 1.12, DOOR_Y = 2.1;

// mur, voûte, côté du mur où se trouve le moulage (-1 gauche, 1 droite, 0 dans l'axe)
export const SALLES = [
  { id: "entree", mur: "#a8301f", voute: "#e2a184", cote: 0 },
  { id: "projection-studio", mur: "#1c3f9e", voute: "#e3ab2e", cote: 1 },
  { id: "pellicule", mur: "#d08f14", voute: "#7d2a1a", cote: -1 },
  { id: "surf", mur: "#0b6265", voute: "#a5d2c6", cote: 1 },
  { id: "reveal", mur: "#4a2159", voute: "#b795e6", cote: -1 },
  { id: "ocab", mur: "#df775a", voute: "#2a49c4", cote: 1 },
  { id: "contact", mur: "#e6e2d9", voute: "#f1eee7", cote: 0 },
];
export const zc = (i) => -i * (D + T);
export const finZ = (i) => zc(i) + D / 2 + (i ? 0 : HALL);

// Le grain des murs et du platre est calcule une fois dans une texture 3D : une lecture par pixel au lieu de
// dizaines d'operations, ce qui garde la visite fluide sur la puce graphique d'un portable de bureau.
function bruit() {
  const N = 64, d = new Uint8Array(N ** 3), f = new Float32Array(N ** 3); let graine = 9;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647), doux = (x) => x * x * (3 - 2 * x);
  for (const [c, amp] of [[8, 0.55], [16, 0.28], [32, 0.17]]) {
    const v = Float32Array.from({ length: c ** 3 }, alea), pas = N / c, q = [];
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / pas, k = Math.floor(u); q.push([k % c, (k + 1) % c, doux(u - k)]); }
    for (let z = 0, o = 0; z < N; z++) { const [z0, z1, fz] = q[z]; for (let y = 0; y < N; y++) { const [y0, y1, fy] = q[y], a = (z0 * c + y0) * c, b = (z0 * c + y1) * c, e = (z1 * c + y0) * c, h = (z1 * c + y1) * c;
      for (let x = 0; x < N; x++, o++) { const [x0, x1, fx] = q[x], m = (r) => v[r + x0] + (v[r + x1] - v[r + x0]) * fx, p = m(a) + (m(b) - m(a)) * fy, w = m(e) + (m(h) - m(e)) * fy; f[o] += amp * (p + (w - p) * fz); } } }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, f[i] * 255));
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export const uN = { value: bruit() };
const NOISE = /* glsl */ `
varying vec3 vW; varying vec3 vWN; uniform highp sampler3D uN;
float fbm(vec3 p){return texture(uN,p*.125).r;}
`;
// L'image projetee est envoyee telle quelle et decodee dans le shader : l'envoi au GPU est bien plus rapide.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace("spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );", "spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy ); spotColor.rgb = pow( spotColor.rgb, vec3( 2.2 ) );");
if (!THREE.ShaderChunk.lights_fragment_begin.includes("vec3( 2.2 )")) console.error("decodage de l'image projetee absent");
const VARY_V = [
  ["#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN;"],
  ["#include <project_vertex>", "#include <project_vertex>\n#ifdef USE_INSTANCING\nmat4 mM=modelMatrix*instanceMatrix;\n#else\nmat4 mM=modelMatrix;\n#endif\nvW=(mM*vec4(transformed,1.)).xyz;vWN=normalize(mat3(mM)*objectNormal);"],
];
const patch = (src, pairs) => pairs.reduce((s, [a, b]) => s.replace(a, b), src);

// Ombres de contact au sol : une par objet posé, (x, z, rayon) dans le repère de la salle
const taches = (i) => { const c = SALLES[i].cote, v = i === 6 ? [[0, -2.75, 0.9], [4.1, 0, 0.1], [-4.0, 0.3, 0.1]] : c ? [[c * (HW - 0.9), 0, 0.95], [-c * (HW - 1.0), 0, i === 1 ? 0.6 : 1.1]] : []; return Array.from({ length: 3 }, (_, k) => { const t = v[k] || [0, 0, 0]; return new THREE.Vector3(t[0], zc(i) + t[1], t[2]); }); };

function matiereSalle(kind, i) {
  const s = SALLES[i], z = zc(i);
  const m = new THREE.MeshStandardMaterial({ roughness: kind === "sol" ? 0.5 : 0.96, metalness: 0 });
  const u = { uN,
    uA: { value: new THREE.Color(s.mur) }, uB: { value: new THREE.Color(s.voute) },
    uZ: { value: new THREE.Vector2(z - D / 2, finZ(i)) },
    uTache: { value: taches(i) },
  };
  const corps = {
    mur: `float n=fbm(vW*vec3(.9,1.3,.9)); vec3 c=uA*(.80+.40*n);
      float bas=smoothstep(.772,.784,vW.y); c=mix(uA*.34,c,bas);
      ${i === 6 ? `float k=mod(floor((vW.x+vW.z)/.42),6.); vec3 b=k<1.?vec3(.39,.03,.014):k<2.?vec3(.012,.05,.34):k<3.?vec3(.63,.27,.007):k<4.?vec3(.004,.12,.13):k<5.?vec3(.07,.015,.1):vec3(.74,.18,.1); c=mix(b,c,bas);` : ""}
      c=mix(c,uB,smoothstep(.022,.014,abs(vW.y-.875))); c=mix(c,uB,smoothstep(.034,.026,abs(vW.y-3.2))*step(.5,abs(vWN.x)));`,
    voute: `float n=fbm(vW*1.1); vec3 c=uB*(.80+.36*n);`,
    sol: `vec2 q=mat2(.7071,-.7071,.7071,.7071)*vW.xz/.60; vec2 w=fwidth(q)+1e-4;
      vec2 t=2.*(abs(fract((q-.5*w)*.5)-.5)-abs(fract((q+.5*w)*.5)-.5))/w; float ch=.5-.5*t.x*t.y;
      float n=fbm(vW*5.); vec3 pierre=vec3(.62,.57,.49)*(.82+.36*n), fonce=mix(uA*.30,vec3(.035,.03,.035),.45)*(.8+.5*n);
      vec3 c=mix(pierre,fonce,ch); float bord=smoothstep(${(HW - 0.48).toFixed(2)},${(HW - 0.46).toFixed(2)},abs(vW.x)); c=mix(c,fonce,bord);
      for(int k=0;k<3;k++) c*=1.-.62*exp(-pow(length(vW.xz-uTache[k].xy)/max(uTache[k].z,.001),4.))*step(.001,uTache[k].z);`,
  }[kind];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = patch(sh.vertexShader, VARY_V);
    sh.fragmentShader = patch(sh.fragmentShader, [
      ["#include <common>", `#include <common>\nuniform vec3 uA,uB,uTache[3];uniform vec2 uZ;${NOISE}
       float occ(float d,float w){return 1.-.50*exp(-max(d,0.)/.42)*w;}
       float ombre(vec3 p,vec3 n){n=abs(n);float v=${H.toFixed(2)}+${RISE.toFixed(2)}*sqrt(max(0.,1.-p.x*p.x/${(HW * HW).toFixed(3)}))-p.y;
        return occ(p.y,1.-n.y)*occ(${HW.toFixed(2)}-abs(p.x),1.-n.x)*occ(p.z-uZ.x,1.-n.z)*occ(uZ.y-p.z,1.-n.z)*occ(v,n.z);}`],
      ["#include <color_fragment>", `#include <color_fragment>\n{${corps} diffuseColor.rgb=c*ombre(vW,vWN);}`],
    ]);
  };
  m.customProgramCacheKey = () => kind + (i === 6 ? "6" : "");
  return m;
}

// Plâtre : grain fin, traces d'outil, et la couleur de la salle qui remonte dans les ombres.
// Mouvements réduits : le décor s'immobilise, mais chaque bouton garde son effet
export const calme = matchMedia("(prefers-reduced-motion: reduce)");
export const souffle = { value: 0 }, temps = { value: 0 }, veille = { value: 1 };
export function platre(i, { voile = false, double = false, tiges = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: "#f4f1eb", roughness: 0.9, side: double ? THREE.DoubleSide : THREE.FrontSide });
  const u = { uN, uRebond: { value: new THREE.Color(SALLES[i].mur) }, uSouffle: souffle, uT: temps, uVeille: veille };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = patch(sh.vertexShader, VARY_V);
    if (voile) sh.vertexShader = patch(sh.vertexShader, [
      ["#include <common>", "#include <common>\nuniform float uSouffle,uT;"],
      ["#include <begin_vertex>", "#include <begin_vertex>\ntransformed+=objectNormal*uSouffle*.009*sin(position.y*7.-uT*8.)*smoothstep(1.15,.75,position.y);"],
    ]);
    if (tiges) tiges(sh);
    sh.fragmentShader = patch(sh.fragmentShader, [
      ["#include <common>", `#include <common>\nuniform vec3 uRebond;uniform float uVeille;${NOISE}`],
      ["#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=uVeille;"],
      ["#include <color_fragment>", `#include <color_fragment>\n{float n=fbm(vW*7.);diffuseColor.rgb*=.93+.12*n;}`],
      ["#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{float e=fbm(vW*24.)*.0062;vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
        float loin=smoothstep(26.,8.,length(vViewPosition));vec3 g=sign(det)*(dFdx(e)*r1+dFdy(e)*r2)*loin;normal=normalize(abs(det)*normal+g*-1.);}`],
      ["#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uRebond*(.018+.060*max(0.,.35-vWN.y));`],
    ]);
  };
  m.customProgramCacheKey = () => "platre" + voile + !!tiges;
  return m;
}

function section(shape) {
  shape.moveTo(-HW, 0); shape.lineTo(-HW, H);
  for (let k = 1; k <= 40; k++) { const a = Math.PI * (1 - k / 40); shape.lineTo(Math.cos(a) * HW, H + Math.sin(a) * RISE); }
  shape.lineTo(HW, 0);
}
function murPorte(ouvert) {
  const s = new THREE.Shape(); section(s);
  if (ouvert) { s.lineTo(DOOR, 0); s.lineTo(DOOR, DOOR_Y); s.absarc(0, DOOR_Y, DOOR, 0, Math.PI, false); s.lineTo(-DOOR, 0); }
  s.closePath(); return new THREE.ShapeGeometry(s, 32);
}
function chambranle() {
  const o = DOOR + 0.17, i = DOOR - 0.02, s = new THREE.Shape();
  s.moveTo(-o, 0); s.lineTo(-o, DOOR_Y); s.absarc(0, DOOR_Y, o, Math.PI, 0, true); s.lineTo(o, 0);
  s.lineTo(i, 0); s.lineTo(i, DOOR_Y); s.absarc(0, DOOR_Y, i, 0, Math.PI, false); s.lineTo(-i, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: T + 0.12, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 32 });
  g.translate(0, 0, -(T + 0.12) / 2); return g;
}
function voute(za = -D / 2, zb = D / 2) {
  const N = 40, pos = [], nor = [], idx = [];
  for (let k = 0; k <= N; k++) {
    const a = Math.PI * (k / N), x = Math.cos(a) * HW, y = H + Math.sin(a) * RISE, n = new THREE.Vector3(-Math.cos(a) / HW, -Math.sin(a) / RISE, 0).normalize();
    for (const z of [za, zb]) { pos.push(x, y, z); nor.push(n.x, n.y, 0); }
    if (k < N) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}

export function construire(scene) {
  const gPlan = new THREE.PlaneGeometry(D, H), gSol = new THREE.PlaneGeometry(HW * 2, D + T), gVoute = voute(), gPorte = murPorte(true), gFond = murPorte(false), gCadre = chambranle();
  const add = (g, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; scene.add(o); return o; };
  SALLES.forEach((s, i) => {
    const z = zc(i), mur = matiereSalle("mur", i), v = matiereSalle("voute", i); v.side = THREE.DoubleSide;
    const p = i ? gPlan : new THREE.PlaneGeometry(D + HALL, H), zm = i ? z : z + HALL / 2;
    add(p, mur, -HW, H / 2, zm, Math.PI / 2); add(p, mur, HW, H / 2, zm, -Math.PI / 2);
    add(i ? gSol : new THREE.PlaneGeometry(HW * 2, D + T + HALL), matiereSalle("sol", i), 0, 0, zm, 0, -Math.PI / 2); add(i ? gVoute : voute(-D / 2, D / 2 + HALL), v, 0, 0, z);
    const dernier = i === SALLES.length - 1;
    const fond = add(dernier ? gFond : gPorte, mur, 0, 0, z - D / 2); fond.castShadow = !dernier;
    add(i ? gPorte : gFond, mur, 0, 0, finZ(i), Math.PI);
    if (!dernier) { const c = add(gCadre, platre(i), 0, 0, z - D / 2 - T / 2); c.castShadow = true; }
  });
}

export function mot(texte, cap, depth, mat) {
  const k = cap / (GLYPHS.cap || GLYPHS.upm * 0.7), g = new THREE.Group(); let x = 0;
  for (const ch of texte) {
    const q = GLYPHS.g[ch]; if (!q) continue;
    if (q.d.length) {
      const p = new THREE.ShapePath();
      for (const [op, ...a] of q.d) {
        const c = a.map((v) => v * k);
        if (op === "M") p.moveTo(c[0], c[1]); else if (op === "L") p.lineTo(c[0], c[1]); else if (op === "Q") p.quadraticCurveTo(...c); else if (op === "C") p.bezierCurveTo(...c);
      }
      const geo = new THREE.ExtrudeGeometry(p.toShapes(), { depth, bevelSize: cap * 0.018, bevelThickness: cap * 0.03, bevelSegments: 3, curveSegments: 8 });
      const m = new THREE.Mesh(geo, mat); m.position.x = x; m.castShadow = m.receiveShadow = true; g.add(m);
    }
    x += q.w * k * 1.02;
  }
  g.children.forEach((m) => (m.position.x -= x / 2)); g.userData.largeur = x;
  return g;
}

// Soude toutes les pièces fixes d'un groupe en un objet par matière : cent dessins par image deviennent deux ou trois.
export function fondre(racine, vifs = []) {
  racine.updateMatrixWorld(true); const inv = racine.matrixWorld.clone().invert(), lots = new Map(), vieux = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), garde = new Set(vifs);
  (function voir(o) {
    for (const e of o.children) {
      if (garde.has(e)) continue;
      if (e.isMesh && !e.isInstancedMesh && e.material.isMeshStandardMaterial && !e.customDepthMaterial && !e.children.length) { const c = e.material.uuid + e.castShadow; if (!lots.has(c)) lots.set(c, []); lots.get(c).push(e); vieux.push(e); } else voir(e);
    }
  })(racine);
  for (const l of lots.values()) {
    let nv = 0, ni = 0; for (const { geometry: g } of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const e of l) {
      const g = e.geometry, P = g.attributes.position, Q = g.attributes.normal; M.multiplyMatrices(inv, e.matrixWorld); N.getNormalMatrix(M); const miroir = M.determinant() < 0;
      for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(M).toArray(p, (a + k) * 3); v.fromBufferAttribute(Q, k).applyMatrix3(N).normalize().toArray(n, (a + k) * 3); }
      const c = g.index ? g.index.count : P.count; for (let k = 0; k < c; k++) { const q = miroir ? k - (k % 3) + [0, 2, 1][k % 3] : k; idx[b + k] = a + (g.index ? g.index.getX(q) : q); } a += P.count; b += c;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; racine.add(m);
  }
  for (const e of vieux) e.removeFromParent(); return racine;
}
