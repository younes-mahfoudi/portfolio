// Les vis-à-vis : ce que le visiteur découvre en tournant la tête.
// Même contrat que les moulages de oeuvres.js : { groupe, centre, lum, peindre, animer, etat, bouton, agir }.
import * as THREE from "three";
import { platre, HW, H, zc, finZ, D, SALLES, calme, souffle, temps, uN, mot, fondre } from "./musee.js";
import { mesh, extrude, rectRond, forme, socle, tracer, surPlan, police, clamp, normales, HOULE } from "./oeuvres.js";
import { FILMS } from "../data/films.js";
import { VISAGE } from "../data/visage.js";

const TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;
const lisse = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
const suit = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-dt * v));
function enFace(i) {
  const g = new THREE.Group(), c = SALLES[i].cote;
  g.position.set(-c * HW, 0, zc(i)); g.rotation.y = c > 0 ? Math.PI / 2 : -Math.PI / 2; return g;
}
// Un membre arrondi entre deux points
function os(a, b, r, mat) {
  const A = V(...a), B = V(...b), d = B.clone().sub(A), m = mesh(new THREE.CapsuleGeometry(r, d.length(), 6, 16), mat);
  m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m;
}
const tube = (pts, r, mat, n = 48) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), n, r, 10), mat);
const tour = (pts, mat, seg = 40) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
const peint = (i, couleur, rugueux = 0.55) => { const m = platre(i); m.color.set(couleur); m.roughness = rugueux; return m; };
const pion = (mat) => { const p = new THREE.Group(); p.add(tour([[0, 0], [0.2, 0], [0.2, 0.05], [0.13, 0.2], [0.075, 0.36], [0.06, 0.4], [0, 0.4]], mat, 32), mesh(new THREE.SphereGeometry(0.125, 28, 18), mat, 0, 0.47, 0)); return p; };

/* 0. L'entrée : derrière soi, la porte de la rue et de quoi essuyer les plâtres */
export function chantier() {
  const mat = platre(0), g = new THREE.Group(), jour = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.2, 1.7) }); g.position.set(0, 0, finZ(0)); g.rotation.y = Math.PI;
  const cadre = new THREE.Shape(); cadre.moveTo(-1.32, 0); cadre.lineTo(-1.32, 2.3); cadre.absarc(0, 2.3, 1.32, Math.PI, 0, true); cadre.lineTo(1.32, 0); cadre.lineTo(1.12, 0); cadre.lineTo(1.12, 2.3); cadre.absarc(0, 2.3, 1.12, 0, Math.PI, false); cadre.lineTo(-1.12, 0);
  g.add(mesh(extrude(cadre, 0.22, 0.03), mat));
  const imposte = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40, 0, Math.PI), jour); imposte.position.set(0, 2.38, 0.03); g.add(imposte);
  for (let n = 1; n < 6; n++) { const a = (n / 6) * Math.PI, m = mesh(new THREE.BoxGeometry(1.12, 0.045, 0.07), mat, cos(a) * 0.56, 2.38 + sin(a) * 0.56, 0.08); m.rotation.z = a; g.add(m); }
  g.add(mesh(new THREE.BoxGeometry(2.3, 0.1, 0.14), mat, 0, 2.35, 0.09));
  for (const s of [-1, 1]) {
    const v = new THREE.Group(); v.position.set(s * 1.12, 0, 0.06); v.rotation.y = s > 0 ? 0.16 : 0;
    v.add(mesh(extrude(rectRond(1.1, 2.28, 0.01), 0.07, 0.008), mat, -s * 0.55, 1.15, 0));
    for (const [y, h] of [[0.55, 0.72], [1.58, 1.0]]) { const p = rectRond(0.78, h, 0.02); p.holes.push(new THREE.Path(rectRond(0.66, h - 0.12, 0.02).getPoints(6).reverse())); v.add(mesh(extrude(p, 0.035, 0.012), mat, -s * 0.55, y, 0.08)); }
    v.add(mesh(new THREE.SphereGeometry(0.05, 24, 16), mat, -s * 1.0, 1.08, 0.16)); g.add(v);
  }
  const rai = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 2.26), jour); rai.position.set(0.02, 1.14, 0.035); g.add(rai);
  // L'échelle, les sacs, le seau et la truelle
  const e = new THREE.Group(); for (const x of [-0.26, 0.26]) e.add(os([x * 1.15, 0, 0], [x, 2.9, 0], 0.035, mat)); for (let n = 0; n < 9; n++) e.add(os([-0.27, 0.3 + n * 0.3, 0], [0.27, 0.3 + n * 0.3, 0], 0.022, mat));
  e.position.set(-2.75, 0, 0.95); e.rotation.x = -0.27; g.add(e);
  const sac = (x, y, z, r) => { const m = mesh(new THREE.SphereGeometry(0.5, 32, 20), mat, x, y, z), p = m.geometry.attributes.position; for (let n = 0; n < p.count; n++) { const f = (v, k) => Math.sign(v) * (abs(v) / 0.5) ** k * 0.5; p.setXYZ(n, f(p.getX(n), 0.45) * 0.92, f(p.getY(n), 0.7) * 0.34, f(p.getZ(n), 0.45) * 0.58); } m.geometry.computeVertexNormals(); m.rotation.y = r; g.add(m); };
  sac(2.3, 0.16, 0.85, 0.1); sac(2.22, 0.45, 0.82, -0.12); sac(2.36, 0.74, 0.86, 0.2);
  const seau = tour([[0, 0.02], [0.17, 0.02], [0.23, 0.42], [0.25, 0.42], [0.25, 0.44], [0.21, 0.44], [0.2, 0.3], [0, 0.32]], mat); seau.position.set(1.62, 0, 1.5); g.add(seau);
  const anse = mesh(new THREE.TorusGeometry(0.23, 0.012, 10, 40, Math.PI), mat, 1.62, 0.42, 1.5); anse.rotation.set(0.9, 0.5, 0); g.add(anse, os([1.7, 0.3, 1.45], [1.84, 0.74, 1.37], 0.025, mat));
  return { groupe: fondre(g), centre: [0, 1.7, 0], vue: { dist: 4.7, dz: 0, fov: 56, dx: 0.2 } };
}

/* 1. Projection Studio : le projecteur, sur son rail. C'est lui que le curseur déplace. */
export function projecteur(carte) {
  const i = 1, c = SALLES[i].cote, mat = platre(i), groupe = new THREE.Group(), x = -c * 2.75, z = zc(i), noir = peint(i, "#26222a", 0.4);
  for (const s of [-1, 1]) { const p = tour([[0, 0], [0.3, 0], [0.3, 0.05], [0.1, 0.12], [0.075, 0.2], [0.07, 0.78], [0.11, 0.86], [0, 0.86]], mat); p.position.set(x, 0, z + s * 1.85); groupe.add(p); }
  for (const d of [-0.11, 0.11]) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 4.3, 20), mat, x + d, 0.9, z); r.rotation.x = Math.PI / 2; groupe.add(r); }
  const chariot = new THREE.Group(); chariot.add(mesh(extrude(rectRond(0.46, 0.14, 0.04), 0.42, 0.02), mat, 0, 1.0, -0.21), mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.34, 28), mat, 0, 1.2, 0));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const r = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), noir, a * 0.15, 0.93, b * 0.16); r.rotation.z = Math.PI / 2; chariot.add(r); }
  chariot.position.set(x, 0, z); const mat2 = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 24), mat, 0, 1.3, 0); chariot.add(mat2); groupe.add(chariot);
  // Le corps : l'avant regarde +z, la lentille est exactement à l'origine de la lumière
  const tete = new THREE.Group(), boite = mesh(extrude(rectRond(0.92, 0.36, 0.09), 0.62, 0.035, 5), mat, -0.14, 0, -0.78); tete.add(boite);
  const cyl = (r, h, zz, m = mat, xx = 0, yy = 0, r2 = r) => { const o = mesh(new THREE.CylinderGeometry(r2, r, h, 48), m, xx, yy, zz); o.rotation.x = Math.PI / 2; tete.add(o); return o; };
  cyl(0.185, 0.1, -0.13); cyl(0.155, 0.16, -0.06, noir, 0, 0, 0.165); const bague = mesh(new THREE.TorusGeometry(0.155, 0.02, 14, 48), mat, 0, 0, 0.02); tete.add(bague);
  for (let n = 0; n < 7; n++) tete.add(mesh(extrude(rectRond(0.022, 0.2, 0.01), 0.02, 0.004), noir, -0.5 + n * 0.042, 0, -0.135));
  for (const s of [-1, 1]) for (let n = 0; n < 6; n++) { const f = mesh(new THREE.BoxGeometry(0.012, 0.17, 0.025), noir, s > 0 ? 0.325 : -0.605, 0, -0.62 + n * 0.06); tete.add(f); }
  cyl(0.055, 0.03, 0, mat, -0.3, 0, 0.05).rotation.x = 0; const molette = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.045, 32), mat, 0.12, 0.215, -0.42); tete.add(molette);
  tete.add(mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.07, 32), mat, -0.14, -0.23, -0.47));
  const verre = new THREE.ShaderMaterial({ uniforms: { uI: { value: carte }, uK: { value: 1 } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform sampler2D uI;uniform float uK;void main(){vec2 d=v-.5;vec3 c=pow(texture2D(uI,.5+d*vec2(-.8,.8)).rgb,vec3(2.2));gl_FragColor=vec4(c*2.6*uK+vec3(1.,.93,.82)*uK*1.6*exp(-dot(d,d)*26.),1.);}" });
  const oeil = new THREE.Mesh(new THREE.CircleGeometry(0.142, 40), verre); oeil.position.z = 0.03; tete.add(oeil);
  tete.traverse((o) => { o.castShadow = false; }); chariot.traverse((o) => { o.castShadow = false; }); groupe.add(tete);
  const cable = tube([[x, 0.98, z - 0.5], [x - c * 0.35, 0.5, z - 1.0], [x - c * 0.45, 0.05, z - 1.5], [x - c * 0.2, 0.03, z - 2.2], [x - c * 1.2, 0.03, z - 2.7], [-c * (HW - 0.35), 0.05, z - 2.6], [-c * (HW - 0.03), 0.3, z - 2.6]], 0.018, noir, 80); groupe.add(cable, mesh(extrude(rectRond(0.05, 0.24, 0.02), 0.2, 0.01), mat, -c * (HW - 0.02), 0.3, z - 2.7));
  fondre(tete); fondre(chariot, [mat2]); fondre(groupe, [tete, chariot]);
  const but = V(0, 0, 0);
  return {
    groupe, monde: [x, 1.62, z], vue: { p: [c * 2.6, 1.62, z + 2.3], fov: 42 }, profil: { monde: [c * 0.95, 1.55, z - 3], vue: { p: [c * 0.95, 1.62, z + 4.0], fov: 66, dx: 0 } },
    placer(ou, vers, k) { tete.position.copy(ou); tete.lookAt(but.copy(vers)); chariot.position.z = ou.z; chariot.position.x = ou.x; mat2.scale.y = max(0.05, ou.y - 0.27 - 1.2); mat2.position.y = 1.2 + mat2.scale.y / 2; verre.uniforms.uK.value = k; },
  };
}

/* Le faisceau : l'image projetée, rendue visible par la poussière de la salle */
export function faisceau(carte) {
  const g = new THREE.Group(), n = 0.03, s = [], P = [];
  for (const q of [n, 1]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(a * q, b * q, -q);
  s.push(0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5, 1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4);
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(s);
  const u = { uI: { value: carte }, uN, uK: { value: 0 }, uT: temps, uPx: { value: 1 } };
  const nuage = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: "varying vec3 vL;varying vec3 vO;varying vec3 vM;void main(){vL=position;vO=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;vM=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vM,1.);}",
    fragmentShader: `precision highp sampler3D;varying vec3 vL,vO,vM;uniform sampler2D uI;uniform sampler3D uN;uniform float uK,uT;uniform mat4 modelMatrix;
      float cote(float a,float b,float t){return a<0.?max(t,a/(a-b)):t;}
      void main(){vec3 o=vO,e=vL,d=e-o;float t0=0.;
        // on ne garde que la face de sortie du faisceau
        vec3 n=normalize(cross(dFdx(vL),dFdy(vL)));vec3 c=vec3(0.,0.,-.6);if(dot(n,c-e)<0.)n=-n;if(dot(n,d)>0.)discard;
        t0=cote(-o.z-o.x,-e.z-e.x,t0);t0=cote(-o.z+o.x,-e.z+e.x,t0);t0=cote(-o.z-o.y,-e.z-e.y,t0);t0=cote(-o.z+o.y,-e.z+e.y,t0);t0=cote(o.z+1.,e.z+1.,t0);t0=cote(-o.z-${n.toFixed(2)},-e.z-${n.toFixed(2)},t0);
        float L=length(vM-cameraPosition)*(1.-t0);vec3 vers=normalize(vM-cameraPosition),axe=normalize((modelMatrix*vec4(0.,0.,-1.,0.)).xyz);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=vec3(0.);
        for(int k=0;k<22;k++){vec3 p=o+d*mix(t0,1.,(float(k)+j)/22.);float q=max(-p.z,.02);vec2 a=p.xy/q;float r=length(a);
          vec3 w=(modelMatrix*vec4(p,1.)).xyz;float f=texture(uN,w*vec3(.16,.2,.16)+vec3(uT*.006,-uT*.004,0.)).r;f=.25+1.5*f*f;
          vec3 im=pow(texture2D(uI,a*.5+.5).rgb,vec3(2.2));s+=im*f*smoothstep(1.,.88,r)*(.10/(.045+q*q))*smoothstep(1.,.93,q);}
        float m=dot(vers,-axe),ph=.32/pow(1.36-1.2*m,1.5);
        gl_FragColor=vec4(s/22.*L*uK*(.10+ph),1.);}`,
  });
  const cone = new THREE.Mesh(geo, nuage); cone.frustumCulled = false; cone.renderOrder = 5;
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
  g.add(cone, points); const monde = new THREE.Group(); monde.add(g, halo); const a = V(0, 0, 0), b = V(0, 0, 0);
  return {
    groupe: monde,
    placer(cam, angle, long, k, regard, px) {
      monde.visible = k > 0.003; if (!monde.visible) return; const t = Math.tan(angle);
      g.position.copy(cam.position); g.quaternion.copy(cam.quaternion); g.scale.set(t * long, t * long, long); g.updateMatrixWorld(); u.uK.value = k; u.uPx.value = px;
      a.set(0, 0, -1).applyQuaternion(cam.quaternion); b.copy(regard.position).sub(cam.position); const l = b.length(), f = max(0, a.dot(b.normalize()));
      halo.position.copy(cam.position).addScaledVector(b, 0.12); halo.quaternion.copy(regard.quaternion); halo.scale.setScalar(2.6); halo.material.uniforms.uK.value = k * (0.12 + 0.88 * f ** 14) * min(1, l / 2);
    },
  };
}

/* 2. CHDK : la nature morte que l'appareil photographie, et les tirages au séchage */
export function sujet(app) {
  const i = 2, groupe = enFace(i), mat = platre(i), z = 1.05, h = 0.9, W = 640, HH = 480;
  groupe.add(socle(2.7, h, 1.35, mat, z + 0.02));
  const L = 28, fond = new THREE.PlaneGeometry(2.3, 1, 1, L), p = fond.attributes.position, haut = 2.5, r = 0.45;
  for (let n = 0; n < p.count; n++) { const s = (0.5 - p.getY(n)) * (haut - h - r + (Math.PI / 2) * r + 0.75); let y, zz; const a = haut - h - r; if (s < a) { y = haut - s; zz = 0.3; } else if (s < a + (Math.PI / 2) * r) { const q = (s - a) / r; y = h + r - sin(q) * r; zz = 0.3 + r - cos(q) * r; } else { y = h; zz = 0.3 + r + s - a - (Math.PI / 2) * r; } p.setXYZ(n, p.getX(n), y + 0.012, zz); }
  fond.computeVertexNormals(); const papier = peint(i, "#7fb7b4", 0.95); papier.side = THREE.DoubleSide; groupe.add(mesh(fond, papier));
  const rouleau = mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 24), mat, 0, haut + 0.02, 0.27); rouleau.rotation.z = Math.PI / 2; groupe.add(rouleau);
  const T = new THREE.Group(); T.position.set(0, h + 0.012, z); groupe.add(T);
  // Cruche et tulipes
  const bleu = peint(i, "#1d4fb0", 0.35), cruche = tour([[0, 0], [0.13, 0], [0.19, 0.08], [0.21, 0.2], [0.17, 0.34], [0.105, 0.43], [0.1, 0.49], [0.13, 0.55], [0.115, 0.55], [0.085, 0.49], [0, 0.45]], bleu); cruche.position.set(-0.3, 0, -0.12);
  const anse = mesh(new THREE.TorusGeometry(0.125, 0.02, 14, 32, Math.PI * 1.15), bleu, -0.475, 0.34, -0.12); anse.rotation.z = Math.PI * 0.42; T.add(cruche, anse);
  const vert = peint(i, "#3f7d3a"), fl = [["#d3231f", 0.02, 0.98, 0.05], ["#f2b705", -0.24, 0.9, 0.12], ["#e0557f", 0.2, 0.84, 0.14], ["#d3231f", -0.42, 0.76, -0.02], ["#f2b705", -0.12, 1.06, -0.1], ["#f4efe4", 0.12, 1.04, -0.12]];
  for (const [c, x, y, zz] of fl) {
    T.add(tube([[-0.3, 0.45, -0.12], [-0.3 + (x + 0.3) * 0.35, 0.45 + (y - 0.45) * 0.55, -0.12 + zz * 0.4], [x - 0.02, y, zz - 0.06]], 0.011, vert, 16));
    const f = new THREE.Group(), m = peint(i, c, 0.6); for (let n = 0; n < 6; n++) { const q = mesh(new THREE.SphereGeometry(0.06, 16, 12), m, cos((n / 6) * TAU) * 0.03, 0.055 + (n % 2) * 0.006, sin((n / 6) * TAU) * 0.03); q.scale.set(0.72, 1.35, 0.72); q.rotation.set(sin((n / 6) * TAU) * 0.2, 0, -cos((n / 6) * TAU) * 0.2); f.add(q); }
    f.position.set(x - 0.02, y - 0.02, zz - 0.06); f.rotation.set(zz * 1.6, 0, -(x + 0.2) * 0.9); T.add(f);
  }
  for (const [x, rz, ry] of [[-0.12, -0.55, 0.3], [-0.48, 0.6, -0.5], [-0.28, 0.12, 1.2]]) { const f = mesh(new THREE.SphereGeometry(0.2, 20, 14), vert, x, 0.68, -0.02); f.scale.set(0.18, 1, 0.05); f.rotation.set(0.25, ry, rz); T.add(f); }
  // Coupe d'oranges, citrons, pomme, bouteille, livres
  const coupe = tour([[0, 0], [0.1, 0], [0.09, 0.03], [0.05, 0.06], [0.16, 0.12], [0.25, 0.23], [0.262, 0.23], [0.262, 0.215], [0.18, 0.09], [0, 0.07]].map(([a, b]) => [a, b]), peint(i, "#f3efe6", 0.4)); coupe.position.set(0.33, 0, 0.05); T.add(coupe);
  const orange = peint(i, "#e8741a", 0.6), citron = peint(i, "#f1cd1c", 0.55), pomme = peint(i, "#b3171c", 0.3);
  for (const [x, y, zz] of [[0.25, 0.21, 0.1], [0.42, 0.21, 0.1], [0.33, 0.21, -0.06], [0.34, 0.33, 0.045]]) T.add(mesh(new THREE.SphereGeometry(0.093, 28, 20), orange, x, y, zz));
  const cit = (x, y, zz, ry) => { const m = tour([[0, -0.1], [0.018, -0.092], [0.05, -0.066], [0.068, 0], [0.05, 0.066], [0.018, 0.092], [0, 0.1]], citron, 28); m.position.set(x, y, zz); m.rotation.set(0, ry, Math.PI / 2); T.add(m); }; cit(0.02, 0.068, 0.32, 0.5); cit(0.16, 0.068, 0.42, -0.7);
  const pom = tour([[0, 0.02], [0.05, 0], [0.09, 0.05], [0.1, 0.1], [0.085, 0.16], [0.045, 0.18], [0, 0.155]], pomme, 32); pom.position.set(-0.24, 0, 0.36); T.add(pom, os([-0.24, 0.16, 0.36], [-0.225, 0.21, 0.36], 0.007, vert));
  const bout = tour([[0, 0], [0.09, 0], [0.095, 0.02], [0.095, 0.4], [0.07, 0.5], [0.034, 0.58], [0.034, 0.74], [0.042, 0.745], [0.042, 0.775], [0, 0.775]], peint(i, "#1f5b3a", 0.2)); bout.position.set(0.68, 0, -0.14); T.add(bout, (() => { const e = tour([[0.097, 0.13], [0.097, 0.31]], peint(i, "#efe3c4", 0.8)); e.position.copy(bout.position); return e; })());
  for (const [c, y, ry, w] of [["#6a3f9c", 0.03, 0.2, 0.42], ["#c2482d", 0.085, 0.05, 0.38]]) { const l = mesh(extrude(rectRond(w, 0.05, 0.008), 0.27, 0.004), peint(i, c, 0.8), -0.78, y, 0.05); l.rotation.y = ry; T.add(l); }
  // Le fil et les huit tirages
  const nTir = FILMS.length, ordre = [3, 4, 2, 5, 1, 6, 0, 7], large = 0.66, fy = (x) => 3.16 + 0.012 * x * x, tirages = [];
  groupe.add(tube(Array.from({ length: 13 }, (_, k) => { const x = -3 + k * 0.5; return [x, fy(x), 0.2]; }), 0.006, mat, 60));
  const noms = Object.assign(document.createElement("canvas"), { width: 512, height: 64 * nTir }), gn = noms.getContext("2d"), tn = new THREE.CanvasTexture(noms); tn.minFilter = THREE.LinearFilter; tn.generateMipmaps = false;
  const etiquettes = () => { gn.fillStyle = "#fff"; gn.fillRect(0, 0, 512, 64 * nTir); gn.fillStyle = "#2a2320"; gn.textAlign = "center"; police(gn, 40, "Ysabeau"); FILMS.forEach((f, n) => gn.fillText(f.name, 256, n * 64 + 45)); tn.needsUpdate = true; }; document.fonts.load("700 40px Ysabeau").then(etiquettes, etiquettes); etiquettes();
  ordre.forEach((place, n) => {
    const x = (place - 3.5) * large, y = fy(x), g = new THREE.Group(), cible = new THREE.WebGLRenderTarget(W, HH, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uI: { value: cible.texture }, uN: { value: tn }, uV: { value: 0 }, uL: { value: n } }, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 v;uniform sampler2D uI,uN;uniform float uV,uL;void main(){vec2 p=(v-vec2(.05,.19))/vec2(.9,.76);vec3 c=vec3(.80,.78,.73);
        if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec3 i=pow(texture2D(uI,p).rgb,vec3(2.2));float g=smoothstep(0.,1.,uV*1.6-dot(i,vec3(.3))*.6);c=mix(vec3(.62,.58,.47),i*1.12,g);}
        else if(v.y<.17&&v.y>.03){vec2 q=vec2((v.x-.5)*1.15+.5,(v.y-.03)/.14);vec3 t=texture2D(uN,vec2(q.x,1.-(uL+1.-q.y)/${nTir}.)).rgb;c*=pow(t,vec3(2.2));}
        gl_FragColor=vec4(gl_FrontFacing?c:vec3(.6,.57,.52),1.);}` });
    const f = new THREE.PlaneGeometry(0.6, 0.53, 10, 1), q = f.attributes.position; for (let k = 0; k < q.count; k++) { const u = q.getX(k) / 0.3; q.setXYZ(k, q.getX(k), q.getY(k) - 0.265, 0.018 * u * u + (q.getY(k) < 0 ? 0.02 * u * u : 0)); }
    g.add(new THREE.Mesh(f, m)); g.position.set(x, y, 0.2); g.scale.setScalar(0.001); groupe.add(g);
    for (const s of [-1, 1]) groupe.add(mesh(new THREE.BoxGeometry(0.022, 0.075, 0.03), mat, x + s * 0.17, y - 0.008, 0.2));
    tirages.push({ g, m, cible, ne: -1, balance: 0 });
  });
  fondre(groupe); const oeilPhoto = new THREE.PerspectiveCamera(13.4, W / HH, 0.5, 14);
  return {
    groupe, centre: [0, 1.95, 0.9], lum: [-1.5, 3.2, 6.4, 0.36], vue: { dist: 6.4, dz: 0.5, fov: 39 }, etat: () => (app.film() < 0 ? "Huit pellicules à essayer" : app.etat()), bouton: () => "Photographier", agir: () => app.agir(true),
    oeilPhoto, L: V(0.05, 1.45, 1.0), tirage(n, t) { const T = tirages[n]; T.ne = t; T.age = 0; T.balance = calme.matches ? 0 : 1; return T.cible; },
    animer(t, dt) { for (const T of tirages) { if (T.ne < 0) continue; const a = (T.age += dt); T.g.scale.setScalar(max(0.001, lisse(a / 0.35))); T.m.uniforms.uV.value = clamp((a - 0.3) / 1.6); T.balance *= Math.exp(-dt * 0.9); T.g.rotation.x = 0.04 + sin(a * 5.2) * 0.32 * T.balance; } },
    peindre(g, S, t, P) { const [x, y] = P(0, 1.7, 0.8), gr = g.createRadialGradient(x, y, S * 0.1, x, y, S * 0.6); gr.addColorStop(0, "#fff6e6"); gr.addColorStop(0.6, "#e9d8bd"); gr.addColorStop(1, "#4a3a28"); g.fillStyle = gr; g.fillRect(0, 0, S, S); },
  };
}

/* 3. Surf Lacanau : la vague du jour, à l'échelle du surfeur */
const PROFILS = [
  [[0, 0.2], [0.3, 0.3], [0.6, 0.44], [0.82, 0.53], [0.95, 0.56], [1.05, 0.55], [1.12, 0.53], [1.17, 0.505], [1.22, 0.475], [1.28, 0.44], [1.36, 0.385], [1.46, 0.31], [1.6, 0.2], [1.85, 0.1], [2.35, 0.05]],
  [[0, 0.2], [0.3, 0.38], [0.58, 0.65], [0.78, 0.86], [0.92, 0.96], [1.03, 0.98], [1.1, 0.95], [1.12, 0.9], [1.12, 0.82], [1.12, 0.72], [1.14, 0.56], [1.2, 0.36], [1.36, 0.17], [1.72, 0.08], [2.35, 0.045]],
  [[0, 0.2], [0.33, 0.44], [0.62, 0.8], [0.9, 1.02], [1.22, 1.09], [1.55, 1.0], [1.76, 0.74], [1.66, 0.82], [1.42, 0.92], [1.14, 0.84], [1.0, 0.6], [1.03, 0.34], [1.2, 0.15], [1.6, 0.07], [2.35, 0.04]],
  [[0, 0.2], [0.33, 0.38], [0.62, 0.62], [0.95, 0.76], [1.3, 0.74], [1.62, 0.58], [1.84, 0.36], [1.9, 0.27], [1.94, 0.22], [1.97, 0.18], [2.0, 0.15], [2.04, 0.12], [2.1, 0.09], [2.2, 0.06], [2.35, 0.04]],
];
export function vague(montre) {
  const i = 3, groupe = enFace(i), mat = platre(i, { double: true }), NX = 76, M = 60, X = 2.85, base = 0.16; let amp = HOULE[0][2];
  const cr = (a, b, c, d, u) => 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u);
  const cles = PROFILS.map((K) => Array.from({ length: M }, (_, m) => { const u = (m / (M - 1)) * (K.length - 1), k = min(K.length - 2, floor(u)), f = u - k, at = (n) => K[clamp(n, 0, K.length - 1)]; return [0, 1].map((e) => cr(at(k - 1)[e], at(k)[e], at(k + 1)[e], at(k + 2)[e], f)); })).map((K) => Float32Array.from(K.flat())), arche = Float32Array.from({ length: M }, (_, m) => sin((m / (M - 1)) * Math.PI));
  const pos = new Float32Array((NX + 3) * M * 3), idx = []; for (let a = 0; a < NX + 2; a++) for (let m = 0; m < M - 1; m++) { const q = a * M + m; idx.push(q, q + 1, q + M, q + 1, q + M + 1, q + M); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pos.length), 3)); geo.setIndex(idx); mat.color.set("#bfdbe2"); const eau = mesh(geo, mat); eau.frustumCulled = false; groupe.add(eau, socle(6.0, base, 2.55, mat, 1.28));
  const etapes = [[-2.9, 3], [-2.1, 2.75], [-1.45, 2.15], [-0.6, 1.95], [0.15, 1.35], [0.8, 0.95], [1.7, 0.35], [2.6, 0], [4, 0]];
  const phase = (x) => { let k = 0; while (k < etapes.length - 2 && x > etapes[k + 1][0]) k++; const [a, p] = etapes[k], [b, q] = etapes[k + 1]; return p + (q - p) * lisse((x - a) / (b - a)) * 0.6 + (q - p) * clamp((x - a) / (b - a)) * 0.4; };
  const point = (x, m, t, o) => {
    const f = clamp(phase(x + 0.16 * sin(t * 0.42)), 0, 2.999), k = floor(f), u = f - k, m0 = min(M - 2, floor(m)), fm = m - m0, K = cles[k], N = cles[k + 1], c = 2 * m0, a0 = K[c] + (K[c + 2] - K[c]) * fm, a1 = K[c + 1] + (K[c + 3] - K[c + 1]) * fm, b0 = N[c] + (N[c + 2] - N[c]) * fm, b1 = N[c + 1] + (N[c + 3] - N[c + 1]) * fm, A = amp / 450, s = m / (M - 1);
    const env = (0.62 + 0.38 * lisse((2.75 - x) / 1.9)) * (1 - 0.12 * lisse((-1.7 - x) / 1.1)), ride = 0.012 * sin(s * 46 - t * 3.2 + x * 4.5 + sin(x * 2.3) * 2) * sin(s * Math.PI) + (f > 2.05 ? (f - 2.05) * 0.075 * sin(x * 13 + s * 31 + t * 1.6) * sin(x * 7 - s * 19 - t * 2.1) * sin(s * Math.PI) : 0);
    o[0] = x + 0.06 * sin(s * 5 + x * 1.7); o[1] = base + (a1 + (b1 - a1) * u + ride) * 2.42 * A * env; o[2] = 0.02 + (a0 + (b0 - a0) * u + ride * 0.7) * (0.68 + 0.32 * A); return o;
  };
  const o = [0, 0, 0], xs = (a) => -X + (2 * X * a) / NX;
  const former = (t) => {
    // Même calcul que point(), mais tout ce qui ne dépend que de x est sorti de la boucle
    const A = amp / 450, Z = 0.68 + 0.32 * A;
    for (let a = 0; a <= NX; a++) {
      const x = xs(a), f = clamp(phase(x + 0.16 * sin(t * 0.42)), 0, 2.999), k = floor(f), u = f - k, K = cles[k], N = cles[k + 1], Y = 2.42 * A * (0.62 + 0.38 * lisse((2.75 - x) / 1.9)) * (1 - 0.12 * lisse((-1.7 - x) / 1.1)), c = x * 4.5 + sin(x * 2.3) * 2 - t * 3.2, e = f > 2.05 ? (f - 2.05) * 0.075 : 0;
      for (let m = 0, q = (a + 1) * M * 3; m < M; m++, q += 3) { const s = m / (M - 1), r = arche[m] * (0.012 * sin(s * 46 + c) + (e ? e * sin(x * 13 + s * 31 + t * 1.6) * sin(x * 7 - s * 19 - t * 2.1) : 0)); pos[q] = x + 0.06 * sin(s * 5 + x * 1.7); pos[q + 1] = base + (K[2 * m + 1] + (N[2 * m + 1] - K[2 * m + 1]) * u + r) * Y; pos[q + 2] = 0.02 + (K[2 * m] + (N[2 * m] - K[2 * m]) * u + r * 0.7) * Z; }
    }
    for (let m = 0; m < M; m++) for (const [r, s] of [[0, 1], [NX + 2, NX + 1]]) { const q = (r * M + m) * 3, w = (s * M + m) * 3; pos[q] = pos[w]; pos[q + 1] = base; pos[q + 2] = pos[w + 2]; }
    geo.attributes.position.needsUpdate = true; normales(geo, NX + 3, M, -1);
  };
  // L'écume : des billes de plâtre arrachées à la lèvre
  const NB = 520, billes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), platre(i), NB), gr = Array.from({ length: NB }, () => Array.from({ length: 6 }, Math.random)), M4 = new THREE.Matrix4(); billes.castShadow = billes.receiveShadow = true; billes.frustumCulled = false; groupe.add(billes);
  const levre = Math.round((6 / 14) * (M - 1)), ecume = (t) => gr.forEach((s, n) => {
    const gicle = n < 330, x = gicle ? -2.5 + s[0] * 2.9 : -2.8 + s[0] * 1.5, A = amp / 450, u = (t * (0.35 + 0.3 * s[1]) + s[2]) % 1; let r;
    if (gicle) { point(x, levre, t, o); const v = 0.25 + s[3] * 0.75; o[0] += (s[4] - 0.62) * 0.55 * u; o[1] += (v * u * 0.75 - 1.5 * u * u) * A + 0.02; o[2] += (0.1 + s[5] * 0.55) * u; r = (0.012 + 0.034 * s[1] ** 2) * (1 - u * 0.55) * (o[1] < base ? 0 : 1); }
    else { point(x, Math.round((5 + 7 * s[3]) / 14 * (M - 1)), t, o); o[1] += 0.02 + 0.05 * abs(sin(t * 1.4 + s[2] * 9)); o[2] += 0.05 * s[5]; r = 0.025 + 0.055 * s[1] ** 2; }
    M4.makeScale(r, r, r).setPosition(o[0], o[1], o[2]); billes.setMatrixAt(n, M4);
  });
  // Le surfeur
  const sf = new THREE.Group(), pl = mesh(new THREE.SphereGeometry(1, 40, 16), platre(i)); pl.scale.set(0.56, 0.022, 0.125); pl.position.y = 0.02; sf.add(pl);
  const ms = platre(i); [[[-0.24, 0.06, 0.02], [-0.1, 0.25, 0.1], 0.042], [[-0.1, 0.25, 0.1], [-0.05, 0.42, -0.04], 0.05], [[0.2, 0.06, 0], [0.2, 0.27, 0.09], 0.042], [[0.2, 0.27, 0.09], [0.0, 0.43, -0.04], 0.05], [[-0.02, 0.45, -0.04], [0.1, 0.68, 0.05], 0.072], [[0.12, 0.72, 0.05], [0.3, 0.66, 0.16], 0.031], [[0.3, 0.66, 0.16], [0.47, 0.74, 0.12], 0.026], [[0.06, 0.73, 0.02], [-0.14, 0.76, -0.08], 0.031], [[-0.14, 0.76, -0.08], [-0.31, 0.68, -0.04], 0.026]].forEach(([a, b, r]) => sf.add(os(a, b, r, ms))); sf.add(mesh(new THREE.SphereGeometry(0.075, 28, 20), ms, 0.17, 0.86, 0.09)); groupe.add(sf);
  const a = [0, 0, 0], b = [0, 0, 0], u1 = V(0, 0, 0), u2 = V(0, 0, 0), u3 = V(0, 0, 0), mB = new THREE.Matrix4(), q0 = new THREE.Quaternion();
  const poser = (t) => { const x = 0.62 + 0.14 * sin(t * 0.55), m = (10.5 / 14) * (M - 1) + 1.2 * sin(t * 0.8); point(x, m, t, o); point(x + 0.12, m + 1, t, a); point(x, m + 3, t, b); u1.set(a[0] - o[0], a[1] - o[1], a[2] - o[2]).normalize(); u3.set(b[0] - o[0], b[1] - o[1], b[2] - o[2]).normalize(); u2.crossVectors(u3, u1).normalize(); if (u2.y < 0) u2.negate(); u2.lerp(V(0, 1, 0), 0.45).normalize(); u3.crossVectors(u1, u2).normalize(); u1.crossVectors(u2, u3); mB.makeBasis(u1, u2, u3); sf.quaternion.slerp(q0.setFromRotationMatrix(mB), 0.25); sf.position.set(o[0], o[1] + 0.015, o[2]); };
  fondre(sf); fondre(groupe, [eau, sf]); former(0); ecume(0); for (let k = 0; k < 30; k++) poser(0);
  return {
    groupe, centre: [0, 1.5, 0.9], lum: [1.7, 3.3, 7.2, 0.37], vue: { dist: 6.5, dz: -0.7, fov: 42 }, etat: montre.etat, agir: montre.agir,
    animer(t, dt) { amp = suit(amp, HOULE[montre.jour()][2], dt, 1.6); former(t); ecume(t); billes.instanceMatrix.needsUpdate = true; poser(t); },
    peindre(g, S, t, P) {
      const y0 = P(0, base, 1.6)[1], y1 = P(0, base + (2.7 * amp) / 450, 1.2)[1], gr = g.createLinearGradient(0, y1, 0, y0); gr.addColorStop(0, "#d6fff2"); gr.addColorStop(0.2, "#58dccf"); gr.addColorStop(0.55, "#1383bd"); gr.addColorStop(1, "#0a3f86"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      const nuit = g.createLinearGradient(0, y1 - S * 0.16, 0, y1 - S * 0.01); nuit.addColorStop(0, "rgba(3,16,22,.92)"); nuit.addColorStop(1, "rgba(3,16,22,0)"); g.fillStyle = nuit; g.fillRect(0, 0, S, y1);
      // Les filets d'eau remontent la face, tracés sur la surface même
      const ligne = (m, x0, x1, dec) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const x = x0 + ((x1 - x0) * k) / 40; point(x, clamp(m + dec * (sin(x * 1.7 + m * 0.9) + 0.4 * sin(x * 4.1 - m)), 0, M - 1), t, o); const [u, v] = P(o[0], o[1], o[2]); k ? g.lineTo(u, v) : g.moveTo(u, v); } g.stroke(); };
      g.lineCap = "round"; for (let n = 0; n < 11; n++) { const s = 1 - ((n / 11 + t * 0.045) % 1), m = (6.4 + s * 7.2) / 14 * (M - 1); g.strokeStyle = `rgba(225,255,250,${0.6 * sin((1 - s) * Math.PI) ** 0.8})`; g.lineWidth = S * (0.0022 + 0.003 * ((n * 7) % 5) / 5); ligne(m, -2.6 + 0.9 * sin(n * 2.3) ** 2, 2.7 - 1.6 * sin(n * 1.7) ** 2, 1.5); }
      g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = S * 0.017; ligne(levre, -2.8, 0.7, 0.8); g.lineWidth = S * 0.007; ligne(levre - 5, -2.8, 1.3, 1);
    },
  };
}

/* 4. Reveal : un mur de tiges d'où sort un visage, à mesure qu'on écoute */
export function mur(buste, audio) {
  const i = 4, groupe = enFace(i), { w, h } = VISAGE, pas = 0.0282, N = w * h, z0 = 0.1, cy = 1.72, prof = 0.62, vu = { value: 0 }, onde = { value: 0 };
  const brut = Uint8Array.from(atob(VISAGE.z), (c) => c.charCodeAt(0)), aR = new Float32Array(N), aB = new Float32Array(N);
  const r = pas * 0.47, K = 6, P = [], Q = [], I = []; for (const [zz, n] of [[0, 0], [0.03, 0.75]]) for (let k = 0; k < K; k++) { const a = (k / K) * TAU; P.push(cos(a) * r, sin(a) * r, zz); const l = Math.hypot(1, n); Q.push(cos(a) / l, sin(a) / l, n / l); } P.push(0, 0, 0.03 + r * 0.55); Q.push(0, 0, 1);
  for (let k = 0; k < K; k++) { const b = (k + 1) % K; I.push(k, b, K + b, k, K + b, K + k, K + k, K + b, 2 * K); }
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(Q, 3)); geo.setIndex(I);
  const tiges = (sh) => {
    Object.assign(sh.uniforms, { uVu: vu, uOnde: onde, uT: temps });
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aR,aB;uniform float uVu,uOnde,uT;").replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n{float k=smoothstep(aB*.72,aB*.72+.28,uVu);objectNormal=normalize(vec3(objectNormal.xy*(1.-.55*k),objectNormal.z)+vec3(aG*k*step(.02,position.z),0.));}").replace("attribute float aR,aB;", "attribute float aR,aB;attribute vec2 aG;").replace("#include <begin_vertex>", `#include <begin_vertex>
      {vec2 q=instanceMatrix[3].xy-vec2(0.,${cy.toFixed(2)});float d=length(q);float k=smoothstep(aB*.72,aB*.72+.28,uVu);
       float e=aR*k*${prof.toFixed(2)}+(.012+.075*uOnde)*(.5+.5*sin(d*13.-uT*5.))*(1.-.8*k*step(.01,aR))+.012*sin(aB*60.+uT);
       transformed.z+=step(.02,position.z)*max(e,0.);}`);
  };
  const im = new THREE.InstancedMesh(geo, platre(i, { tiges }), N), M4 = new THREE.Matrix4();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = y * w + x, px = (x + 0.5 - w / 2) * pas + (y % 2 ? pas * 0.25 : -pas * 0.25), py = cy + (h / 2 - y - 0.5) * pas; M4.makeTranslation(px, py, z0); im.setMatrixAt(n, M4); aR[n] = brut[n] / 255; aB[n] = clamp(0.75 * Math.hypot(px / 0.75, (py - cy - 0.1) / 1.25) + 0.35 * (Math.random() - 0.3)); }
  const aG = new Float32Array(N * 2), R = (x, y) => brut[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)] / 255; for (let n = 0; n < N; n++) { const x = n % w, y = floor(n / w), f = (prof / (2 * pas)) * 0.62; aG[2 * n] = clamp(-(R(x + 1, y) - R(x - 1, y)) * f, -2.2, 2.2); aG[2 * n + 1] = clamp((R(x, y + 1) - R(x, y - 1)) * f, -2.2, 2.2); } geo.setAttribute("aG", new THREE.InstancedBufferAttribute(aG, 2)); geo.setAttribute("aR", new THREE.InstancedBufferAttribute(aR, 1)); geo.setAttribute("aB", new THREE.InstancedBufferAttribute(aB, 1));
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); im.customDepthMaterial.onBeforeCompile = tiges; groupe.add(im);
  const W2 = w * pas, H2 = h * pas, mat = platre(i), cadre = rectRond(W2 + 0.34, H2 + 0.34, 0.03); cadre.holes.push(new THREE.Path(rectRond(W2 + 0.05, H2 + 0.05, 0.01).getPoints(4).reverse()));
  groupe.add(mesh(extrude(cadre, 0.2, 0.03), mat, 0, cy, 0), mesh(new THREE.PlaneGeometry(W2 + 0.1, H2 + 0.1), peint(i, "#3a3040", 0.9), 0, cy, z0 - 0.02));
  fondre(groupe); const joue = () => !audio.paused && !audio.ended; let fini = false; audio.addEventListener("ended", () => { fini = true; });
  return {
    groupe, centre: [0, cy, 0.2], lum: [-4.0, 3.5, 4.6, 0.31], vue: { dist: 6.0, dz: 0.55, fov: 36, demi: 1.5 }, etat: () => (joue() ? "Le visage sort du mur" : fini ? "Visage imaginaire" : "Il attend votre écoute"), bouton: buste.bouton, agir() { fini = false; buste.agir(); }, quitter() { fini = false; },
    // Le visage avance avec l'écoute et rentre dans le mur dès qu'on coupe la voix
    animer(t, dt) { const d = audio.duration || 24.3, c = joue() ? 0.06 + 1.0 * clamp(audio.currentTime / (d * 0.82)) : fini ? 1.06 : 0; vu.value = suit(vu.value, c, dt, joue() || fini ? 2.2 : 0.9); onde.value = suit(onde.value, joue() ? 0.25 + souffle.value : 0, dt, 6); },
    peindre(g, S, t, P) {
      const [x, y] = P(0, cy + 0.15, 0.4), [ex] = P(1.5, cy + 0.15, 0.4), R = abs(ex - x), k = lisse(vu.value), gr = g.createRadialGradient(x, y, 0, x, y, R), mel = (a, b) => `rgb(${a.map((v, n) => floor(v + (b[n] - v) * k)).join()})`;
      gr.addColorStop(0, mel([176, 150, 226], [255, 236, 224])); gr.addColorStop(0.55, mel([112, 84, 176], [238, 168, 196])); gr.addColorStop(0.86, mel([60, 38, 110], [128, 84, 196])); gr.addColorStop(1, "#0a0512"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
    },
  };
}

/* 5. Ocab : le tableau des départs, et ceux qui attendent la voiture */
export function depart(navette) {
  const i = 5, groupe = enFace(i), mat = platre(i), COL = 22, LIG = 4, cw = 0.17, ch = 0.3, by = 2.46, bz = 0.16, h2 = ch * 0.45, N = COL * LIG;
  const tuiles = peint(i, "#979196", 0.8), xc = (c) => (c - (COL - 1) / 2) * cw, yc = (l) => by + ((LIG - 1) / 2 - l) * (ch + 0.035);
  groupe.add(mesh(extrude(rectRond(COL * cw + 0.26, LIG * (ch + 0.035) + 0.24, 0.05), 0.12, 0.03), mat, 0, by, 0));
  const tuile = extrude(rectRond(cw * 0.93, h2, 0.01), 0.004, 0.002, 1), fixe = new THREE.InstancedMesh(tuile, tuiles, N * 2), volet = new THREE.InstancedMesh(tuile, tuiles, N), M4 = new THREE.Matrix4(), R4 = new THREE.Matrix4(); fixe.receiveShadow = volet.receiveShadow = volet.castShadow = true;
  for (let n = 0; n < N; n++) { const x = xc(n % COL), y = yc(floor(n / COL)); fixe.setMatrixAt(2 * n, M4.makeTranslation(x, y + h2 / 2 + 0.004, bz - 0.01)); fixe.setMatrixAt(2 * n + 1, M4.makeTranslation(x, y - h2 / 2 - 0.004, bz - 0.01)); } groupe.add(fixe, volet); volet.frustumCulled = fixe.frustumCulled = false;
  const texte = (n) => [`10:05 LISBONNE  À BORD`, `10:20 MARRAKECH ${n > 1 ? "À BORD" : "ATTEND"}`, `10:35 ROME      ${n > 2 ? "À BORD" : "ATTEND"}`, `PRIX PAR PERSONNE  ${60 / n}€`].map((s) => [...s.normalize("NFC")].slice(0, COL).join("").padEnd(COL)).join("");
  const ALPHA = " ABCDEFGHIKLMNOPRSTUV0123456789", cases = [...texte(1)].map((c) => ({ c, vise: c, reste: 0, f: 1 })); let place = 0;
  const viser = (n) => { place = n; [...texte(n)].forEach((c, k) => { const q = cases[k]; if (q.vise !== c) { q.vise = c; q.reste = 4 + ((k * 7) % 5) + (k % COL) * 0.4; } }); };
  // Le trottoir, la borne et les voyageurs
  groupe.add(socle(4.7, 0.24, 1.3, mat, 1.35)); const borne = tour([[0, 0], [0.17, 0], [0.17, 0.04], [0.035, 0.08], [0.035, 1.05], [0, 1.05]], mat, 28); borne.position.set(-1.75, 0.24, 1.35); groupe.add(borne);
  const rond = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 48), mat, -1.75, 1.42, 1.35); rond.rotation.x = Math.PI / 2; groupe.add(rond);
  const gens = [0.05, 1.25].map((x, k) => { const g = new THREE.Group(), p = pion(mat); p.scale.setScalar(1.95); const v = new THREE.Group(); v.add(mesh(extrude(rectRond(0.34, 0.46, 0.05), 0.16, 0.02), mat, 0, 0.29, -0.08), os([-0.09, 0.52, 0], [-0.09, 0.78, 0], 0.012, mat), os([0.09, 0.52, 0], [0.09, 0.78, 0], 0.012, mat), os([-0.09, 0.78, 0], [0.09, 0.78, 0], 0.018, mat)); for (const y of [0.2, 0.29, 0.38]) v.add(mesh(new THREE.BoxGeometry(0.3, 0.018, 0.02), mat, 0, y, 0.11)); v.position.set(0.52, 0.02, 0.12); v.rotation.y = -0.25; g.add(p, v); g.position.set(x, 0.24, 1.3); g.userData = { x, e: 1, rang: k + 2 }; groupe.add(g); return g; });
  // L'avion, suspendu sous la voûte au milieu de la salle
  const av = new THREE.Group(), ma = platre(i); av.add((() => { const f = tour([[0, -1.15], [0.04, -1.12], [0.1, -0.95], [0.17, -0.6], [0.2, -0.2], [0.2, 0.55], [0.17, 0.85], [0.1, 1.05], [0, 1.13]], ma, 32); f.rotation.x = Math.PI / 2; f.rotation.z = Math.PI; return f; })());
  const aile = (pts, e, x, y, zz) => { const m = mesh(extrude(forme(pts), e, 0.012, 2), ma, x, y, zz); m.rotation.x = Math.PI / 2; av.add(m); return m; };
  aile([[0, 0.3], [1.35, -0.42], [1.35, -0.62], [0, -0.18]], 0.035, 0, 0, 0); aile([[0, 0.3], [0, -0.18], [-1.35, -0.62], [-1.35, -0.42]], 0.035, 0, 0, 0); aile([[0, -0.72], [0.48, -0.98], [0.48, -1.1], [0, -1.02]], 0.025, 0, 0.06, 0); aile([[0, -0.72], [0, -1.02], [-0.48, -1.1], [-0.48, -0.98]], 0.025, 0, 0.06, 0);
  const derive = mesh(extrude(forme([[0.68, 0.1], [1.06, 0.1], [1.16, 0.55], [1.0, 0.55]]), 0.025, 0.01, 2), ma); derive.rotation.y = -Math.PI / 2; av.add(derive); for (const s of [-1, 1]) { const m = mesh(new THREE.CapsuleGeometry(0.065, 0.2, 6, 20), ma, s * 0.55, -0.1, -0.02); m.rotation.x = Math.PI / 2; av.add(m); }
  const fils = new THREE.Group(); for (const [x, zz] of [[-0.75, 0.2], [0.75, 0.2], [0, 0.75]]) fils.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.5, 6), ma, x, 0.85, zz)); av.add(fils);
  av.traverse((o) => { o.castShadow = false; }); const ciel = new THREE.Group(); ciel.position.set(0, 3.5, zc(i) + 0.4); ciel.add(av); gens.forEach((p) => fondre(p)); fondre(av); fondre(groupe, gens); const tout = new THREE.Group(); tout.add(groupe, ciel);
  return {
    groupe: tout, repere: groupe, centre: [0, 1.75, 0.7], lum: [0.4, 2.6, 7.4, 0.33], gain: () => 1.7, vue: { dist: 6.6, dz: 0.4, fov: 41, demi: 2.2 }, etat: navette.etat, bouton: navette.bouton, agir: navette.agir,
    animer(t, dt) {
      if (navette.places() !== place) viser(navette.places());
      cases.forEach((q, k) => { if (q.reste > 0 || q.f < 1) { q.f += dt * 13; if (q.f >= 1) { if (q.reste > 0) { q.reste -= 1; q.f = 0; q.c = q.reste <= 0 ? q.vise : ALPHA[floor(Math.random() * ALPHA.length)]; } else q.f = 1; } } const a = q.f * Math.PI, x = xc(k % COL), y = yc(floor(k / COL)); R4.makeRotationX(a); M4.makeTranslation(x, y, bz + 0.003).multiply(R4).multiply(new THREE.Matrix4().makeTranslation(0, h2 / 2 + 0.004, 0)); volet.setMatrixAt(k, M4); }); volet.instanceMatrix.needsUpdate = true;
      for (const g of gens) { const u = g.userData; u.e = suit(u.e, navette.places() >= u.rang ? 0 : 1, dt, 3.2); const e = lisse(u.e); g.visible = e > 0.01; g.scale.setScalar(max(0.001, 0.4 + 0.6 * e) * (e < 0.15 ? e / 0.15 : 1)); g.position.set(u.x + (1 - e) * 1.2, 0.24 + 0.09 * abs(sin(e * 14)) * (e < 0.99 ? 1 : 0), 1.3 + (1 - e) * 1.9); }
      av.rotation.set(0.1 + 0.03 * sin(t * 0.6), 0.1 * sin(t * 0.27), 0.1 * sin(t * 0.4)); ciel.position.y = 3.5 + 0.05 * sin(t * 0.7);
    },
    peindre(g, S, t, P) {
      const gr = g.createLinearGradient(0, P(0, 3.3, 0)[1], 0, P(0, 0, 1.9)[1]); gr.addColorStop(0, "#20317c"); gr.addColorStop(0.55, "#3a50b6"); gr.addColorStop(1, "#c98e71"); g.fillStyle = gr; g.fillRect(0, 0, S, S);
      surPlan(g, P, 0, by, bz + 0.006, () => {
        g.textAlign = "center"; g.fillStyle = "#0b0d14"; g.fillRect(-(COL * cw * 50 + 9), -(LIG * (ch + 0.035) * 50 + 8), COL * cw * 100 + 18, LIG * (ch + 0.035) * 100 + 16); police(g, 22, "Ysabeau");
        cases.forEach((q, k) => { const l = floor(k / COL), x = xc(k % COL) * 100, y = (by - yc(l)) * 100; g.fillStyle = "#1b1e29"; g.fillRect(x - cw * 45, y - ch * 45, cw * 90, ch * 90); if (q.c !== " ") { g.fillStyle = l === 3 ? "#ffc845" : k % COL > 15 ? (q.vise === q.c && texte(place).slice(l * COL + 16, l * COL + COL).includes("BORD") ? "#7dffb0" : "#ffb48f") : "#fff"; g.fillText(q.c, x, y + 7.8); } g.fillStyle = "#06070b"; g.fillRect(x - cw * 45, y - 0.5, cw * 90, 1); });
      });
      surPlan(g, P, -1.75, 1.42, 1.39, () => { g.fillStyle = "#2443c9"; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; police(g, 17); g.fillText("Ocab", 0, 6); });
      for (const p of gens) { const [x, y] = P(p.position.x, 0.9, 1.3), [ex] = P(p.position.x + 0.45, 0.9, 1.3); g.globalAlpha = lisse(p.userData.e); const q = g.createRadialGradient(x, y, 0, x, y, abs(ex - x) * 1.3); q.addColorStop(0, "#d9bf9b"); q.addColorStop(1, "rgba(201,150,112,0)"); g.fillStyle = q; g.fillRect(x - S * 0.2, y - S * 0.3, S * 0.4, S * 0.6); g.globalAlpha = 1; }
    },
  };
}

/* 6. La sortie : l'équipe à gauche, la chaîne d'agents à droite, les réserves derrière */
function cloison(cote) { const g = new THREE.Group(); g.position.set(cote * HW, 0, zc(6)); g.rotation.y = -cote * (Math.PI / 2); return g; }
export function agents() {
  const i = 6, groupe = cloison(1), mat = platre(i), h = 0.72, z = 1.15, robots = [], cubes = []; let sortie = 0;
  groupe.add(socle(5.6, h, 0.95, mat, z + 0.02));
  const tapis = mesh(extrude(rectRond(5.3, 0.12, 0.06), 0.42, 0.012), mat, 0, h + 0.075, z - 0.04); groupe.add(tapis); for (let n = 0; n < 24; n++) { const r = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.46, 6), mat, -2.5 + n * 0.2175, h + 0.125, z + 0.17); r.rotation.x = Math.PI / 2; groupe.add(r); }
  const noms = ["Analyse", "Code", "Relecture"], X = [-1.55, 0, 1.55];
  X.forEach((x) => {
    const r = new THREE.Group(), corps = mesh(extrude(rectRond(0.56, 0.62, 0.14), 0.32, 0.05, 6), mat, 0, 0.62, -0.16), tete = new THREE.Group(); r.add(corps, mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.14, 24), mat, 0, 1.02, 0));
    tete.add(mesh(extrude(rectRond(0.5, 0.36, 0.13), 0.3, 0.05, 6), mat, 0, 0.2, -0.15), mesh(extrude(rectRond(0.38, 0.2, 0.08), 0.02, 0.008), mat, 0, 0.2, 0.2)); for (const s of [-1, 1]) { const o = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 24), mat, s * 0.3, 0.2, 0); o.rotation.z = Math.PI / 2; tete.add(o); }
    tete.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.07, 20), mat, 0, 0.45, 0)); tete.position.y = 1.08; r.add(tete);
    const bras = [-1, 1].map((s) => { const b = new THREE.Group(); b.position.set(s * 0.37, 0.82, 0); b.add(mesh(new THREE.SphereGeometry(0.085, 24, 16), mat), os([0, 0, 0], [0, -0.26, 0.06], 0.048, mat), mesh(new THREE.SphereGeometry(0.06, 20, 14), mat, 0, -0.29, 0.07), os([0, -0.29, 0.07], [-s * 0.1, -0.32, 0.36], 0.042, mat), mesh(new THREE.SphereGeometry(0.075, 20, 14), mat, -s * 0.12, -0.32, 0.42)); r.add(b); return b; });
    r.position.set(x, h - 0.32, z - 0.62); groupe.add(r); robots.push({ r, tete, bras, coup: 0 });
  });
  // Le serveur MCP : une prise murale, trois câbles
  const prise = new THREE.Group(); prise.add(mesh(extrude(rectRond(1.7, 0.52, 0.09), 0.1, 0.035, 5), mat)); X.forEach((_, k) => { const x = -0.5 + k * 0.5; prise.add(mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 40).rotateX(Math.PI / 2), mat, x, 0, 0.14), mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.16, 32).rotateX(Math.PI / 2), mat, x, 0, 0.24)); }); prise.position.set(0, 2.72, 0); groupe.add(prise);
  const cables = X.map((x, k) => { const a = -0.5 + k * 0.5, pts = [[a, 2.72, 0.3], [a, 2.6, 0.5], [a + (x - a) * 0.55, 2.28, 0.56], [x, 2.36, z - 0.62], [x, 1.9, z - 0.62]]; groupe.add(tube(pts, 0.024, mat, 60)); return new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); });
  const cube = extrude(rectRond(0.27, 0.27, 0.04), 0.2, 0.025, 4), croix = extrude(forme([[-0.03, -0.09], [0.03, -0.09], [0.03, -0.03], [0.09, -0.03], [0.09, 0.03], [0.03, 0.03], [0.03, 0.09], [-0.03, 0.09], [-0.03, 0.03], [-0.09, 0.03], [-0.09, -0.03], [-0.03, -0.03]]), 0.02, 0.006, 2);
  for (let n = 0; n < 5; n++) { const g = new THREE.Group(), c = mesh(croix, mat, 0, 0, 0.13); g.add(mesh(cube, mat, 0, 0, -0.1), c); g.position.set(0, h + 0.33, z + 0.17); groupe.add(g); cubes.push({ g, c, u: n / 5, bug: false }); }
  robots.forEach((r) => { fondre(r.tete); r.bras.forEach((b) => fondre(b)); }); fondre(groupe, [...robots.flatMap((r) => [r.tete, ...r.bras]), ...cubes.map((c) => c.g)]);
  const p = V(0, 0, 0);
  return {
    groupe, centre: [0, 1.6, 0.6], lum: [0.8, 2.9, 7.0, 0.36], vue: { dist: 6.3, dz: 0.3, fov: 42, demi: 2.35 }, etat: () => (sortie ? `${sortie} ${sortie > 1 ? "bugs corrigés" : "bug corrigé"}` : "La chaîne tourne"), agir() { const c = cubes.filter((q) => q.u < 0.12 || q.u > 0.92).sort((a, b) => a.u - b.u)[0] || cubes.reduce((a, b) => (a.u < b.u ? a : b)); c.bug = true; },
    animer(t, dt) {
      if (calme.matches) dt = cubes.some((c) => c.bug) ? 0.016 : 0; for (const c of cubes) { const avant = c.u; c.u += dt * 0.052; if (c.u >= 1) { c.u -= 1; if (c.bug) { c.bug = false; sortie++; this.surEtat?.(); } } const x = -2.75 + c.u * 5.5; c.g.position.x = x; const e = lisse(min(c.u, 1 - c.u) / 0.05); c.g.scale.setScalar(max(0.001, e)); c.fait = X.filter((a) => x > a).length; c.g.rotation.z = c.bug && c.fait < 2 ? 0.16 * sin(t * 17) : 0; c.c.visible = !c.bug || c.fait >= 2; X.forEach((a, k) => { const q = (a + 2.75) / 5.5; if (avant < q - 0.025 && c.u >= q - 0.025) robots[k].coup = 1; }); }
      robots.forEach((r, k) => { r.coup = max(0, r.coup - dt * 0.75); const a = sin(clamp(r.coup) * Math.PI); r.bras.forEach((b, s) => { b.rotation.x = -0.1 + 0.42 * a * (0.7 + 0.3 * sin(t * 14 + s * 2)); }); r.tete.rotation.x = 0.1 + 0.22 * a; r.tete.rotation.y = 0.18 * sin(t * 0.7 + k * 2) * (1 - a); });
    },
    peindre(g, S, t, P) {
      g.fillStyle = "#454150"; g.fillRect(0, 0, S, S); const C = ["#ff8d6a", "#5f7dff", "#2fd0c8"];
      robots.forEach((r, k) => { const [x, y] = P(X[k], 1.2, 0.7), [ex] = P(X[k] + 0.75, 1.2, 0.7), R = abs(ex - x), q = g.createRadialGradient(x, y, R * 0.2, x, y, R); q.addColorStop(0, C[k]); q.addColorStop(1, "rgba(69,65,80,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); surPlan(g, P, X[k], 1.68, 0.76, () => { g.fillStyle = "#0c0f1a"; g.beginPath(); g.roundRect(-19, -10, 38, 20, 8); g.fill(); g.fillStyle = C[k]; const cl = sin(t * 1.1 + k * 2.4) > 0.985 ? 0.15 : 1; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 8, 0, 3.4, 4.6 * cl, 0, 0, TAU); g.fill(); } }); surPlan(g, P, X[k], 0.42, z + 0.02, () => { g.fillStyle = "#fff"; g.textAlign = "center"; police(g, 19); g.fillText(noms[k], 0, 6); }); });
      surPlan(g, P, 0, 2.72, 0.16, () => { g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-85, -26, 170, 52, 9); g.fill(); g.fillStyle = "#1d1716"; g.textAlign = "center"; }); surPlan(g, P, 0, 3.14, 0, () => { g.fillStyle = "#fff"; g.textAlign = "center"; police(g, 21); g.fillText("Serveur MCP", 0, 6); });
      cables.forEach((c, k) => { for (let n = 0; n < 5; n++) { c.getPoint((t * 0.32 + n / 5 + k * 0.07) % 1, p); const [x, y] = P(p.x, p.y, p.z + 0.02); g.fillStyle = "#fff6c2"; g.shadowColor = C[k]; g.shadowBlur = S * 0.012; g.beginPath(); g.arc(x, y, S * 0.0075, 0, TAU); g.fill(); } g.shadowBlur = 0; });
      for (const c of cubes) { const x = c.g.position.x; tracer(g, P, [[x - 0.15, h + 0.17], [x + 0.15, h + 0.17], [x + 0.15, h + 0.49], [x - 0.15, h + 0.49]], z + 0.29); g.fillStyle = c.bug ? ["#ff2a1f", "#ff9a2e", "#3ddc84", "#3ddc84"][c.fait] : "#f4f1ea"; g.fill(); }
    },
  };
}

export function equipe() {
  const i = 6, groupe = cloison(-1), mat = platre(i), gens = []; let age = 9;
  groupe.add(socle(4.9, 0.32, 1.9, mat, 1.92), socle(4.9, 0.72, 1.0, mat, 1.0));
  const taille = [1.0, 0.92, 1.08, 0.96, 1.03, 0.98, 1.06, 0.93, 1.02, 0.97];
  for (let n = 0; n < 10; n++) { const haut = n < 5, p = pion(mat), s = 1.62 * taille[n]; p.scale.setScalar(s); const x = -1.9 + (n % 5) * 0.88 + (haut ? 0 : 0.28), y = haut ? 0.72 : 0.32, z = haut ? 0.62 : 1.5; p.position.set(x, y, z); p.userData = { x, y, z, s }; groupe.add(p); gens.push(p); }
  const pan = mesh(extrude(rectRond(4.3, 1.42, 0.04), 0.06, 0.03), mat, 0, 2.62, 0); groupe.add(pan); for (const x of [-0.72, 0.72]) groupe.add(mesh(new THREE.BoxGeometry(0.02, 1.34, 0.03), mat, x, 2.62, 0.1));
  const C = ["#ffd23f", "#ff8d6a", "#7fd6ff", "#b6f09c", "#d9a8ff"], mots = Array.from({ length: 11 }, (_, n) => ({ n, col: n < 5 ? 0 : n < 8 ? 1 : 2, u: 1, de: null, x: 0, y: 0 })); let prochain = 2;
  const ranger = (dt) => { for (let c = 0; c < 3; c++) mots.filter((m) => m.col === c).forEach((m, k) => { const x = -1.43 + c * 1.43 - 0.34 + (k % 3) * 0.36, y = 2.88 - floor(k / 3) * 0.36; if (!m.pose) { m.x = x; m.y = y; m.pose = true; } m.x = suit(m.x, x, dt, 3.4); m.y = suit(m.y, y, dt, 3.4); }); }; ranger(0); gens.forEach((p) => fondre(p)); fondre(groupe, gens);
  return {
    groupe, centre: [0, 1.75, 0.6], lum: [-0.9, 2.8, 7.2, 0.34], vue: { dist: 6.4, dz: 0.3, fov: 42, demi: 2.35 }, etat: () => "", agir() { age = 0; },
    animer(t, dt) {
      age += calme.matches ? 0.016 : dt; if (t > prochain) { prochain = t + 2.6; const c = Math.random() < 0.5 ? 0 : 1, m = mots.find((q) => q.col === c) || mots.find((q) => q.col < 2); if (m) m.col++; else mots.forEach((q, k) => { q.col = k < 5 ? 0 : k < 8 ? 1 : 2; }); } ranger(dt);
      gens.forEach((p, n) => { const u = p.userData, a = clamp((age - (u.x + 1.9) * 0.34 - (n > 4 ? 0.12 : 0)) / 0.75), s = sin(a * Math.PI); p.position.y = u.y + 0.34 * s * (a < 1 ? 1 : 0) + 0.008 * sin(t * 1.6 + n * 1.9); p.scale.set(u.s * (1 - 0.06 * s), u.s * (1 + 0.14 * s), u.s * (1 - 0.06 * s)); p.rotation.y = 0.3 * sin(t * 0.5 + n * 2.1); });
    },
    peindre(g, S, t, P) {
      g.fillStyle = "#6b6570"; g.fillRect(0, 0, S, S); gens.forEach((p, n) => { const u = p.userData, y = p.position.y, [a, b] = P(u.x, y + 0.42 * u.s, u.z + 0.1), [ex] = P(u.x + 0.24 * u.s, y, u.z + 0.1), R = abs(ex - a), q = g.createRadialGradient(a, b, R * 0.3, a, b, R * 1.5); q.addColorStop(0, C[n % 5]); q.addColorStop(1, "rgba(107,101,112,0)"); g.fillStyle = q; g.fillRect(a - 2 * R, b - 2 * R, 4 * R, 4 * R); });
      surPlan(g, P, 0, 2.62, 0.09, () => { g.fillStyle = "#e9e5dc"; g.fillRect(-214, -71, 428, 142); g.fillStyle = "#1d1716"; g.textAlign = "center"; police(g, 17); ["À faire", "En cours", "Livré"].forEach((s, k) => g.fillText(s, -143 + k * 143, -50)); for (const m of mots) { g.save(); g.translate(m.x * 100, (2.62 - m.y) * 100); g.rotate(0.07 * sin(m.n * 5)); g.fillStyle = C[m.n % 5]; g.fillRect(-14.5, -14.5, 29, 29); g.fillStyle = "rgba(29,23,22,.55)"; for (let l = 0; l < 3; l++) g.fillRect(-10, -8 + l * 6.5, 12 + ((m.n * 5 + l * 7) % 9), 2); g.restore(); } });
    },
  };
}

export function reserves(sources) {
  const i = 6, groupe = new THREE.Group(), mat = platre(i), minis = []; let lum = 1, allume = true; groupe.position.set(0, 0, finZ(6)); groupe.rotation.y = Math.PI;
  const lettres = mot("À BIENTÔT", 0.4, 0.1, mat); lettres.position.set(0, 3.72, 0.02); groupe.add(lettres);
  const places = [[-3.55, 1.0], [-2.05, 1.0], [-3.55, 2.32], [2.05, 1.0], [3.55, 1.0], [2.05, 2.32]];
  places.forEach(([x, y]) => { groupe.add(mesh(extrude(rectRond(1.15, 0.09, 0.02), 0.6, 0.015), mat, x, y - 0.06, 0.02)); for (const s of [-0.4, 0.4]) { const e = mesh(extrude(forme([[0, 0], [0.42, 0], [0, -0.3]]), 0.05, 0.008, 2), mat, x + s, y - 0.12, 0.02); e.rotation.y = -Math.PI / 2; groupe.add(e); } });
  sources.forEach(({ groupe: src, k, dy = 0, dz = 0.1, salle }, n) => {
    const c = src.clone(true), [x, y] = places[n]; c.position.set(0, dy, 0); c.rotation.set(0, 0, 0); const g = new THREE.Group(); g.add(c); g.scale.setScalar(k); g.position.set(x, y, dz); g.userData.mini = true; groupe.add(g);
    const zone = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.15, 0.8), new THREE.MeshBasicMaterial({ visible: false })); zone.position.set(x, y + 0.5, 0.3); zone.userData.salle = salle; groupe.add(zone); minis.push(zone); c.traverse((o) => { o.castShadow = o.receiveShadow = true; o.visible = true; }); fondre(g);
  });
  // La petite maison connectée
  const m = new THREE.Group(), mur = rectRond(0.72, 0.42, 0.005); for (const [x, y, w, h] of [[-0.2, 0.03, 0.15, 0.17], [0.2, 0.03, 0.15, 0.17], [0, -0.05, 0.14, 0.29]]) mur.holes.push(new THREE.Path([[x - w / 2, y - h / 2], [x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2]].map(([a, b]) => new THREE.Vector2(a, b))));
  m.add(mesh(extrude(mur, 0.4, 0.006, 1), mat, 0, 0.21, 0.02), mesh(extrude(forme([[-0.45, 0], [0.45, 0], [0, 0.34]]), 0.48, 0.012, 2), mat, 0, 0.42, -0.02), mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), mat, 0.24, 0.66, 0.2)); const feu = new THREE.MeshBasicMaterial({ color: "#000" }), v = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), feu); v.position.set(0, 0.22, 0.2); m.add(v); m.position.set(places[5][0], places[5][1], 0.08); groupe.add(m);
  for (const r of [0.1, 0.17, 0.24]) { const o = mesh(new THREE.TorusGeometry(r, 0.014, 10, 32, Math.PI / 2), mat, places[5][0] - 0.05, places[5][1] + 0.8, 0.28); o.rotation.z = Math.PI / 4; groupe.add(o); }
  fondre(groupe, groupe.children.filter((o) => o.userData.mini));
  return {
    groupe, minis, centre: [0, 1.95, 0.2], lum: [0.6, 2.9, 7.2, 0.44], vue: { dist: 5.7, dz: 0, fov: 52, demi: 3.4 }, etat: () => (allume ? "La maison est allumée" : "La maison est éteinte"), bouton: () => (allume ? "Éteindre la maison" : "Allumer la maison"), agir() { allume = !allume; },
    animer(t, dt) { lum = suit(lum, allume ? 1 : 0.02, dt, 7); feu.color.setRGB(2.6 * lum, 1.5 * lum, 0.5 * lum); },
    peindre(g, S, t, P) {
      g.fillStyle = "#4f4a55"; g.fillRect(0, 0, S, S); ["#5f8dff", "#ffb81f", "#2fd0c8", "#b48cff", "#ff8d6a", "#ffe0a0"].forEach((c, n) => { const [x, y] = P(places[n][0], places[n][1] + 0.42, 0.3), [ex] = P(places[n][0] + 0.72, places[n][1] + 0.42, 0.3), R = abs(ex - x), q = g.createRadialGradient(x, y, R * 0.35, x, y, R); q.addColorStop(0, c); q.addColorStop(1, "rgba(79,74,85,0)"); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); });
      const b = S / 9, d = (t * 26) % (b * 6), [, y0] = P(0, 4.2, 0), [, y1] = P(0, 3.62, 0); g.save(); g.beginPath(); g.rect(0, y0, S, y1 - y0); g.clip(); for (let n = -6; n < 16; n++) { g.fillStyle = ["#ff4a2c", "#2b62ff", "#ffb81f", "#12b7b5", "#a45cff", "#ff8d6a"][((n % 6) + 6) % 6]; g.fillRect(n * b + d, 0, b + 1, S); } g.restore();
    },
  };
}
