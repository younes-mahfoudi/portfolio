// The surroundings: what visitors discover when they turn their head.
// Same contract as the casts in works.js: { group, center, lamp, paint, animate, status, buttonText, act }.
import * as THREE from "three";
import { plaster, HW, H, zc, endZ, D, ROOMS, reducedMotion, breath, time, uN, word, merge } from "./museum.js";
import { mesh, extrude, roundedRect, polygon, plinth, trace, onPlane, setFont, clamp, gridNormals, SWELL } from "./works.js";
import { FILMS } from "../data/films.js";
import { FACE } from "../data/face.js";
import { text } from "./strings.js";

const TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
const follow = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
function opposite(i) {
  const g = new THREE.Group(), c = ROOMS[i].side;
  g.position.set(-c * HW, 0, zc(i)); g.rotation.y = c > 0 ? Math.PI / 2 : -Math.PI / 2; return g;
}
// A rounded limb between two points
function limb(a, b, r, mat) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), m = mesh(new THREE.CapsuleGeometry(r, d.length(), 6, 16), mat);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
const tube = (pts, r, mat, n = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 10), mat);
const turned = (pts, mat, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
const painted = (i, color, roughness = 0.55) => { const m = plaster(i); m.color.set(color); m.roughness = roughness; return m; };
const pawn = (mat) => { const p = new THREE.Group(); p.add(turned([[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.2], [0.075, 0.36], [0.06, 0.4], [0, 0.4]], mat, 32), mesh(new THREE.SphereGeometry(0.125, 28, 18), mat, 0, 0.47, 0)); return p; };

/* 0. The entrance: behind you, the street door and everything needed for fresh plaster */
export function buildingSite() {
  const mat = plaster(0), g = new THREE.Group(), daylight = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.7) }); g.position.set(0, 0, endZ(0)); g.rotation.y = Math.PI;
  const frame = new THREE.Shape(); frame.moveTo(-1.32, 0); frame.lineTo(-1.32, 2.3); frame.absarc(0, 2.3, 1.32, Math.PI, 0, true); frame.lineTo(1.32, 0); frame.lineTo(1.12, 0); frame.lineTo(1.12, 2.3); frame.absarc(0, 2.3, 1.12, 0, Math.PI, false); frame.lineTo(-1.12, 0);
  g.add(mesh(extrude(frame, 0.22, 0.03), mat));
  const transom = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40, 0, Math.PI), daylight); transom.position.set(0, 2.38, 0.03); g.add(transom);
  for (let n = 1; n < 6; n++) { const a = (n / 6) * Math.PI, m = mesh(new THREE.BoxGeometry(1.12, 0.045, 0.07), mat, cos(a) * 0.56, 2.38 + sin(a) * 0.56, 0.08); m.rotation.z = a; g.add(m); }
  g.add(mesh(new THREE.BoxGeometry(2.3, 0.1, 0.14), mat, 0, 2.35, 0.09));
  for (const s of [-1, 1]) {
    const v = new THREE.Group(); v.position.set(s * 1.12, 0, 0.06); v.rotation.y = s > 0 ? 0.16 : 0;
    v.add(mesh(extrude(roundedRect(1.1, 2.28, 0.01), 0.07, 0.008), mat, -s * 0.55, 1.15, 0));
    for (const [y, h] of [[0.55, 0.72], [1.58, 1.0]]) { const p = roundedRect(0.78, h, 0.02); p.holes.push(new THREE.Path(roundedRect(0.66, h - 0.12, 0.02).getPoints(6).reverse())); v.add(mesh(extrude(p, 0.035, 0.012), mat, -s * 0.55, y, 0.08)); }
    v.add(mesh(new THREE.SphereGeometry(0.05, 24, 16), mat, -s * 1.0, 1.08, 0.16)); g.add(v);
  }
  const lightGap = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.26), daylight); lightGap.position.set(0.02, 1.14, 0.035); g.add(lightGap);
  // The ladder, the bags, the bucket and the trowel
  const e = new THREE.Group(); for (const x of [-0.26, 0.26]) e.add(limb([x * 1.15, 0, 0], [x, 2.9, 0], 0.035, mat)); for (let n = 0; n < 9; n++) e.add(limb([-0.27, 0.3 + n * 0.3, 0], [0.27, 0.3 + n * 0.3, 0], 0.022, mat));
  e.position.set(-2.75, 0, 0.95); e.rotation.x = -0.27; g.add(e);
  const bag = (x, y, z, r) => { const m = mesh(new THREE.SphereGeometry(0.5, 32, 20), mat, x, y, z), p = m.geometry.attributes.position; for (let n = 0; n < p.count; n++) { const f = (v, k) => Math.sign(v) * (abs(v) / 0.5) ** k * 0.5; p.setXYZ(n, f(p.getX(n), 0.45) * 0.92, f(p.getY(n), 0.7) * 0.34, f(p.getZ(n), 0.45) * 0.58); } m.geometry.computeVertexNormals(); m.rotation.y = r; g.add(m); };
  bag(2.3, 0.16, 0.85, 0.1); bag(2.22, 0.45, 0.82, -0.12); bag(2.36, 0.74, 0.86, 0.2);
  const bucket = turned([[0, 0.02], [0.17, 0.02], [0.23, 0.42], [0.25, 0.42], [0.25, 0.44], [0.21, 0.44], [0.2, 0.3], [0, 0.32]], mat); bucket.position.set(1.62, 0, 1.5); g.add(bucket);
  const handle = mesh(new THREE.TorusGeometry(0.23, 0.012, 10, 40, Math.PI), mat, 1.62, 0.42, 1.5); handle.rotation.set(0.9, 0.5, 0); g.add(handle, limb([1.7, 0.3, 1.45], [1.84, 0.74, 1.37], 0.025, mat));
  return { group: merge(g), center: [0, 1.7, 0], view: { dist: 4.7, dz: 0, fov: 56, dx: 0.2 } };
}

/* 1. Projection Studio: the projector, on its rail. This is what the cursor moves. */
export function projector(imageMap) {
  const i = 1, c = ROOMS[i].side, mat = plaster(i), group = new THREE.Group(), x = -c * 2.75, z = zc(i), black = painted(i, "#26222a", 0.4);
  for (const s of [-1, 1]) { const p = turned([[0, 0], [0.3, 0], [0.3, 0.05], [0.1, 0.12], [0.075, 0.2], [0.07, 0.78], [0.11, 0.86], [0, 0.86]], mat); p.position.set(x, 0, z + s * 1.85); group.add(p); }
  for (const d of [-0.11, 0.11]) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.3, 20), mat, x + d, 0.9, z); r.rotation.x = Math.PI / 2; group.add(r); }
  const carriage = new THREE.Group(); carriage.add(mesh(extrude(roundedRect(0.46, 0.14, 0.04), 0.42, 0.02), mat, 0, 1.0, -0.21), mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.34, 28), mat, 0, 1.2, 0));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const r = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), black, a * 0.15, 0.93, b * 0.16); r.rotation.z = Math.PI / 2; carriage.add(r); }
  carriage.position.set(x, 0, z); const mast = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 24), mat, 0, 1.3, 0); carriage.add(mast); group.add(carriage);
  // The body: the front looks at +z, and the lens sits exactly at the origin of the light
  const head = new THREE.Group(), box = mesh(extrude(roundedRect(0.92, 0.36, 0.09), 0.62, 0.035, 5), mat, -0.14, 0, -0.78); head.add(box);
  const cyl = (r, h, zz, m = mat, xx = 0, yy = 0, r2 = r) => { const o = mesh(new THREE.CylinderGeometry(r2, r, h, 48), m, xx, yy, zz); o.rotation.x = Math.PI / 2; head.add(o); return o; };
  cyl(0.185, 0.1, -0.13); cyl(0.155, 0.16, -0.06, black, 0, 0, 0.165); const ring = mesh(new THREE.TorusGeometry(0.155, 0.02, 14, 48), mat, 0, 0, 0.02); head.add(ring);
  for (let n = 0; n < 7; n++) head.add(mesh(extrude(roundedRect(0.022, 0.2, 0.01), 0.02, 0.004), black, -0.5 + n * 0.042, 0, -0.135));
  for (const s of [-1, 1]) for (let n = 0; n < 6; n++) { const f = mesh(new THREE.BoxGeometry(0.012, 0.17, 0.025), black, s > 0 ? 0.325 : -0.605, 0, -0.62 + n * 0.06); head.add(f); }
  cyl(0.055, 0.03, 0, mat, -0.3, 0, 0.05).rotation.x = 0; const focusWheel = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.045, 32), mat, 0.12, 0.215, -0.42); head.add(focusWheel);
  head.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.07, 32), mat, -0.14, -0.23, -0.47));
  const glass = new THREE.ShaderMaterial({ uniforms: { uI: { value: imageMap }, uK: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform sampler2D uI;uniform float uK;void main(){vec2 d=v-.5;vec3 c=pow(texture2D(uI,.5+d*vec2(-.8,.8)).rgb,vec3(2.2));gl_FragColor=vec4(c*2.6*uK+vec3(1.,.93,.82)*uK*1.6*exp(-dot(d,d)*26.),1.);}" });
  const lensMesh = new THREE.Mesh(new THREE.CircleGeometry(0.142, 40), glass); lensMesh.position.z = 0.03; head.add(lensMesh);
  head.traverse((o) => { o.castShadow = false; }); carriage.traverse((o) => { o.castShadow = false; }); group.add(head);
  const cable = tube([[x, 0.98, z - 0.5], [x - c * 0.35, 0.5, z - 1.0], [x - c * 0.45, 0.05, z - 1.5], [x - c * 0.2, 0.03, z - 2.2], [x - c * 1.2, 0.03, z - 2.7], [-c * (HW - 0.35), 0.05, z - 2.6], [-c * (HW - 0.03), 0.3, z - 2.6]], 0.018, black, 80); group.add(cable, mesh(extrude(roundedRect(0.05, 0.24, 0.02), 0.2, 0.01), mat, -c * (HW - 0.02), 0.3, z - 2.7));
  merge(head); merge(carriage, [mast]); merge(group, [head, carriage]);
  const aimPoint = V(0, 0, 0);
  return {
    group, world: [x, 1.62, z], view: { p: [c * 2.6, 1.62, z + 2.3], fov: 42 }, profile: { world: [c * 0.95, 1.55, z - 3], view: { p: [c * 0.95, 1.62, z + 4.0], fov: 66, dx: 0 } },
    aim(from, to, k) { head.position.copy(from); head.lookAt(aimPoint.copy(to)); carriage.position.z = from.z; carriage.position.x = from.x; mast.scale.y = max(0.05, from.y - 0.27 - 1.2); mast.position.y = 1.2 + mast.scale.y / 2; glass.uniforms.uK.value = k; },
  };
}

/* The beam: the projected image, made visible by the dust in the room */
export function beam(imageMap) {
  const g = new THREE.Group(), n = 0.03, s = [], P = [];
  for (const q of [n, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(a * q, b * q, -q);
  s.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5, 1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(s);
  const u = { uI: { value: imageMap }, uN, uK: { value: 0 }, uT: time, uPx: { value: 1 } };
  const dust = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: "varying vec3 vL;varying vec3 vO;varying vec3 vM;void main(){vL=position;vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vM=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);}",
    fragmentShader: `precision highp sampler3D;varying vec3 vL,vO,vM;uniform sampler2D uI;uniform sampler3D uN;uniform float uK,uT;uniform mat4 modelMatrix;
      float clipTo(float a,float b,float t){return a<0.?max(t,a/(a-b)):t;}
      void main(){vec3 o=vO,e=vL,d=e-o;float t0=0.;
        // keep only the face where the ray leaves the beam
        vec3 n=normalize(cross(dFdx(vL),dFdy(vL)));vec3 c=vec3(0.,0.,-.6);if(dot(n,c-e)<0.)n=-n;if(dot(n,d)>0.)discard;
        t0=clipTo(-o.z-o.x,-e.z-e.x,t0);t0=clipTo(-o.z+o.x,-e.z+e.x,t0);t0=clipTo(-o.z-o.y,-e.z-e.y,t0);t0=clipTo(-o.z+o.y,-e.z+e.y,t0);t0=clipTo(o.z+1.,e.z+1.,t0);t0=clipTo(-o.z-${n.toFixed(2)},-e.z-${n.toFixed(2)},t0);
        float L=length(vM-cameraPosition)*(1.-t0);vec3 toEye=normalize(vM-cameraPosition),axis=normalize((modelMatrix*vec4(0.,0.,-1.,0.)).xyz);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=vec3(0.);
        for(int k=0;k<22;k++){vec3 p=o+d*mix(t0,1.,(float(k)+j)/22.);float q=max(-p.z,.02);vec2 a=p.xy/q;float r=length(a);
          vec3 w=(modelMatrix*vec4(p,1.)).xyz;float f=texture(uN,w*vec3(.16,.2,.16)+vec3(uT*.006,-uT*.004,0.)).r;f=.25+1.5*f*f;
          vec3 im=pow(texture2D(uI,a*.5+.5).rgb,vec3(2.2));s+=im*f*smoothstep(1.,.88,r)*(.10/(.045+q*q))*smoothstep(1.,.93,q);}
        float m=dot(toEye,-axis),ph=.32/pow(1.36-1.2*m,1.5);
        gl_FragColor=vec4(s/22.*L*uK*(.10+ph),1.);}`,
  });
  const cone = new THREE.Mesh(geo, dust); cone.frustumCulled = false; cone.renderOrder = 5;
  const N = 700, grain = new Float32Array(N * 3); for (let k = 0; k < N * 3; k++) grain[k] = Math.random();
  const gp = new THREE.BufferGeometry(); gp.setAttribute("position", new THREE.BufferAttribute(grain, 3));
  const points = new THREE.Points(gp, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform sampler2D uI;uniform float uT,uK,uPx;varying vec3 vC;void main(){vec3 s=position;float q=mix(.12,.97,sqrt(s.z));
      vec2 a=(fract(s.xy+vec2(sin(uT*.11+s.z*40.)*.05,-uT*.006*(.5+s.x)))*2.-1.)*.72;vec3 p=vec3(a*q,-q);vec4 m=viewMatrix*modelMatrix*vec4(p,1.);
      vec3 c=pow(texture2D(uI,a*.5+.5).rgb,vec3(2.2));vC=(c*1.6+dot(c,vec3(.33))*.8)*uK*(.4+.6*sin(uT*1.3+s.x*90.)*sin(uT*.7+s.y*70.))*smoothstep(.4,1.2,-m.z);
      gl_PointSize=clamp(uPx*(.006+.008*s.x)/-m.z,1.,9.);gl_Position=projectionMatrix*m;}`,
    fragmentShader: "varying vec3 vC;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(max(vC,0.)*smoothstep(.5,.1,r),1.);}",
  })); points.frustumCulled = false; points.renderOrder = 6;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float uK;void main(){float r=length(v)*2.;float a=exp(-r*r*26.)*1.4+.16*exp(-r*5.)*(1.-smoothstep(.7,1.,r));a+=.25*exp(-abs(v.y)*130.)*exp(-abs(v.x)*7.)*(1.-smoothstep(.7,1.,r));gl_FragColor=vec4(vec3(1.,.9,.76)*a*uK,1.);}" })); halo.renderOrder = 7;
  g.add(cone, points); const world = new THREE.Group(); world.add(g, halo); const a = V(0, 0, 0), b = V(0, 0, 0);
  return {
    group: world,
    aim(cam, angle, long, k, eye, px) {
      world.visible = k > 0.003; if (!world.visible) return; const t = Math.tan(angle);
      g.position.copy(cam.position); g.quaternion.copy(cam.quaternion); g.scale.set(t * long, t * long, long); g.updateMatrixWorld(); u.uK.value = k; u.uPx.value = px;
      a.set(0, 0, -1).applyQuaternion(cam.quaternion); b.copy(eye.position).sub(cam.position); const l = b.length(), f = max(0, a.dot(b.normalize()));
      halo.position.copy(cam.position).addScaledVector(b, 0.12); halo.quaternion.copy(eye.quaternion); halo.scale.setScalar(2.6); halo.material.uniforms.uK.value = k * (0.12 + 0.88 * f ** 14) * min(1, l / 2);
    },
  };
}

/* 2. CHDK: the still life that the camera photographs, and the prints hung to dry */
export function subject(compact) {
  const i = 2, group = opposite(i), mat = plaster(i), z = 1.05, h = 0.9, W = 640, HH = 480;
  group.add(plinth(2.7, h, 1.35, mat, z + 0.02));
  const L = 28, backdrop = new THREE.PlaneGeometry(2.3, 1, 1, L), p = backdrop.attributes.position, top = 2.5, r = 0.45;
  for (let n = 0; n < p.count; n++) { const s = (0.5 - p.getY(n)) * (top - h - r + (Math.PI / 2) * r + 0.75); let y, zz; const a = top - h - r; if (s < a) { y = top - s; zz = 0.3; } else if (s < a + (Math.PI / 2) * r) { const q = (s - a) / r; y = h + r - sin(q) * r; zz = 0.3 + r - cos(q) * r; } else { y = h; zz = 0.3 + r + s - a - (Math.PI / 2) * r; } p.setXYZ(n, p.getX(n), y + 0.012, zz); }
  backdrop.computeVertexNormals(); const paper = painted(i, "#7fb7b4", 0.95); paper.side = THREE.DoubleSide; group.add(mesh(backdrop, paper));
  const roll = mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 24), mat, 0, top + 0.02, 0.27); roll.rotation.z = Math.PI / 2; group.add(roll);
  const T = new THREE.Group(); T.position.set(0, h + 0.012, z); group.add(T);
  // Jug and tulips
  const blue = painted(i, "#1d4fb0", 0.35), jug = turned([[0, 0], [0.13, 0], [0.19, 0.08], [0.21, 0.2], [0.17, 0.34], [0.105, 0.43], [0.1, 0.49], [0.13, 0.55], [0.115, 0.55], [0.085, 0.49], [0, 0.45]], blue); jug.position.set(-0.3, 0, -0.12);
  const handle = mesh(new THREE.TorusGeometry(0.125, 0.02, 14, 32, Math.PI * 1.15), blue, -0.475, 0.34, -0.12); handle.rotation.z = Math.PI * 0.42; T.add(jug, handle);
  const green = painted(i, "#3f7d3a"), flowers = [["#d3231f", 0.02, 0.98, 0.05], ["#f2b705", -0.24, 0.9, 0.12], ["#e0557f", 0.2, 0.84, 0.14], ["#d3231f", -0.42, 0.76, -0.02], ["#f2b705", -0.12, 1.06, -0.1], ["#f4efe4", 0.12, 1.04, -0.12]];
  for (const [c, x, y, zz] of flowers) {
    T.add(tube([[-0.3, 0.45, -0.12], [-0.3 + (x + 0.3) * 0.35, 0.45 + (y - 0.45) * 0.55, -0.12 + zz * 0.4], [x - 0.02, y, zz - 0.06]], 0.011, green, 16));
    const f = new THREE.Group(), m = painted(i, c, 0.6); for (let n = 0; n < 6; n++) { const q = mesh(new THREE.SphereGeometry(0.06, 16, 12), m, cos((n / 6) * TAU) * 0.03, 0.055 + (n % 2) * 0.006, sin((n / 6) * TAU) * 0.03); q.scale.set(0.72, 1.35, 0.72); q.rotation.set(sin((n / 6) * TAU) * 0.2, 0, -cos((n / 6) * TAU) * 0.2); f.add(q); }
    f.position.set(x - 0.02, y - 0.02, zz - 0.06); f.rotation.set(zz * 1.6, 0, -(x + 0.2) * 0.9); T.add(f);
  }
  for (const [x, rz, ry] of [[-0.12, -0.55, 0.3], [-0.48, 0.6, -0.5], [-0.28, 0.12, 1.2]]) { const f = mesh(new THREE.SphereGeometry(0.2, 20, 14), green, x, 0.68, -0.02); f.scale.set(0.18, 1, 0.05); f.rotation.set(0.25, ry, rz); T.add(f); }
  // Bowl of oranges, lemons, apple, bottle, books
  const bowl = turned([[0, 0], [0.1, 0], [0.09, 0.03], [0.05, 0.06], [0.16, 0.12], [0.25, 0.23], [0.262, 0.23], [0.262, 0.215], [0.18, 0.09], [0, 0.07]].map(([a, b]) => [a, b]), painted(i, "#f3efe6", 0.4)); bowl.position.set(0.33, 0, 0.05); T.add(bowl);
  const orange = painted(i, "#e8741a", 0.6), lemon = painted(i, "#f1cd1c", 0.55), apple = painted(i, "#b3171c", 0.3);
  for (const [x, y, zz] of [[0.25, 0.21, 0.1], [0.42, 0.21, 0.1], [0.33, 0.21, -0.06], [0.34, 0.33, 0.045]]) T.add(mesh(new THREE.SphereGeometry(0.093, 28, 20), orange, x, y, zz));
  const addLemon = (x, y, zz, ry) => { const m = turned([[0, -0.1], [0.018, -0.092], [0.05, -0.066], [0.068, 0], [0.05, 0.066], [0.018, 0.092], [0, 0.1]], lemon, 28); m.position.set(x, y, zz); m.rotation.set(0, ry, Math.PI / 2); T.add(m); }; addLemon(0.02, 0.068, 0.32, 0.5); addLemon(0.16, 0.068, 0.42, -0.7);
  const appleMesh = turned([[0, 0.02], [0.05, 0], [0.09, 0.05], [0.1, 0.1], [0.085, 0.16], [0.045, 0.18], [0, 0.155]], apple, 32); appleMesh.position.set(-0.24, 0, 0.36); T.add(appleMesh, limb([-0.24, 0.16, 0.36], [-0.225, 0.21, 0.36], 0.007, green));
  const bottle = turned([[0, 0], [0.09, 0], [0.095, 0.02], [0.095, 0.4], [0.07, 0.5], [0.034, 0.58], [0.034, 0.74], [0.042, 0.745], [0.042, 0.775], [0, 0.775]], painted(i, "#1f5b3a", 0.2)); bottle.position.set(0.68, 0, -0.14); T.add(bottle, (() => { const e = turned([[0.097, 0.13], [0.097, 0.31]], painted(i, "#efe3c4", 0.8)); e.position.copy(bottle.position); return e; })());
  for (const [c, y, ry, w] of [["#6a3f9c", 0.03, 0.2, 0.42], ["#c2482d", 0.085, 0.05, 0.38]]) { const l = mesh(extrude(roundedRect(w, 0.05, 0.008), 0.27, 0.004), painted(i, c, 0.8), -0.78, y, 0.05); l.rotation.y = ry; T.add(l); }
  // The wire and the eight prints
  const nPrints = FILMS.length, order = [3, 4, 2, 5, 1, 6, 0, 7], spacing = 0.66, fy = (x) => 3.16 + 0.012 * x * x, prints = [];
  group.add(tube(Array.from({ length: 13 }, (_, k) => { const x = -3 + k * 0.5; return [x, fy(x), 0.2]; }), 0.006, mat, 60));
  const names = Object.assign(document.createElement("canvas"), { width: 512, height: 64 * nPrints }), gn = names.getContext("2d"), tn = new THREE.CanvasTexture(names); tn.minFilter = THREE.LinearFilter; tn.generateMipmaps = false;
  const drawLabels = () => { gn.fillStyle = "#fff"; gn.fillRect(0, 0, 512, 64 * nPrints); gn.fillStyle = "#2a2320"; gn.textAlign = "center"; setFont(gn, 40, "Ysabeau"); FILMS.forEach((f, n) => gn.fillText(f.name, 256, n * 64 + 45)); tn.needsUpdate = true; }; document.fonts.load("700 40px Ysabeau").then(drawLabels, drawLabels); drawLabels();
  order.forEach((place, n) => {
    const x = (place - 3.5) * spacing, y = fy(x), g = new THREE.Group(), photo = new THREE.WebGLRenderTarget(W, HH, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uI: { value: photo.texture }, uN: { value: tn }, uV: { value: 0 }, uL: { value: n } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D uI,uN;uniform float uV,uL;void main(){vec2 p=(v-vec2(.05,.19))/vec2(.9,.76);vec3 c=vec3(.80,.78,.73);
        if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec3 i=pow(texture2D(uI,p).rgb,vec3(2.2));float g=smoothstep(0.,1.,uV*1.6-dot(i,vec3(.3))*.6);c=mix(vec3(.62,.58,.47),i*1.12,g);}
        else if(v.y<.17&&v.y>.03){vec2 q=vec2((v.x-.5)*1.15+.5,(v.y-.03)/.14);vec3 t=texture2D(uN,vec2(q.x,1.-(uL+1.-q.y)/${nPrints}.)).rgb;c*=pow(t,vec3(2.2));}
        gl_FragColor=vec4(gl_FrontFacing?c:vec3(.6,.57,.52),1.);}` });
    const f = new THREE.PlaneGeometry(0.6, 0.53, 10, 1), q = f.attributes.position; for (let k = 0; k < q.count; k++) { const u = q.getX(k) / 0.3; q.setXYZ(k, q.getX(k), q.getY(k) - 0.265, 0.018 * u * u + (q.getY(k) < 0 ? 0.02 * u * u : 0)); }
    g.add(new THREE.Mesh(f, m)); g.position.set(x, y, 0.2); g.scale.setScalar(0.001); group.add(g);
    for (const s of [-1, 1]) group.add(mesh(new THREE.BoxGeometry(0.022, 0.075, 0.03), mat, x + s * 0.17, y - 0.008, 0.2));
    prints.push({ g, m, photo, born: -1, sway: 0 });
  });
  merge(group); const photoCamera = new THREE.PerspectiveCamera(13.4, W / HH, 0.5, 14);
  return {
    group, center: [0, 1.95, 0.9], lamp: [-1.5, 3.2, 6.4, 0.36], view: { dist: 6.4, dz: 0.5, fov: 39 }, status: () => (compact.film() < 0 ? text.filmsToTry : compact.status()), buttonText: () => text.takePhoto, act: () => compact.act(true),
    photoCamera, L: V(0.05, 1.45, 1.0), print(n, t) { const T = prints[n]; T.born = t; T.age = 0; T.sway = reducedMotion.matches ? 0 : 1; return T.photo; },
    animate(t, dt) { for (const T of prints) { if (T.born < 0) continue; const a = (T.age += dt); T.g.scale.setScalar(max(0.001, smooth(a / 0.35))); T.m.uniforms.uV.value = clamp((a - 0.3) / 1.6); T.sway *= Math.exp(-dt * 0.9); T.g.rotation.x = 0.04 + sin(a * 5.2) * 0.32 * T.sway; } },
    paint(g, S, t, P) { const [x, y] = P(0, 1.7, 0.8), gr = g.createRadialGradient(x, y, S * 0.1, x, y, S * 0.6); gr.addColorStop(0, "#fff6e6"); gr.addColorStop(0.6, "#e9d8bd"); gr.addColorStop(1, "#4a3a28"); g.fillStyle = gr; g.fillRect(0, 0, S, S); },
  };
}

/* 3. Surf Lacanau: the wave of the day, at the scale of the surfer */
const PROFILES = [
  [[0, 0.2], [0.3, 0.3], [0.6, 0.44], [0.82, 0.53], [0.95, 0.56], [1.05, 0.55], [1.12, 0.53], [1.17, 0.505], [1.22, 0.475], [1.28, 0.44], [1.36, 0.385], [1.46, 0.31], [1.6, 0.2], [1.85, 0.1], [2.35, 0.05]],
  [[0, 0.2], [0.3, 0.38], [0.58, 0.65], [0.78, 0.86], [0.92, 0.96], [1.03, 0.98], [1.1, 0.95], [1.12, 0.9], [1.12, 0.82], [1.12, 0.72], [1.14, 0.56], [1.2, 0.36], [1.36, 0.17], [1.72, 0.08], [2.35, 0.045]],
  [[0, 0.2], [0.33, 0.44], [0.62, 0.8], [0.9, 1.02], [1.22, 1.09], [1.55, 1.0], [1.76, 0.74], [1.66, 0.82], [1.42, 0.92], [1.14, 0.84], [1.0, 0.6], [1.03, 0.34], [1.2, 0.15], [1.6, 0.07], [2.35, 0.04]],
  [[0, 0.2], [0.33, 0.38], [0.62, 0.62], [0.95, 0.76], [1.3, 0.74], [1.62, 0.58], [1.84, 0.36], [1.9, 0.27], [1.94, 0.22], [1.97, 0.18], [2.0, 0.15], [2.04, 0.12], [2.1, 0.09], [2.2, 0.06], [2.35, 0.04]],
];
export function wave(watch) {
  const i = 3, group = opposite(i), mat = plaster(i, { double: true }), NX = 76, M = 60, X = 2.85, base = 0.16; let amp = SWELL[0][1];
  const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  const keyframes = PROFILES.map((K) => Array.from({ length: M }, (_, m) => { const u = (m / (M - 1)) * (K.length - 1), k = min(K.length - 2, floor(u)), f = u - k, at = (n) => K[clamp(n, 0, K.length - 1)]; return [0, 1].map((e) => cr(at(k - 1)[e], at(k)[e], at(k + 1)[e], at(k + 2)[e], f)); })).map((K) => Float32Array.from(K.flat())), arch = Float32Array.from({ length: M }, (_, m) => sin((m / (M - 1)) * Math.PI));
  const pos = new Float32Array((NX + 3) * M * 3), idx = []; for (let a = 0; a < NX + 2; a++) for (let m = 0; m < M - 1; m++) { const q = a * M + m; idx.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3)); geo.setIndex(idx); mat.color.set("#bfdbe2"); const water = mesh(geo, mat); water.frustumCulled = false; group.add(water, plinth(6.0, base, 2.55, mat, 1.28));
  const stages = [[-2.9, 3], [-2.1, 2.75], [-1.45, 2.15], [-0.6, 1.95], [0.15, 1.35], [0.8, 0.95], [1.7, 0.35], [2.6, 0], [4, 0]];
  const phase = (x) => { let k = 0; while (k < stages.length - 2 && x > stages[k + 1][0]) k++; const [a, p] = stages[k], [b, q] = stages[k + 1]; return p + (q - p) * smooth((x - a) / (b - a)) * 0.6 + (q - p) * clamp((x - a) / (b - a)) * 0.4; };
  const point = (x, m, t, o) => {
    const f = clamp(phase(x + 0.16 * sin(t * 0.42)), 0, 2.999), k = floor(f), u = f - k, m0 = min(M - 2, floor(m)), fm = m - m0, K = keyframes[k], N = keyframes[k + 1], c = 2 * m0, a0 = K[c] + (K[c + 2] - K[c]) * fm, a1 = K[c + 1] + (K[c + 3] - K[c + 1]) * fm, b0 = N[c] + (N[c + 2] - N[c]) * fm, b1 = N[c + 1] + (N[c + 3] - N[c + 1]) * fm, A = amp / 450, s = m / (M - 1);
    const env = (0.62 + 0.38 * smooth((2.75 - x) / 1.9)) * (1 - 0.12 * smooth((-1.7 - x) / 1.1)), ripple = 0.012 * sin(s * 46 - t * 3.2 + x * 4.5 + sin(x * 2.3) * 2) * sin(s * Math.PI) + (f > 2.05 ? (f - 2.05) * 0.075 * sin(x * 13 + s * 31 + t * 1.6) * sin(x * 7 - s * 19 - t * 2.1) * sin(s * Math.PI) : 0);
    o[0] = x + 0.06 * sin(s * 5 + x * 1.7); o[1] = base + (a1 + (b1 - a1) * u + ripple) * 2.42 * A * env; o[2] = 0.02 + (a0 + (b0 - a0) * u + ripple * 0.7) * (0.68 + 0.32 * A); return o;
  };
  const o = [0, 0, 0], xs = (a) => -X + (2 * X * a) / NX;
  const shapeWave = (t) => {
    // Same math as point(), with everything that depends only on x moved out of the loop
    const A = amp / 450, Z = 0.68 + 0.32 * A;
    for (let a = 0; a <= NX; a++) {
      const x = xs(a), f = clamp(phase(x + 0.16 * sin(t * 0.42)), 0, 2.999), k = floor(f), u = f - k, K = keyframes[k], N = keyframes[k + 1], Y = 2.42 * A * (0.62 + 0.38 * smooth((2.75 - x) / 1.9)) * (1 - 0.12 * smooth((-1.7 - x) / 1.1)), c = x * 4.5 + sin(x * 2.3) * 2 - t * 3.2, e = f > 2.05 ? (f - 2.05) * 0.075 : 0;
      for (let m = 0, q = (a + 1) * M * 3; m < M; m++, q += 3) { const s = m / (M - 1), r = arch[m] * (0.012 * sin(s * 46 + c) + (e ? e * sin(x * 13 + s * 31 + t * 1.6) * sin(x * 7 - s * 19 - t * 2.1) : 0)); pos[q] = x + 0.06 * sin(s * 5 + x * 1.7); pos[q + 1] = base + (K[2 * m + 1] + (N[2 * m + 1] - K[2 * m + 1]) * u + r) * Y; pos[q + 2] = 0.02 + (K[2 * m] + (N[2 * m] - K[2 * m]) * u + r * 0.7) * Z; }
    }
    for (let m = 0; m < M; m++) for (const [r, s] of [[0, 1], [NX + 2, NX + 1]]) { const q = (r * M + m) * 3, w = (s * M + m) * 3; pos[q] = pos[w]; pos[q + 1] = base; pos[q + 2] = pos[w + 2]; }
    geo.attributes.position.needsUpdate = true; gridNormals(geo, NX + 3, M, -1);
  };
  // The foam: beads of plaster torn from the lip
  const NB = 520, beads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), plaster(i), NB), gr = Array.from({ length: NB }, () => Array.from({ length: 6 }, Math.random)), M4 = new THREE.Matrix4(); beads.castShadow = beads.receiveShadow = true; beads.frustumCulled = false; group.add(beads);
  const lip = Math.round((6 / 14) * (M - 1)), foam = (t) => gr.forEach((s, n) => {
    const spray = n < 330, x = spray ? -2.5 + s[0] * 2.9 : -2.8 + s[0] * 1.5, A = amp / 450, u = (t * (0.35 + 0.3 * s[1]) + s[2]) % 1; let r;
    if (spray) { point(x, lip, t, o); const v = 0.25 + s[3] * 0.75; o[0] += (s[4] - 0.62) * 0.55 * u; o[1] += (v * u * 0.75 - 1.5 * u * u) * A + 0.02; o[2] += (0.1 + s[5] * 0.55) * u; r = (0.012 + 0.034 * s[1] ** 2) * (1 - u * 0.55) * (o[1] < base ? 0 : 1); }
    else { point(x, Math.round((5 + 7 * s[3]) / 14 * (M - 1)), t, o); o[1] += 0.02 + 0.05 * abs(sin(t * 1.4 + s[2] * 9)); o[2] += 0.05 * s[5]; r = 0.025 + 0.055 * s[1] ** 2; }
    M4.makeScale(r, r, r).setPosition(o[0], o[1], o[2]); beads.setMatrixAt(n, M4);
  });
  // The surfer
  const surfer = new THREE.Group(), board = mesh(new THREE.SphereGeometry(1, 40, 16), plaster(i)); board.scale.set(0.56, 0.022, 0.125); board.position.y = 0.02; surfer.add(board);
  const surferMat = plaster(i); [[[-0.24, 0.06, 0.02], [-0.1, 0.25, 0.1], 0.042], [[-0.1, 0.25, 0.1], [-0.05, 0.42, -0.04], 0.05], [[0.2, 0.06, 0], [0.2, 0.27, 0.09], 0.042], [[0.2, 0.27, 0.09], [0.0, 0.43, -0.04], 0.05], [[-0.02, 0.45, -0.04], [0.1, 0.68, 0.05], 0.072], [[0.12, 0.72, 0.05], [0.3, 0.66, 0.16], 0.031], [[0.3, 0.66, 0.16], [0.47, 0.74, 0.12], 0.026], [[0.06, 0.73, 0.02], [-0.14, 0.76, -0.08], 0.031], [[-0.14, 0.76, -0.08], [-0.31, 0.68, -0.04], 0.026]].forEach(([a, b, r]) => surfer.add(limb(a, b, r, surferMat))); surfer.add(mesh(new THREE.SphereGeometry(0.075, 28, 20), surferMat, 0.17, 0.86, 0.09)); group.add(surfer);
  const a = [0, 0, 0], b = [0, 0, 0], u1 = V(0, 0, 0), u2 = V(0, 0, 0), u3 = V(0, 0, 0), mB = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  const placeSurfer = (t) => { const x = 0.62 + 0.14 * sin(t * 0.55), m = (10.5 / 14) * (M - 1) + 1.2 * sin(t * 0.8); point(x, m, t, o); point(x + 0.12, m + 1, t, a); point(x, m + 3, t, b); u1.set(a[0] - o[0], a[1] - o[1], a[2] - o[2]).normalize(); u3.set(b[0] - o[0], b[1] - o[1], b[2] - o[2]).normalize(); u2.crossVectors(u3, u1).normalize(); if (u2.y < 0) u2.negate(); u2.lerp(V(0, 1, 0), 0.45).normalize(); u3.crossVectors(u1, u2).normalize(); u1.crossVectors(u2, u3); mB.makeBasis(u1, u2, u3); surfer.quaternion.slerp(q0.setFromRotationMatrix(mB), 0.25); surfer.position.set(o[0], o[1] + 0.015, o[2]); };
  merge(surfer); merge(group, [water, surfer]); shapeWave(0); foam(0); for (let k = 0; k < 30; k++) placeSurfer(0);
  return {
    group, center: [0, 1.5, 0.9], lamp: [1.7, 3.3, 7.2, 0.37], view: { dist: 6.5, dz: -0.7, fov: 42 }, status: watch.status, act: watch.act,
    animate(t, dt) { amp = follow(amp, SWELL[watch.day()][1], dt, 1.6); shapeWave(t); foam(t); beads.instanceMatrix.needsUpdate = true; placeSurfer(t); },
    paint(g, S, t, P) {
      const y0 = P(0, base, 1.6)[1], y1 = P(0, base + (2.7 * amp) / 450, 1.2)[1], gr = g.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, "#d6fff2"); gr.addColorStop(0.2, "#58dccf"); gr.addColorStop(0.55, "#1383bd"); gr.addColorStop(1, "#0a3f86"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      const night = g.createLinearGradient(0, y1 - S * 0.16, 0, y1 - S * 0.01); night.addColorStop(0, "rgba(3,16,22,.92)"); night.addColorStop(1, "rgba(3,16,22,0)"); g.fillStyle = night; g.fillRect(0, 0, S, y1);
      // Streaks of water climb the face, traced on the surface itself
      const line = (m, x0, x1, shift) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const x = x0 + ((x1 - x0) * k) / 40; point(x, clamp(m + shift * (sin(x * 1.7 + m * 0.9) + 0.4 * sin(x * 4.1 - m)), 0, M - 1), t, o); const [u, v] = P(o[0], o[1], o[2]); k ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); };
      g.lineCap = "round"; for (let n = 0; n < 11; n++) { const s = 1 - ((n / 11 + t * 0.045) % 1), m = (6.4 + s * 7.2) / 14 * (M - 1); g.strokeStyle = `rgba(225,255,250,${0.6 * sin((1 - s) * Math.PI) ** 0.8})`; g.lineWidth = S * (0.0022 + 0.003 * ((n * 7) % 5) / 5); line(m, -2.6 + 0.9 * sin(n * 2.3) ** 2, 2.7 - 1.6 * sin(n * 1.7) ** 2, 1.5); }
      g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = S * 0.017; line(lip, -2.8, 0.7, 0.8); g.lineWidth = S * 0.007; line(lip - 5, -2.8, 1.3, 1);
    },
  };
}

/* 4. Reveal: a wall of pins from which a face emerges as you listen */
export function pinWall(bust, audio) {
  const i = 4, group = opposite(i), { w, h } = FACE, pitch = 0.0282, N = w * h, z0 = 0.1, cy = 1.72, reach = 0.62, seen = { value: 0 }, ripple = { value: 0 };
  const raw = Uint8Array.from(atob(FACE.z), (c) => c.charCodeAt(0)), aR = new Float32Array(N), aB = new Float32Array(N);
  const r = pitch * 0.47, K = 6, P = [], Q = [], I = []; for (const [zz, n] of [[0, 0], [0.03, 0.75]]) for (let k = 0; k < K; k++) { const a = (k / K) * TAU; P.push(cos(a) * r, sin(a) * r, zz); const l = Math.hypot(1, n); Q.push(cos(a) / l, sin(a) / l, n / l); } P.push(0, 0, 0.03 + r * 0.55); Q.push(0, 0, 1);
  for (let k = 0; k < K; k++) { const b = (k + 1) % K; I.push(k, b, K + b, k, K + b, K + k, K + k, K + b, 2 * K); }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(Q, 3)); geo.setIndex(I);
  const pins = (sh) => {
    Object.assign(sh.uniforms, { uReveal: seen, uRipple: ripple, uT: time });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aR,aB;uniform float uReveal,uRipple,uT;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n{float k=smoothstep(aB*.72,aB*.72+.28,uReveal);objectNormal=normalize(vec3(objectNormal.xy*(1.-.55*k),objectNormal.z)+vec3(aG*k*step(.02,position.z),0.));}").replace("attribute float aR,aB;", "attribute float aR,aB;attribute vec2 aG;").replace("#include <begin_vertex>", `#include <begin_vertex>
      {vec2 q=instanceMatrix[3].xy-vec2(0.,${cy.toFixed(2)});float d=length(q);float k=smoothstep(aB*.72,aB*.72+.28,uReveal);
       float e=aR*k*${reach.toFixed(2)}+(.012+.075*uRipple)*(.5+.5*sin(d*13.-uT*5.))*(1.-.8*k*step(.01,aR))+.012*sin(aB*60.+uT);
       transformed.z+=step(.02,position.z)*max(e,0.);}`);
  };
  const im = new THREE.InstancedMesh(geo, plaster(i, { pins }), N), M4 = new THREE.Matrix4();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = y * w + x, px = (x + 0.5 - w / 2) * pitch + (y % 2 ? pitch * 0.25 : -pitch * 0.25), py = cy + (h / 2 - y - 0.5) * pitch; M4.makeTranslation(px, py, z0); im.setMatrixAt(n, M4); aR[n] = raw[n] / 255; aB[n] = clamp(0.75 * Math.hypot(px / 0.75, (py - cy - 0.1) / 1.25) + 0.35 * (Math.random() - 0.3)); }
  const aG = new Float32Array(N * 2), R = (x, y) => raw[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)] / 255; for (let n = 0; n < N; n++) { const x = n % w, y = floor(n / w), f = (reach / (2 * pitch)) * 0.62; aG[2 * n] = clamp(-(R(x + 1, y) - R(x - 1, y)) * f, -2.2, 2.2); aG[2 * n + 1] = clamp((R(x, y + 1) - R(x, y - 1)) * f, -2.2, 2.2); } geo.setAttribute("aG", new THREE.InstancedBufferAttribute(aG, 2)); geo.setAttribute("aR", new THREE.InstancedBufferAttribute(aR, 1)); geo.setAttribute("aB", new THREE.InstancedBufferAttribute(aB, 1));
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); im.customDepthMaterial.onBeforeCompile = pins; group.add(im);
  const W2 = w * pitch, H2 = h * pitch, mat = plaster(i), frame = roundedRect(W2 + 0.34, H2 + 0.34, 0.03); frame.holes.push(new THREE.Path(roundedRect(W2 + 0.05, H2 + 0.05, 0.01).getPoints(4).reverse()));
  group.add(mesh(extrude(frame, 0.2, 0.03), mat, 0, cy, 0), mesh(new THREE.PlaneGeometry(W2 + 0.1, H2 + 0.1), painted(i, "#3a3040", 0.9), 0, cy, z0 - 0.02));
  merge(group); const isPlaying = () => !audio.paused && !audio.ended; let finished = false; audio.addEventListener("ended", () => { finished = true; });
  return {
    group, center: [0, cy, 0.2], lamp: [-4.0, 3.5, 4.6, 0.31], view: { dist: 6.0, dz: 0.55, fov: 36, halfWidth: 1.5 }, status: () => (isPlaying() ? text.faceComing : finished ? text.faceImaginary : text.faceWaiting), buttonText: bust.buttonText, act() { finished = false; bust.act(); }, leave() { finished = false; },
    // The face comes forward as you listen, and sinks back into the wall as soon as you stop the voice
    animate(t, dt) { const d = audio.duration || 24.3, c = isPlaying() ? 0.06 + 1.0 * clamp(audio.currentTime / (d * 0.82)) : finished ? 1.06 : 0; seen.value = follow(seen.value, c, dt, isPlaying() || finished ? 2.2 : 0.9); ripple.value = follow(ripple.value, isPlaying() ? 0.25 + breath.value : 0, dt, 6); },
    paint(g, S, t, P) {
      const [x, y] = P(0, cy + 0.15, 0.4), [ex] = P(1.5, cy + 0.15, 0.4), R = abs(ex - x), k = smooth(seen.value), gr = g.createRadialGradient(x, y, 0, x, y, R), blend = (a, b) => `rgb(${a.map((v, n) => floor(v + (b[n] - v) * k)).join()})`;
      gr.addColorStop(0, blend([176, 150, 226], [255, 236, 224])); gr.addColorStop(0.55, blend([112, 84, 176], [238, 168, 196])); gr.addColorStop(0.86, blend([60, 38, 110], [128, 84, 196])); gr.addColorStop(1, "#0a0512"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    },
  };
}

/* 5. Ocab: the departures board, and the people waiting for the car */
export function departures(shuttle) {
  const i = 5, group = opposite(i), mat = plaster(i), COLS = 22, ROWS = 4, cw = 0.17, ch = 0.3, by = 2.46, bz = 0.16, h2 = ch * 0.45, N = COLS * ROWS;
  const tileMat = painted(i, "#979196", 0.8), xc = (c) => (c - (COLS - 1) / 2) * cw, yc = (l) => by + ((ROWS - 1) / 2 - l) * (ch + 0.035);
  group.add(mesh(extrude(roundedRect(COLS * cw + 0.26, ROWS * (ch + 0.035) + 0.24, 0.05), 0.12, 0.03), mat, 0, by, 0));
  const tile = extrude(roundedRect(cw * 0.93, h2, 0.01), 0.004, 0.002, 1), fixedFlaps = new THREE.InstancedMesh(tile, tileMat, N * 2), flap = new THREE.InstancedMesh(tile, tileMat, N), M4 = new THREE.Matrix4(), R4 = new THREE.Matrix4(); fixedFlaps.receiveShadow = flap.receiveShadow = flap.castShadow = true;
  for (let n = 0; n < N; n++) { const x = xc(n % COLS), y = yc(floor(n / COLS)); fixedFlaps.setMatrixAt(2 * n, M4.makeTranslation(x, y + h2 / 2 + 0.004, bz - 0.01)); fixedFlaps.setMatrixAt(2 * n + 1, M4.makeTranslation(x, y - h2 / 2 - 0.004, bz - 0.01)); } group.add(fixedFlaps, flap); flap.frustumCulled = fixedFlaps.frustumCulled = false;
  const boardText = (n) => text.board((k) => (n > k ? text.boarded : text.waiting), 60 / n).map((s) => [...s.normalize("NFC")].slice(0, COLS).join("").padEnd(COLS)).join("");
  const ALPHA = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", cells = [...boardText(1)].map((c) => ({ c, goal: c, left: 0, f: 1 })); let place = 0;
  const setBoard = (n) => { place = n; [...boardText(n)].forEach((c, k) => { const q = cells[k]; if (q.goal !== c) { q.goal = c; q.left = 4 + ((k * 7) % 5) + (k % COLS) * 0.4; } }); };
  // The sidewalk, the stop sign and the travelers
  group.add(plinth(4.7, 0.24, 1.3, mat, 1.35)); const signpost = turned([[0, 0], [0.17, 0], [0.17, 0.04], [0.035, 0.08], [0.035, 1.05], [0, 1.05]], mat, 28); signpost.position.set(-1.75, 0.24, 1.35); group.add(signpost);
  const roundSign = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 48), mat, -1.75, 1.42, 1.35); roundSign.rotation.x = Math.PI / 2; group.add(roundSign);
  const people = [0.05, 1.25].map((x, k) => { const g = new THREE.Group(), p = pawn(mat); p.scale.setScalar(1.95); const v = new THREE.Group(); v.add(mesh(extrude(roundedRect(0.34, 0.46, 0.05), 0.16, 0.02), mat, 0, 0.29, -0.08), limb([-0.09, 0.52, 0], [-0.09, 0.78, 0], 0.012, mat), limb([0.09, 0.52, 0], [0.09, 0.78, 0], 0.012, mat), limb([-0.09, 0.78, 0], [0.09, 0.78, 0], 0.018, mat)); for (const y of [0.2, 0.29, 0.38]) v.add(mesh(new THREE.BoxGeometry(0.3, 0.018, 0.02), mat, 0, y, 0.11)); v.position.set(0.52, 0.02, 0.12); v.rotation.y = -0.25; g.add(p, v); g.position.set(x, 0.24, 1.3); g.userData = { x, e: 1, rank: k + 2 }; group.add(g); return g; });
  // The plane, hung under the vault in the middle of the room
  const plane = new THREE.Group(), planeMat = plaster(i); plane.add((() => { const f = turned([[0, -1.15], [0.04, -1.12], [0.1, -0.95], [0.17, -0.6], [0.2, -0.2], [0.2, 0.55], [0.17, 0.85], [0.1, 1.05], [0, 1.13]], planeMat, 32); f.rotation.x = Math.PI / 2; f.rotation.z = Math.PI; return f; })());
  const wing = (pts, e, x, y, zz) => { const m = mesh(extrude(polygon(pts), e, 0.012, 2), planeMat, x, y, zz); m.rotation.x = Math.PI / 2; plane.add(m); return m; };
  wing([[0, 0.3], [1.35, -0.42], [1.35, -0.62], [0, -0.18]], 0.035, 0, 0, 0); wing([[0, 0.3], [0, -0.18], [-1.35, -0.62], [-1.35, -0.42]], 0.035, 0, 0, 0); wing([[0, -0.72], [0.48, -0.98], [0.48, -1.1], [0, -1.02]], 0.025, 0, 0.06, 0); wing([[0, -0.72], [0, -1.02], [-0.48, -1.1], [-0.48, -0.98]], 0.025, 0, 0.06, 0);
  const tailFin = mesh(extrude(polygon([[0.68, 0.1], [1.06, 0.1], [1.16, 0.55], [1.0, 0.55]]), 0.025, 0.01, 2), planeMat); tailFin.rotation.y = -Math.PI / 2; plane.add(tailFin); for (const s of [-1, 1]) { const m = mesh(new THREE.CapsuleGeometry(0.065, 0.2, 6, 20), planeMat, s * 0.55, -0.1, -0.02); m.rotation.x = Math.PI / 2; plane.add(m); }
  const wires = new THREE.Group(); for (const [x, zz] of [[-0.75, 0.2], [0.75, 0.2], [0, 0.75]]) wires.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.5, 6), planeMat, x, 0.85, zz)); plane.add(wires);
  plane.traverse((o) => { o.castShadow = false; }); const sky = new THREE.Group(); sky.position.set(0, 3.5, zc(i) + 0.4); sky.add(plane); people.forEach((p) => merge(p)); merge(plane); merge(group, people); const all = new THREE.Group(); all.add(group, sky);
  return {
    group: all, anchor: group, center: [0, 1.75, 0.7], lamp: [0.4, 2.6, 7.4, 0.33], gain: () => 1.7, view: { dist: 6.6, dz: 0.4, fov: 41, halfWidth: 2.2 }, status: shuttle.status, buttonText: shuttle.buttonText, act: shuttle.act,
    animate(t, dt) {
      if (shuttle.seats() !== place) setBoard(shuttle.seats());
      cells.forEach((q, k) => { if (q.left > 0 || q.f < 1) { q.f += dt * 13; if (q.f >= 1) { if (q.left > 0) { q.left -= 1; q.f = 0; q.c = q.left <= 0 ? q.goal : ALPHA[floor(Math.random() * ALPHA.length)]; } else q.f = 1; } } const a = q.f * Math.PI, x = xc(k % COLS), y = yc(floor(k / COLS)); R4.makeRotationX(a); M4.makeTranslation(x, y, bz + 0.003).multiply(R4).multiply(new THREE.Matrix4().makeTranslation(0, h2 / 2 + 0.004, 0)); flap.setMatrixAt(k, M4); }); flap.instanceMatrix.needsUpdate = true;
      for (const g of people) { const u = g.userData; u.e = follow(u.e, shuttle.seats() >= u.rank ? 0 : 1, dt, 3.2); const e = smooth(u.e); g.visible = e > 0.01; g.scale.setScalar(max(0.001, 0.4 + 0.6 * e) * (e < 0.15 ? e / 0.15 : 1)); g.position.set(u.x + (1 - e) * 1.2, 0.24 + 0.09 * abs(sin(e * 14)) * (e < 0.99 ? 1 : 0), 1.3 + (1 - e) * 1.9); }
      plane.rotation.set(0.1 + 0.03 * sin(t * 0.6), 0.1 * sin(t * 0.27), 0.1 * sin(t * 0.4)); sky.position.y = 3.5 + 0.05 * sin(t * 0.7);
    },
    paint(g, S, t, P) {
      const gr = g.createLinearGradient(0, P(0, 3.3, 0)[1], 0, P(0, 0, 1.9)[1]); gr.addColorStop(0, "#20317c"); gr.addColorStop(0.55, "#3a50b6"); gr.addColorStop(1, "#c98e71"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      onPlane(g, P, 0, by, bz + 0.006, () => {
        g.textAlign = "center"; g.fillStyle = "#0b0d14"; g.fillRect(-(COLS * cw * 50 + 9), -(ROWS * (ch + 0.035) * 50 + 8), COLS * cw * 100 + 18, ROWS * (ch + 0.035) * 100 + 16); setFont(g, 22, "Ysabeau");
        cells.forEach((q, k) => { const l = floor(k / COLS), x = xc(k % COLS) * 100, y = (by - yc(l)) * 100; g.fillStyle = "#1b1e29"; g.fillRect(x - cw * 45, y - ch * 45, cw * 90, ch * 90); if (q.c !== " ") { g.fillStyle = l === 3 ? "#ffc845" : k % COLS > 15 ? (q.goal === q.c && boardText(place).slice(l * COLS + 16, l * COLS + COLS).includes(text.boarded) ? "#7dffb0" : "#ffb48f") : "#fff"; g.fillText(q.c, x, y + 7.8); } g.fillStyle = "#06070b"; g.fillRect(x - cw * 45, y - 0.5, cw * 90, 1); });
      });
      onPlane(g, P, -1.75, 1.42, 1.39, () => { g.fillStyle = "#2443c9"; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; setFont(g, 17); g.fillText("Ocab", 0, 6); });
      for (const p of people) { const [x, y] = P(p.position.x, 0.9, 1.3), [ex] = P(p.position.x + 0.45, 0.9, 1.3); g.globalAlpha = smooth(p.userData.e); const q = g.createRadialGradient(x, y, 0, x, y, abs(ex - x) * 1.3); q.addColorStop(0, "#d9bf9b"); q.addColorStop(1, "rgba(201,150,112,0)"); g.fillStyle = q; g.fillRect(x - S * 0.2, y - S * 0.3, S * 0.4, S * 0.6); g.globalAlpha = 1; }
    },
  };
}

/* 6. The exit: the team on the left, the agent line on the right, the storeroom behind */
function sideWall(side) { const g = new THREE.Group(); g.position.set(side * HW, 0, zc(6)); g.rotation.y = -side * (Math.PI / 2); return g; }
export function agents() {
  const i = 6, group = sideWall(1), mat = plaster(i), h = 0.72, z = 1.15, robots = [], cubes = []; let shipped = 0;
  group.add(plinth(5.6, h, 0.95, mat, z + 0.02));
  const belt = mesh(extrude(roundedRect(5.3, 0.12, 0.06), 0.42, 0.012), mat, 0, h + 0.075, z - 0.04); group.add(belt); for (let n = 0; n < 24; n++) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 6), mat, -2.5 + n * 0.2175, h + 0.125, z + 0.17); r.rotation.x = Math.PI / 2; group.add(r); }
  const names = text.agents, X = [-1.55, 0, 1.55];
  X.forEach((x) => {
    const r = new THREE.Group(), body = mesh(extrude(roundedRect(0.56, 0.62, 0.14), 0.32, 0.05, 6), mat, 0, 0.62, -0.16), head = new THREE.Group(); r.add(body, mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 24), mat, 0, 1.02, 0));
    head.add(mesh(extrude(roundedRect(0.5, 0.36, 0.13), 0.3, 0.05, 6), mat, 0, 0.2, -0.15), mesh(extrude(roundedRect(0.38, 0.2, 0.08), 0.02, 0.008), mat, 0, 0.2, 0.2)); for (const s of [-1, 1]) { const o = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), mat, s * 0.3, 0.2, 0); o.rotation.z = Math.PI / 2; head.add(o); }
    head.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.07, 20), mat, 0, 0.45, 0)); head.position.y = 1.08; r.add(head);
    const arms = [-1, 1].map((s) => { const b = new THREE.Group(); b.position.set(s * 0.37, 0.82, 0); b.add(mesh(new THREE.SphereGeometry(0.085, 24, 16), mat), limb([0, 0, 0], [0, -0.26, 0.06], 0.048, mat), mesh(new THREE.SphereGeometry(0.06, 20, 14), mat, 0, -0.29, 0.07), limb([0, -0.29, 0.07], [-s * 0.1, -0.32, 0.36], 0.042, mat), mesh(new THREE.SphereGeometry(0.075, 20, 14), mat, -s * 0.12, -0.32, 0.42)); r.add(b); return b; });
    r.position.set(x, h - 0.32, z - 0.62); group.add(r); robots.push({ r, head, arms, hit: 0 });
  });
  // The MCP server: one wall socket, three cables
  const socket = new THREE.Group(); socket.add(mesh(extrude(roundedRect(1.7, 0.52, 0.09), 0.1, 0.035, 5), mat)); X.forEach((_, k) => { const x = -0.5 + k * 0.5; socket.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40).rotateX(Math.PI / 2), mat, x, 0, 0.14), mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 32).rotateX(Math.PI / 2), mat, x, 0, 0.24)); }); socket.position.set(0, 2.72, 0); group.add(socket);
  const cables = X.map((x, k) => { const a = -0.5 + k * 0.5, pts = [[a, 2.72, 0.3], [a, 2.6, 0.5], [a + (x - a) * 0.55, 2.28, 0.56], [x, 2.36, z - 0.62], [x, 1.9, z - 0.62]]; group.add(tube(pts, 0.024, mat, 60)); return new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); });
  const cube = extrude(roundedRect(0.27, 0.27, 0.04), 0.2, 0.025, 4), cross = extrude(polygon([[-0.03, -0.09], [0.03, -0.09], [0.03, -0.03], [0.09, -0.03], [0.09, 0.03], [0.03, 0.03], [0.03, 0.09], [-0.03, 0.09], [-0.03, 0.03], [-0.09, 0.03], [-0.09, -0.03], [-0.03, -0.03]]), 0.02, 0.006, 2);
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(), c = mesh(cross, mat, 0, 0, 0.13); g.add(mesh(cube, mat, 0, 0, -0.1), c); g.position.set(0, h + 0.33, z + 0.17); group.add(g); cubes.push({ g, c, u: n / 5, bug: false }); }
  robots.forEach((r) => { merge(r.head); r.arms.forEach((b) => merge(b)); }); merge(group, [...robots.flatMap((r) => [r.head, ...r.arms]), ...cubes.map((c) => c.g)]);
  const p = V(0, 0, 0);
  return {
    group, center: [0, 1.6, 0.6], lamp: [0.8, 2.9, 7.0, 0.36], view: { dist: 6.3, dz: 0.3, fov: 42, halfWidth: 2.35 }, status: () => (shipped ? text.bugsFixed(shipped) : text.lineRunning), act() { const c = cubes.filter((q) => q.u < 0.12 || q.u > 0.92).sort((a, b) => a.u - b.u)[0] || cubes.reduce((a, b) => (a.u < b.u ? a : b)); c.bug = true; },
    animate(t, dt) {
      if (reducedMotion.matches) dt = cubes.some((c) => c.bug) ? 0.016 : 0; for (const c of cubes) { const before = c.u; c.u += dt * 0.052; if (c.u >= 1) { c.u -= 1; if (c.bug) { c.bug = false; shipped++; this.onStatus?.(); } } const x = -2.75 + c.u * 5.5; c.g.position.x = x; const e = smooth(min(c.u, 1 - c.u) / 0.05); c.g.scale.setScalar(max(0.001, e)); c.done = X.filter((a) => x > a).length; c.g.rotation.z = c.bug && c.done < 2 ? 0.16 * sin(t * 17) : 0; c.c.visible = !c.bug || c.done >= 2; X.forEach((a, k) => { const q = (a + 2.75) / 5.5; if (before < q - 0.025 && c.u >= q - 0.025) robots[k].hit = 1; }); }
      robots.forEach((r, k) => { r.hit = max(0, r.hit - dt * 0.75); const a = sin(clamp(r.hit) * Math.PI); r.arms.forEach((b, s) => { b.rotation.x = -0.1 + 0.42 * a * (0.7 + 0.3 * sin(t * 14 + s * 2)); }); r.head.rotation.x = 0.1 + 0.22 * a; r.head.rotation.y = 0.18 * sin(t * 0.7 + k * 2) * (1 - a); });
    },
    paint(g, S, t, P) {
      g.fillStyle = "#454150"; g.fillRect(0, 0, S, S); const C = ["#ff8d6a", "#5f7dff", "#2fd0c8"];
      robots.forEach((r, k) => { const [x, y] = P(X[k], 1.2, 0.7), [ex] = P(X[k] + 0.75, 1.2, 0.7), R = abs(ex - x), q = g.createRadialGradient(x, y, R * 0.2, x, y, R); q.addColorStop(0, C[k]); q.addColorStop(1, "rgba(69,65,80,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); onPlane(g, P, X[k], 1.68, 0.76, () => { g.fillStyle = "#0c0f1a"; g.beginPath(); g.roundRect(-19, -10, 38, 20, 8); g.fill(); g.fillStyle = C[k]; const cl = sin(t * 1.1 + k * 2.4) > 0.985 ? 0.15 : 1; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 8, 0, 3.4, 4.6 * cl, 0, 0, TAU); g.fill(); } }); onPlane(g, P, X[k], 0.42, z + 0.02, () => { g.fillStyle = "#fff"; g.textAlign = "center"; setFont(g, 19); g.fillText(names[k], 0, 6); }); });
      onPlane(g, P, 0, 2.72, 0.16, () => { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-85, -26, 170, 52, 9); g.fill(); g.fillStyle = "#1d1716"; g.textAlign = "center"; }); onPlane(g, P, 0, 3.14, 0, () => { g.fillStyle = "#fff"; g.textAlign = "center"; setFont(g, 21); g.fillText(text.mcpServer, 0, 6); });
      cables.forEach((c, k) => { for (let n = 0; n < 5; n++) { c.getPoint((t * 0.32 + n / 5 + k * 0.07) % 1, p); const [x, y] = P(p.x, p.y, p.z + 0.02); g.fillStyle = "#fff6c2"; g.shadowColor = C[k]; g.shadowBlur = S * 0.012; g.beginPath(); g.arc(x, y, S * 0.0075, 0, TAU); g.fill(); } g.shadowBlur = 0; });
      for (const c of cubes) { const x = c.g.position.x; trace(g, P, [[x - 0.15, h + 0.17], [x + 0.15, h + 0.17], [x + 0.15, h + 0.49], [x - 0.15, h + 0.49]], z + 0.29); g.fillStyle = c.bug ? ["#ff2a1f", "#ff9a2e", "#3ddc84", "#3ddc84"][c.done] : "#f4f1ea"; g.fill(); }
    },
  };
}

export function team() {
  const i = 6, group = sideWall(-1), mat = plaster(i), people = []; let age = 9;
  group.add(plinth(4.9, 0.32, 1.9, mat, 1.92), plinth(4.9, 0.72, 1.0, mat, 1.0));
  const sizes = [1.0, 0.92, 1.08, 0.96, 1.03, 0.98, 1.06, 0.93, 1.02, 0.97];
  for (let n = 0; n < 10; n++) { const top = n < 5, p = pawn(mat), s = 1.62 * sizes[n]; p.scale.setScalar(s); const x = -1.9 + (n % 5) * 0.88 + (top ? 0 : 0.28), y = top ? 0.72 : 0.32, z = top ? 0.62 : 1.5; p.position.set(x, y, z); p.userData = { x, y, z, s }; group.add(p); people.push(p); }
  const panel = mesh(extrude(roundedRect(4.3, 1.42, 0.04), 0.06, 0.03), mat, 0, 2.62, 0); group.add(panel); for (const x of [-0.72, 0.72]) group.add(mesh(new THREE.BoxGeometry(0.02, 1.34, 0.03), mat, x, 2.62, 0.1));
  const C = ["#ffd23f", "#ff8d6a", "#7fd6ff", "#b6f09c", "#d9a8ff"], notes = Array.from({ length: 11 }, (_, n) => ({ n, col: n < 5 ? 0 : n < 8 ? 1 : 2, u: 1, de: null, x: 0, y: 0 })); let next = 2;
  const layoutNotes = (dt) => { for (let c = 0; c < 3; c++) notes.filter((m) => m.col === c).forEach((m, k) => { const x = -1.43 + c * 1.43 - 0.34 + (k % 3) * 0.36, y = 2.88 - floor(k / 3) * 0.36; if (!m.placed) { m.x = x; m.y = y; m.placed = true; } m.x = follow(m.x, x, dt, 3.4); m.y = follow(m.y, y, dt, 3.4); }); }; layoutNotes(0); people.forEach((p) => merge(p)); merge(group, people);
  return {
    group, center: [0, 1.75, 0.6], lamp: [-0.9, 2.8, 7.2, 0.34], view: { dist: 6.4, dz: 0.3, fov: 42, halfWidth: 2.35 }, status: () => "", act() { age = 0; },
    animate(t, dt) {
      age += reducedMotion.matches ? 0.016 : dt; if (t > next) { next = t + 2.6; const c = Math.random() < 0.5 ? 0 : 1, m = notes.find((q) => q.col === c) || notes.find((q) => q.col < 2); if (m) m.col++; else notes.forEach((q, k) => { q.col = k < 5 ? 0 : k < 8 ? 1 : 2; }); } layoutNotes(dt);
      people.forEach((p, n) => { const u = p.userData, a = clamp((age - (u.x + 1.9) * 0.34 - (n > 4 ? 0.12 : 0)) / 0.75), s = sin(a * Math.PI); p.position.y = u.y + 0.34 * s * (a < 1 ? 1 : 0) + 0.008 * sin(t * 1.6 + n * 1.9); p.scale.set(u.s * (1 - 0.06 * s), u.s * (1 + 0.14 * s), u.s * (1 - 0.06 * s)); p.rotation.y = 0.3 * sin(t * 0.5 + n * 2.1); });
    },
    paint(g, S, t, P) {
      g.fillStyle = "#6b6570"; g.fillRect(0, 0, S, S); people.forEach((p, n) => { const u = p.userData, y = p.position.y, [a, b] = P(u.x, y + 0.42 * u.s, u.z + 0.1), [ex] = P(u.x + 0.24 * u.s, y, u.z + 0.1), R = abs(ex - a), q = g.createRadialGradient(a, b, R * 0.3, a, b, R * 1.5); q.addColorStop(0, C[n % 5]); q.addColorStop(1, "rgba(107,101,112,0)"); g.fillStyle = q; g.fillRect(a - 2 * R, b - 2 * R, 4 * R, 4 * R); });
      onPlane(g, P, 0, 2.62, 0.09, () => { g.fillStyle = "#e9e5dc"; g.fillRect(-214, -71, 428, 142); g.fillStyle = "#1d1716"; g.textAlign = "center"; setFont(g, 17); text.columns.forEach((s, k) => g.fillText(s, -143 + k * 143, -50)); for (const m of notes) { g.save(); g.translate(m.x * 100, (2.62 - m.y) * 100); g.rotate(0.07 * sin(m.n * 5)); g.fillStyle = C[m.n % 5]; g.fillRect(-14.5, -14.5, 29, 29); g.fillStyle = "rgba(29,23,22,.55)"; for (let l = 0; l < 3; l++) g.fillRect(-10, -8 + l * 6.5, 12 + ((m.n * 5 + l * 7) % 9), 2); g.restore(); } });
    },
  };
}

export function storeroom(sources) {
  const i = 6, group = new THREE.Group(), mat = plaster(i), minis = []; let lamp = 1, lit = true; group.position.set(0, 0, endZ(6)); group.rotation.y = Math.PI;
  const farewell = word(text.goodbye, 0.4, 0.1, mat); farewell.position.set(0, 3.72, 0.02); group.add(farewell);
  const places = [[-3.55, 1.0], [-2.05, 1.0], [-3.55, 2.32], [2.05, 1.0], [3.55, 1.0], [2.05, 2.32]];
  places.forEach(([x, y]) => { group.add(mesh(extrude(roundedRect(1.15, 0.09, 0.02), 0.6, 0.015), mat, x, y - 0.06, 0.02)); for (const s of [-0.4, 0.4]) { const e = mesh(extrude(polygon([[0, 0], [0.42, 0], [0, -0.3]]), 0.05, 0.008, 2), mat, x + s, y - 0.12, 0.02); e.rotation.y = -Math.PI / 2; group.add(e); } });
  sources.forEach(({ group: src, k, dy = 0, dz = 0.1, room }, n) => {
    const c = src.clone(true), [x, y] = places[n]; c.position.set(0, dy, 0); c.rotation.set(0, 0, 0); const g = new THREE.Group(); g.add(c); g.scale.setScalar(k); g.position.set(x, y, dz); g.userData.mini = true; group.add(g);
    const zone = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.15, 0.8), new THREE.MeshBasicMaterial({ visible: false })); zone.position.set(x, y + 0.5, 0.3); zone.userData.room = room; group.add(zone); minis.push(zone); c.traverse((o) => { o.castShadow = o.receiveShadow = true; o.visible = true; }); merge(g);
  });
  // The little smart home
  const m = new THREE.Group(), wall = roundedRect(0.72, 0.42, 0.005); for (const [x, y, w, h] of [[-0.2, 0.03, 0.15, 0.17], [0.2, 0.03, 0.15, 0.17], [0, -0.05, 0.14, 0.29]]) wall.holes.push(new THREE.Path([[x - w / 2, y - h / 2], [x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2]].map(([a, b]) => new THREE.Vector2(a, b))));
  m.add(mesh(extrude(wall, 0.4, 0.006, 1), mat, 0, 0.21, 0.02), mesh(extrude(polygon([[-0.45, 0], [0.45, 0], [0, 0.34]]), 0.48, 0.012, 2), mat, 0, 0.42, -0.02), mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), mat, 0.24, 0.66, 0.2)); const glow = new THREE.MeshBasicMaterial({ color: "#000" }), v = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), glow); v.position.set(0, 0.22, 0.2); m.add(v); m.position.set(places[5][0], places[5][1], 0.08); group.add(m);
  for (const r of [0.1, 0.17, 0.24]) { const o = mesh(new THREE.TorusGeometry(r, 0.014, 10, 32, Math.PI / 2), mat, places[5][0] - 0.05, places[5][1] + 0.8, 0.28); o.rotation.z = Math.PI / 4; group.add(o); }
  merge(group, group.children.filter((o) => o.userData.mini));
  return {
    group, minis, center: [0, 1.95, 0.2], lamp: [0.6, 2.9, 7.2, 0.44], view: { dist: 5.7, dz: 0, fov: 52, halfWidth: 3.4 }, status: () => (lit ? text.lightsOn : text.lightsOff), buttonText: () => (lit ? text.turnOff : text.turnOn), act() { lit = !lit; },
    animate(t, dt) { lamp = follow(lamp, lit ? 1 : 0.02, dt, 7); glow.color.setRGB(2.6 * lamp, 1.5 * lamp, 0.5 * lamp); },
    paint(g, S, t, P) {
      g.fillStyle = "#4f4a55"; g.fillRect(0, 0, S, S); ["#5f8dff", "#ffb81f", "#2fd0c8", "#b48cff", "#ff8d6a", "#ffe0a0"].forEach((c, n) => { const [x, y] = P(places[n][0], places[n][1] + 0.42, 0.3), [ex] = P(places[n][0] + 0.72, places[n][1] + 0.42, 0.3), R = abs(ex - x), q = g.createRadialGradient(x, y, R * 0.35, x, y, R); q.addColorStop(0, c); q.addColorStop(1, "rgba(79,74,85,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); });
      const b = S / 9, d = (t * 26) % (b * 6), [, y0] = P(0, 4.2, 0), [, y1] = P(0, 3.62, 0); g.save(); g.beginPath(); g.rect(0, y0, S, y1 - y0); g.clip(); for (let n = -6; n < 16; n++) { g.fillStyle = ["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"][((n % 6) + 6) % 6]; g.fillRect(n * b + d, 0, b + 1, S); } g.restore();
    },
  };
}
