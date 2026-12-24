// The architecture: seven vaulted rooms in a row, with pigmented walls.
import * as THREE from "three";
import { GLYPHS } from "../data/glyphs.js";

export const HW = 5, H = 3.3, RISE = 1.65, D = 8.4, T = 0.5, HALL = 4.6; // HALL: the extra depth behind the visitor, in the entrance
const DOOR = 1.12, DOOR_Y = 2.1;

// wall, vault, and the side of the wall that holds the cast (-1 left, 1 right, 0 on the axis)
export const ROOMS = [
  { id: "entrance", wall: "#a8301f", vault: "#e2a184", side: 0 },
  { id: "projection-studio", wall: "#1c3f9e", vault: "#e3ab2e", side: 1 },
  { id: "film", wall: "#d08f14", vault: "#7d2a1a", side: -1 },
  { id: "surf", wall: "#0b6265", vault: "#a5d2c6", side: 1 },
  { id: "reveal", wall: "#4a2159", vault: "#b795e6", side: -1 },
  { id: "ocab", wall: "#df775a", vault: "#2a49c4", side: 1 },
  { id: "contact", wall: "#e6e2d9", vault: "#f1eee7", side: 0 },
];
export const zc = (i) => -i * (D + T);
export const endZ = (i) => zc(i) + D / 2 + (i ? 0 : HALL);

// The grain of walls and plaster is computed once into a 3D texture: one read per pixel instead of
// dozens of operations, which keeps the visit smooth on the graphics chip of an office laptop.
function noise() {
  const N = 64, d = new Uint8Array(N ** 3), f = new Float32Array(N ** 3); let seed = 9;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), smooth = (x) => x * x * (3 - 2 * x);
  for (const [c, amp] of [[8, 0.55], [16, 0.28], [32, 0.17]]) {
    const v = Float32Array.from({ length: c ** 3 }, rand), step = N / c, q = [];
    for (let i = 0; i < N; i++) { const u = (i + 0.5) / step, k = Math.floor(u); q.push([k % c, (k + 1) % c, smooth(u - k)]); }
    for (let z = 0, o = 0; z < N; z++) { const [z0, z1, fz] = q[z]; for (let y = 0; y < N; y++) { const [y0, y1, fy] = q[y], a = (z0 * c + y0) * c, b = (z0 * c + y1) * c, e = (z1 * c + y0) * c, h = (z1 * c + y1) * c;
      for (let x = 0; x < N; x++, o++) { const [x0, x1, fx] = q[x], m = (r) => v[r + x0] + (v[r + x1] - v[r + x0]) * fx, p = m(a) + (m(b) - m(a)) * fy, w = m(e) + (m(h) - m(e)) * fy; f[o] += amp * (p + (w - p) * fz); } } }
  }
  for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, f[i] * 255));
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RedFormat; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export const uN = { value: noise() };
const NOISE = /* glsl */ `
varying vec3 vW; varying vec3 vWN; uniform highp sampler3D uN;
float fbm(vec3 p){return texture(uN,p*.125).r;}
`;
// The projected image is uploaded as is and decoded in the shader: the upload to the GPU is much faster.
THREE.ShaderChunk.lights_fragment_begin = THREE.ShaderChunk.lights_fragment_begin.replace("spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );", "spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy ); spotColor.rgb = pow( spotColor.rgb, vec3( 2.2 ) );");
if (!THREE.ShaderChunk.lights_fragment_begin.includes("vec3( 2.2 )")) console.error("projected image decoding is missing");
const VARY_V = [
  ["#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vWN;"],
  ["#include <project_vertex>", "#include <project_vertex>\n#ifdef USE_INSTANCING\nmat4 mM=modelMatrix*instanceMatrix;\n#else\nmat4 mM=modelMatrix;\n#endif\nvW=(mM*vec4(transformed,1.)).xyz;vWN=normalize(mat3(mM)*objectNormal);"],
];
const patch = (src, pairs) => pairs.reduce((s, [a, b]) => s.replace(a, b), src);

// Contact shadows on the floor: one per object, (x, z, radius) in room coordinates
const contactShadows = (i) => { const c = ROOMS[i].side, v = i === 6 ? [[0, -2.75, 0.9], [4.1, 0, 0.1], [-4.0, 0.3, 0.1]] : c ? [[c * (HW - 0.9), 0, 0.95], [-c * (HW - 1.0), 0, i === 1 ? 0.6 : 1.1]] : []; return Array.from({ length: 3 }, (_, k) => { const t = v[k] || [0, 0, 0]; return new THREE.Vector3(t[0], zc(i) + t[1], t[2]); }); };

function roomMaterial(kind, i) {
  const s = ROOMS[i], z = zc(i);
  const m = new THREE.MeshStandardMaterial({ roughness: kind === "floor" ? 0.5 : 0.96, metalness: 0 });
  const u = { uN,
    uA: { value: new THREE.Color(s.wall) }, uB: { value: new THREE.Color(s.vault) },
    uZ: { value: new THREE.Vector2(z - D / 2, endZ(i)) },
    uSpots: { value: contactShadows(i) },
  };
  const surface = {
    wall: `float n=fbm(vW*vec3(.9,1.3,.9)); vec3 c=uA*(.80+.40*n);
      float low=smoothstep(.772,.784,vW.y); c=mix(uA*.34,c,low);
      ${i === 6 ? `float k=mod(floor((vW.x+vW.z)/.42),6.); vec3 b=k<1.?vec3(.39,.03,.014):k<2.?vec3(.012,.05,.34):k<3.?vec3(.63,.27,.007):k<4.?vec3(.004,.12,.13):k<5.?vec3(.07,.015,.1):vec3(.74,.18,.1); c=mix(b,c,low);` : ""}
      c=mix(c,uB,smoothstep(.022,.014,abs(vW.y-.875))); c=mix(c,uB,smoothstep(.034,.026,abs(vW.y-3.2))*step(.5,abs(vWN.x)));`,
    vault: `float n=fbm(vW*1.1); vec3 c=uB*(.80+.36*n);`,
    floor: `vec2 q=mat2(.7071,-.7071,.7071,.7071)*vW.xz/.60; vec2 w=fwidth(q)+1e-4;
      vec2 t=2.*(abs(fract((q-.5*w)*.5)-.5)-abs(fract((q+.5*w)*.5)-.5))/w; float ch=.5-.5*t.x*t.y;
      float n=fbm(vW*5.); vec3 stone=vec3(.62,.57,.49)*(.82+.36*n), dark=mix(uA*.30,vec3(.035,.03,.035),.45)*(.8+.5*n);
      vec3 c=mix(stone,dark,ch); float border=smoothstep(${(HW - 0.48).toFixed(2)},${(HW - 0.46).toFixed(2)},abs(vW.x)); c=mix(c,dark,border);
      for(int k=0;k<3;k++) c*=1.-.62*exp(-pow(length(vW.xz-uSpots[k].xy)/max(uSpots[k].z,.001),4.))*step(.001,uSpots[k].z);`,
  }[kind];
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = patch(sh.vertexShader, VARY_V);
    sh.fragmentShader = patch(sh.fragmentShader, [
      ["#include <common>", `#include <common>\nuniform vec3 uA,uB,uSpots[3];uniform vec2 uZ;${NOISE}
       float occ(float d,float w){return 1.-.50*exp(-max(d,0.)/.42)*w;}
       float occlusion(vec3 p,vec3 n){n=abs(n);float v=${H.toFixed(2)}+${RISE.toFixed(2)}*sqrt(max(0.,1.-p.x*p.x/${(HW * HW).toFixed(3)}))-p.y;
        return occ(p.y,1.-n.y)*occ(${HW.toFixed(2)}-abs(p.x),1.-n.x)*occ(p.z-uZ.x,1.-n.z)*occ(uZ.y-p.z,1.-n.z)*occ(v,n.z);}`],
      ["#include <color_fragment>", `#include <color_fragment>\n{${surface} diffuseColor.rgb=c*occlusion(vW,vWN);}`],
    ]);
  };
  m.customProgramCacheKey = () => kind + (i === 6 ? "6" : "");
  return m;
}

// Plaster: fine grain, tool marks, and the color of the room creeping up into the shadows.
// Reduced motion: the set stands still, but every button keeps its effect
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export const breath = { value: 0 }, time = { value: 0 }, ambient = { value: 1 };
export function plaster(i, { veil = false, double = false, pins = null } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: "#f4f1eb", roughness: 0.9, side: double ? THREE.DoubleSide : THREE.FrontSide });
  const u = { uN, uBounce: { value: new THREE.Color(ROOMS[i].wall) }, uBreath: breath, uT: time, uAmbient: ambient };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = patch(sh.vertexShader, VARY_V);
    if (veil) sh.vertexShader = patch(sh.vertexShader, [
      ["#include <common>", "#include <common>\nuniform float uBreath,uT;"],
      ["#include <begin_vertex>", "#include <begin_vertex>\ntransformed+=objectNormal*uBreath*.009*sin(position.y*7.-uT*8.)*smoothstep(1.15,.75,position.y);"],
    ]);
    if (pins) pins(sh);
    sh.fragmentShader = patch(sh.fragmentShader, [
      ["#include <common>", `#include <common>\nuniform vec3 uBounce;uniform float uAmbient;${NOISE}`],
      ["#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=uAmbient;"],
      ["#include <color_fragment>", `#include <color_fragment>\n{float n=fbm(vW*7.);diffuseColor.rgb*=.93+.12*n;}`],
      ["#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{float e=fbm(vW*24.)*.0062;vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
        float fade=smoothstep(26.,8.,length(vViewPosition));vec3 g=sign(det)*(dFdx(e)*r1+dFdy(e)*r2)*fade;normal=normalize(abs(det)*normal+g*-1.);}`],
      ["#include <emissivemap_fragment>", `#include <emissivemap_fragment>\ntotalEmissiveRadiance+=uBounce*(.018+.060*max(0.,.35-vWN.y));`],
    ]);
  };
  m.customProgramCacheKey = () => "plaster" + veil + !!pins;
  return m;
}

function section(shape) {
  shape.moveTo(-HW, 0); shape.lineTo(-HW, H);
  for (let k = 1; k <= 40; k++) { const a = Math.PI * (1 - k / 40); shape.lineTo(Math.cos(a) * HW, H + Math.sin(a) * RISE); }
  shape.lineTo(HW, 0);
}
function wallWithDoor(open) {
  const s = new THREE.Shape(); section(s);
  if (open) { s.lineTo(DOOR, 0); s.lineTo(DOOR, DOOR_Y); s.absarc(0, DOOR_Y, DOOR, 0, Math.PI, false); s.lineTo(-DOOR, 0); }
  s.closePath(); return new THREE.ShapeGeometry(s, 32);
}
function doorFrame() {
  const o = DOOR + 0.17, i = DOOR - 0.02, s = new THREE.Shape();
  s.moveTo(-o, 0); s.lineTo(-o, DOOR_Y); s.absarc(0, DOOR_Y, o, Math.PI, 0, true); s.lineTo(o, 0);
  s.lineTo(i, 0); s.lineTo(i, DOOR_Y); s.absarc(0, DOOR_Y, i, 0, Math.PI, false); s.lineTo(-i, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: T + 0.12, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 32 });
  g.translate(0, 0, -(T + 0.12) / 2); return g;
}
function vault(za = -D / 2, zb = D / 2) {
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

export function build(scene) {
  const gWall = new THREE.PlaneGeometry(D, H), gFloor = new THREE.PlaneGeometry(HW * 2, D + T), gVault = vault(), gDoor = wallWithDoor(true), gBack = wallWithDoor(false), gFrame = doorFrame();
  const add = (g, m, x, y, z, ry = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); o.receiveShadow = true; scene.add(o); return o; };
  ROOMS.forEach((s, i) => {
    const z = zc(i), wall = roomMaterial("wall", i), v = roomMaterial("vault", i); v.side = THREE.DoubleSide;
    const p = i ? gWall : new THREE.PlaneGeometry(D + HALL, H), zm = i ? z : z + HALL / 2;
    add(p, wall, -HW, H / 2, zm, Math.PI / 2); add(p, wall, HW, H / 2, zm, -Math.PI / 2);
    add(i ? gFloor : new THREE.PlaneGeometry(HW * 2, D + T + HALL), roomMaterial("floor", i), 0, 0, zm, 0, -Math.PI / 2); add(i ? gVault : vault(-D / 2, D / 2 + HALL), v, 0, 0, z);
    const isLast = i === ROOMS.length - 1;
    const back = add(isLast ? gBack : gDoor, wall, 0, 0, z - D / 2); back.castShadow = !isLast;
    add(i ? gDoor : gBack, wall, 0, 0, endZ(i), Math.PI);
    if (!isLast) { const c = add(gFrame, plaster(i), 0, 0, z - D / 2 - T / 2); c.castShadow = true; }
  });
}

export function word(letters, cap, depth, mat) {
  const k = cap / (GLYPHS.cap || GLYPHS.upm * 0.7), g = new THREE.Group(); let x = 0;
  for (const ch of letters) {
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
  g.children.forEach((m) => (m.position.x -= x / 2)); g.userData.width = x;
  return g;
}

// Merges all the static parts of a group into one mesh per material: a hundred draw calls per frame become two or three.
export function merge(root, moving = []) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), batches = new Map(), old = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), keep = new Set(moving);
  (function visit(o) {
    for (const e of o.children) {
      if (keep.has(e)) continue;
      if (e.isMesh && !e.isInstancedMesh && e.material.isMeshStandardMaterial && !e.customDepthMaterial && !e.children.length) { const c = e.material.uuid + e.castShadow; if (!batches.has(c)) batches.set(c, []); batches.get(c).push(e); old.push(e); } else visit(e);
    }
  })(root);
  for (const l of batches.values()) {
    let nv = 0, ni = 0; for (const { geometry: g } of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let a = 0, b = 0;
    for (const e of l) {
      const g = e.geometry, P = g.attributes.position, Q = g.attributes.normal; M.multiplyMatrices(inv, e.matrixWorld); N.getNormalMatrix(M); const mirrored = M.determinant() < 0;
      for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(M).toArray(p, (a + k) * 3); v.fromBufferAttribute(Q, k).applyMatrix3(N).normalize().toArray(n, (a + k) * 3); }
      const c = g.index ? g.index.count : P.count; for (let k = 0; k < c; k++) { const q = mirrored ? k - (k % 3) + [0, 2, 1][k % 3] : k; idx[b + k] = a + (g.index ? g.index.getX(q) : q); } a += P.count; b += c;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(n, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    const m = new THREE.Mesh(g, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; root.add(m);
  }
  for (const e of old) e.removeFromParent(); return root;
}
