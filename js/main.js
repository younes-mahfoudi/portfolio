// La visite : le défilement fait marcher, glisser fait tourner la tête, le curseur tient le projecteur, le clic fait réagir.
import * as THREE from "three";
import { SALLES, HW, D, T, zc, calme, construire, fondre, mot, platre, temps, veille } from "./musee.js";
import { tableau, compact, montre, voilee, navette, curseur, mire } from "./oeuvres.js";
import { chantier, projecteur, faisceau, sujet, vague, mur, depart, agents, equipe, reserves } from "./visavis.js";
import { FILMS, LUT_SIZE } from "../data/films.js";

const $ = (s) => document.querySelector(s), sections = [...document.querySelectorAll("main > section")], cartels = sections.map((s) => s.firstElementChild);
const { PI } = Math;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, lisse = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const replie = (a) => a - 2 * PI * Math.round(a / (2 * PI)); // un angle ramené entre -π et π

// Plan des salles : la navigation est le plan du musée
$("#plan").innerHTML = SALLES.map((s, i) => `<a href="#${s.id}" style="--p:${s.mur}" aria-label="${sections[i].dataset.salle}"><i></i><span aria-hidden="true">${sections[i].dataset.salle}</span></a>`).join("");
const pieces = [...document.querySelectorAll("#plan a")];

function versionTexte(oui) {
  document.body.classList.toggle("plat", oui); const b = $("#texte"); b.setAttribute("aria-pressed", oui); b.textContent = oui ? "Version 3D" : "Version texte";
  cartels.forEach((c) => c.removeAttribute("style"));
}

try { demarrer(); } catch (e) { console.error(e); versionTexte(true); $("#texte").hidden = true; }

function demarrer() {
  const toile = $("#scene"), renderer = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: "high-performance" });
  const tactile = matchMedia("(pointer: coarse)").matches; let ratio = Math.min(devicePixelRatio, tactile ? 1.5 : 1.75);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90); scene.background = new THREE.Color("#0b0605");
  construire(scene);

  const ciel = new THREE.HemisphereLight("#fff6ea", "#c2ad9c", 2.35), jour = new THREE.DirectionalLight("#ffeeda", 0.9); jour.position.set(-2, 6, 5); scene.add(ciel, jour, jour.target);

  // Le projecteur : une vraie lumière qui porte une image
  const S = tactile ? 768 : 1024, image = Object.assign(document.createElement("canvas"), { width: S, height: S }), g = image.getContext("2d");
  const carte = new THREE.CanvasTexture(image); carte.generateMipmaps = false; carte.minFilter = THREE.LinearFilter;
  const proj = new THREE.SpotLight("#fff", 1, 0, 0.42, 0.12, 0); proj.map = carte; proj.castShadow = true; proj.shadow.mapSize.setScalar(tactile ? 1024 : 1536); proj.shadow.bias = -0.0006; proj.shadow.normalBias = 0.018; proj.shadow.radius = 3; proj.shadow.camera.near = 0.6; proj.shadow.camera.far = 26; scene.add(proj, proj.target);

  // Le nom, en lettres de plâtre au-dessus de la première porte
  const lettres = platre(0), zMur = zc(0) - D / 2, large = mot("YOUNES MAHFOUDI", 0.56, 0.14, lettres), haut = mot("YOUNES", 0.42, 0.12, lettres), bas = mot("MAHFOUDI", 0.42, 0.12, lettres);
  large.position.set(0, 3.5, zMur); haut.position.set(0, 4.05, zMur); bas.position.set(0, 3.48, zMur); scene.add(large, haut, bas);

  // Étalonnage : les tables 17x17x17 du module CHDK, appliquées à l'image et aux tirages
  const tables = FILMS.map(({ lut }) => { const s = atob(lut), n = LUT_SIZE ** 3, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = s.charCodeAt(i * 3 + c); d[i * 4 + 3] = 255; } const t = new THREE.Data3DTexture(d, LUT_SIZE, LUT_SIZE, LUT_SIZE); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  let film = -1, aTirer = -1, flash = -9;
  const voix = $("#voix"), o1 = tableau(), o2 = compact((n) => { film = n; if (n >= 0) { aTirer = n; flash = t; } }), o3 = montre(), o4 = voilee(voix, () => ecrire(4)), o5 = navette(), o6 = curseur();
  for (const o of [o1, o2, o3, o4, o5, o6]) { for (const v of o.vifs || []) if (v.isGroup) fondre(v); fondre(o.groupe, o.vifs); }
  const p1 = projecteur(carte), rayons = faisceau(carte), p2 = sujet(o2); scene.add(rayons.groupe);
  const chaine = agents(), reduits = reserves([{ groupe: o1.groupe, k: 0.3, dy: -0.35, salle: 1 }, { groupe: o2.groupe, k: 0.38, dy: -0.08, dz: -0.1, salle: 2 }, { groupe: o3.groupe, k: 0.3, dy: -0.16, salle: 3 }, { groupe: o4.groupe, k: 0.36, dy: 0, dz: -0.08, salle: 4 }, { groupe: o5.groupe, k: 0.27, dy: 0, dz: 0, salle: 5 }]);
  // Dans chaque salle, les vues autour du visiteur : l'angle de la tête, puis ce qu'on y trouve
  const autour = [
    [{ a: 0 }, { a: PI, o: chantier() }], [{ a: 0, o: o1 }, { a: PI / 2, o: { groupe: rayons.groupe, ...p1.profil, etat: o1.etat, agir: o1.agir } }, { a: PI, o: { ...p1, etat: o1.etat, agir: o1.agir } }], [{ a: 0, o: o2 }, { a: PI, o: p2 }], [{ a: 0, o: o3 }, { a: PI, o: vague(o3) }],
    [{ a: 0, o: o4 }, { a: PI, o: mur(o4, voix) }], [{ a: 0, o: o5 }, { a: PI, o: depart(o5) }], [{ a: 0, o: o6 }, { a: -PI / 2, o: chaine }, { a: PI, o: reduits }, { a: PI / 2, o: equipe() }],
  ];
  autour.forEach((vues, i) => vues.forEach((v, n) => { v.fiche = cartels[i].querySelectorAll(".fiche")[n]; v.cle = `${i}${n ? "abc"[n - 1] : ""}`; if (v.o) scene.add(v.o.groupe); }));
  chaine.surEtat = () => ecrire(6);
  const repere = (o) => o.repere || o.groupe;
  // Les lampes se tiennent près du mur d'en face : même direction, même cadre, plus de recul
  for (const [v] of autour.slice(1)) { const o = v.o; if (o.fixe) continue; const [x, y, z, a] = o.lum, [cx, cy, cz] = o.centre, k = (2 * HW - 1.5 - cz) / (z - cz); o.lum = [cx + (x - cx) * k, cy + (y - cy) * k, 2 * HW - 1.5, Math.atan(Math.tan(a) / k)]; o.recul = k; }

  function ecrire(i) { for (const { o, cle } of autour[i]) { const e = $(`[data-etat="${cle}"]`), b = $(`[data-act="${cle}"]`); if (e && o?.etat) e.textContent = o.etat(); if (b && o?.bouton) b.textContent = o.bouton(); } }
  const agir = (cle) => { const i = parseInt(cle, 10), v = autour[i].find((q) => q.cle === cle); if (v?.o?.agir) { v.o.agir(); ecrire(i); } };

  const cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const fin = new THREE.ShaderMaterial({
    uniforms: { uI: { value: cible.texture }, uL: { value: tables[0] }, uF: { value: 0 }, uT: { value: 0 }, uE: { value: 1 }, uR: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `precision highp sampler3D;varying vec2 v;uniform sampler2D uI;uniform sampler3D uL;uniform float uF,uT,uE;uniform vec2 uR;
      vec3 neutre(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float k=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),k);}
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=texture2D(uI,v).rgb*uE;vec2 d=v-.5;c*=1.-dot(d,d)*.55;c=clamp(neutre(c),0.,1.);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
       vec3 l=texture(uL,c*(16./17.)+.5/17.).rgb;c=mix(c,l,uF);float gr=h(gl_FragCoord.xy+floor(uT*24.)*17.3)-.5;c+=gr*mix(.012,.075*(1.-c.g*.6),uF);gl_FragColor=vec4(c,1.);}`,
  });
  const ecran = new THREE.Scene(), plat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); ecran.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fin));

  /* Stations : où se tient le visiteur pour chaque vue */
  let portrait = false, vw = 1, vh = 1, stations = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z), HAUT = V(0, 1, 0);
  const cap = (s) => { const d = s.v.clone().sub(s.p); s.lacet = Math.atan2(-d.x, -d.z); s.site = Math.atan2(d.y, Math.hypot(d.x, d.z)); return s; };
  const cadre = { get dx() { return portrait ? 0 : 0.14; }, get dy() { return portrait ? 0.2 : 0; } };
  // Sur un écran étroit, on élargit le champ jusqu'à faire tenir toute la largeur utile de la vue
  const champ = (w, p, v) => (!portrait ? w.fov : w.demi ? clamp((360 / PI) * Math.atan((w.demi * vh) / (vw * p.distanceTo(v))), w.fov, 84) : Math.min(74, w.fov * 1.42));
  function station(i, n) {
    const c = SALLES[i].cote, z = zc(i), { o, a } = autour[i][n];
    if (n === 0) {
      if (i === 0) return cap({ p: V(0, 1.72, z + D / 2 - 0.15), v: V(0, portrait ? 2.35 : 2.2, z - D / 2), fov: portrait ? 56 : 43, dx: 0, dy: 0 });
      if (i === 6) return cap({ p: V(0, 1.7, z + 1.95), v: V(0, 1.75, z - 2.75), fov: portrait ? 58 : 40, dx: cadre.dx, dy: portrait ? 0.17 : 0 });
      return cap({ p: V(c * (HW - (portrait ? 6.7 : 6.35)), 1.66, z + (portrait ? 0.7 : 1.5)), v: V(c * (HW - o.centre[2]), o.centre[1] + (portrait ? 0.05 : 0), z - 0.1), fov: portrait ? (i === 5 ? 66 : 55) : o.fov, dx: portrait ? 0 : 0.15, dy: cadre.dy });
    }
    const w = o.vue; if (w.p) return cap({ p: V(...w.p), v: V(...o.monde), fov: champ(w, V(...w.p), V(...o.monde)), dx: w.dx ?? cadre.dx, dy: cadre.dy });
    const r = repere(o); r.updateMatrixWorld(); const v = V(...o.centre).applyMatrix4(r.matrixWorld), axe = V(0, 0, 1).applyQuaternion(r.quaternion), p = V(r.position.x, 1.66, r.position.z).addScaledVector(axe, w.dist).add(V(axe.x ? 0 : w.dz, 0, axe.x ? w.dz : 0));
    return cap({ p, v, fov: champ(w, p, v), dx: portrait ? 0 : w.dx ?? cadre.dx, dy: cadre.dy });
  }

  /* La tête du visiteur : libre à 360°, elle revient vers la marche dès qu'on avance */
  const tete = { a: 0, va: 0, h: 0, vh: 0, tenue: false, elan: 0, revient: false, aimant: false, sens: 0 };
  // La part de chaque vue : on passe doucement de celle qu'on quitte à la suivante, quel que soit l'écart entre elles
  const tours = (x) => ((x % (2 * PI)) + 2 * PI) % (2 * PI);
  function poids(vues, a) { let g = 0, d = 0, eg = 9, ed = 9; vues.forEach((v, n) => { const x = tours(a - v.a), y = tours(v.a - a) || 2 * PI; if (x < eg) { eg = x; g = n; } if (y < ed) { ed = y; d = n; } }); const u = lisse(eg / (eg + ed)); return vues.map((_, n) => (n === g ? 1 - u : 0) + (n === d ? u : 0)); }
  const tourner = (d) => { tete.va += d; tete.elan = 0; tete.revient = tete.aimant = false; };
  function suivante() { const vues = autour[ici.salle], n = (vueActive(vues) + 1) % vues.length, b = vues[n].a; const sens = ici.salle === 6 ? -1 : 1; let d = replie(b - tete.va); if (d * sens < 0.01) d += sens * 2 * PI; tourner(d); }
  const vueActive = (vues) => { const w = poids(vues, tete.va); return w.indexOf(Math.max(...w)); };

  let chemins = [];
  const pos = V(0, 0, 0), vue = V(0, 0, 0), tmp = V(0, 0, 0), eul = new THREE.Euler(0, 0, 0, "YXZ");
  function marcher(p) {
    const i = Math.min(SALLES.length - 1, Math.floor(p)), a = stations[i][0], b = stations[Math.min(i + 1, SALLES.length - 1)][0], f = p - i;
    let k = i === SALLES.length - 1 ? 0 : lisse((f - 0.22) / 0.7); if (calme.matches) k = f > 0.5 ? 1 : 0;
    const zp = zc(i) - D / 2 - T / 2; if (k > 0) chemins[i].getPointAt(k, pos); else pos.copy(a.p);
    const loin = tmp.set(0, 1.75, zp - 7), w1 = lisse(k / 0.42), w2 = lisse((k - 0.55) / 0.45); vue.copy(a.v).lerp(loin, w1).lerp(b.v, w2).sub(pos);
    const salle = k < 0.5 ? i : i + 1, pose = 1 - lisse(Math.min(k, 1 - k) / 0.22), vues = autour[salle], w = poids(vues, tete.a), q = lisse(k); let lacet = Math.atan2(-vue.x, -vue.z), site = Math.atan2(vue.y, Math.hypot(vue.x, vue.z)), fov = lerp(a.fov, b.fov, q), dx = lerp(a.dx, b.dx, q), dy = lerp(a.dy, b.dy, q);
    // En tournant la tête, on se décale aussi de quelques pas pour bien voir ce qu'il y a en face
    const A = stations[salle][0], P0 = tmp.copy(pos); let L = lacet + tete.a;
    vues.forEach((v, n) => { if (!n) return; const s = stations[salle][n], u = w[n] * pose; if (u < 1e-4) return; pos.addScaledVector(V(0, 0, 0).subVectors(s.p, P0), u); L += replie(s.lacet - A.lacet - v.a) * u; site += (s.site - site) * u; fov += (s.fov - fov) * u; dx += (s.dx - dx) * u; dy += (s.dy - dy) * u; });
    if (!calme.matches) { pos.y += Math.sin(k * PI * 7) * 0.018 * Math.sin(k * PI); L -= souris.sx * 0.035; site += (souris.sy - 0.2) * 0.02; }
    camera.position.copy(pos); camera.quaternion.setFromEuler(eul.set(clamp(site + tete.h, -1.2, 1.2), L, 0)); camera.fov = fov;
    camera.setViewOffset(vw, vh, -dx * vw, dy * vh, vw, vh); camera.updateMatrixWorld();
    return { salle, pose, k, w, n: w.indexOf(Math.max(...w)) };
  }

  function mesurer() {
    vw = toile.clientWidth; vh = toile.clientHeight; portrait = vw / vh < 0.85; camera.aspect = vw / vh; renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false);
    cible.setSize(Math.floor(vw * ratio), Math.floor(vh * ratio)); large.visible = !portrait; haut.visible = bas.visible = portrait; stations = autour.map((v, i) => v.map((_, n) => station(i, n)));
    chemins = stations.slice(1).map(([b], i) => { const z = zc(i) - D / 2 - T / 2; return new THREE.CatmullRomCurve3([stations[i][0].p, V(0, 1.68, z + 1.7), V(0, 1.68, z - 1.3), b.p], false, "centripetal"); });
  }
  addEventListener("resize", mesurer); mesurer();

  /* Entrées */
  const souris = { x: 0.12, y: 0.35, sx: 0.12, sy: 0.35, vu: false }, enPlat = () => document.body.classList.contains("plat"); let prise = null, glisse = false;
  const parPixel = () => (2.1 * camera.fov * (PI / 180)) / vh;
  for (const geste of ["pointermove", "pointerdown"]) addEventListener(geste, (e) => { souris.x = (e.clientX / vw) * 2 - 1; souris.y = 1 - (e.clientY / vh) * 2; souris.vu = true; }, { passive: true });
  toile.addEventListener("pointerdown", (e) => { if (e.button) return; prise = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), a0: tete.va, gain: e.pointerType === "mouse" ? 1 : 1.9 }; glisse = false; });
  addEventListener("pointermove", (e) => {
    if (!prise || e.pointerId !== prise.id) return; const dx = e.clientX - prise.x, dy = e.clientY - prise.y;
    if (!glisse) { if (Math.hypot(dx, dy) < 7) return; glisse = true; tete.tenue = true; tete.revient = tete.aimant = false; tete.elan = 0; document.body.classList.add("tourne"); }
    const m = performance.now(), dt = Math.max(1, m - prise.t), d = dx * parPixel() * prise.gain; tete.va += d; tete.elan = lerp(tete.elan, (d / dt) * 1000, 0.4); if (e.pointerType === "mouse") tete.vh = clamp(tete.vh + dy * parPixel() * 0.8, -0.6, 0.75); prise.x = e.clientX; prise.y = e.clientY; prise.t = m;
  }, { passive: true });
  const lacher = (e) => { if (!prise || e.pointerId !== prise.id) return; if (glisse) { if (performance.now() - prise.t > 90) tete.elan = 0; tete.aimant = true; tete.sens = Math.sign(tete.va - prise.a0); } prise = null; tete.tenue = false; document.body.classList.remove("tourne"); };
  addEventListener("pointerup", lacher); addEventListener("pointercancel", lacher);
  addEventListener("wheel", (e) => { if (!enPlat() && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { tete.va -= e.deltaX * 0.0022; tete.sens = -Math.sign(e.deltaX); tete.aimant = true; tete.elan = 0; tete.revient = false; } }, { passive: true });
  const viseur = new THREE.Raycaster(), miniature = (e) => { if (ici.salle !== 6 || ici.n !== 2) return null; viseur.setFromCamera(tmp.set((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2, 0), camera); return viseur.intersectObjects(reduits.minis)[0]?.object.userData.salle; };
  addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (b) return agir(b.dataset.act); if (e.target.closest("[data-tour]")) return suivante();
    if (enPlat() || glisse || e.target.closest("a,button,.cartel > *, header")) return; const m = miniature(e); if (m) sections[m].scrollIntoView(); else agir(autour[ici.salle][ici.n].cle);
  });
  addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey || enPlat()) return; const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key]; if (d) { e.preventDefault(); tourner(d * PI / 4); } });
  $("#texte").addEventListener("click", () => { taire(ici.salle); versionTexte(!enPlat()); mesurer(); sections[ici.salle].scrollIntoView({ behavior: "instant" }); });

  const progression = () => { const y = scrollY; let i = 0; while (i < sections.length - 1 && sections[i + 1].offsetTop <= y + 1) i++; return i === sections.length - 1 ? i : i + clamp((y - sections[i].offsetTop) / sections[i].offsetHeight, 0, 0.9999); };
  let yRepos = scrollY, yVu = scrollY, tRepos = 0;

  let ici = { salle: 0, pose: 1, n: 0, w: [1, 0] }, avant = performance.now(), t = 0, dernier = -1, lent = 0.016, images = 0, plafond = ratio, pret = false, montree = "", dejaPhoto = false;
  const pt = V(0, 0, 0), but = V(0, 0, 0), ou = V(0, 0, 0), rayon = new THREE.Raycaster(); let premier = true;
  const taire = (i) => autour[i]?.forEach((v) => v.o?.quitter?.());

  function bouger(dt) {
    // Défiler, c'est avancer : la tête se remet dans le sens de la marche
    if (Math.abs(scrollY - yVu) > 0.5) { yVu = scrollY; tRepos = 0; if (Math.abs(scrollY - yRepos) > vh * 0.05 && !tete.tenue) { tete.revient = true; tete.aimant = false; } } else if ((tRepos += dt) > 0.25) yRepos = scrollY;
    const vues = autour[ici.salle];
    if (tete.revient) { const c = 2 * PI * Math.round(tete.va / (2 * PI)); tete.va += (c - tete.va) * (1 - Math.exp(-dt * 6)); tete.vh *= Math.exp(-dt * 6); if (Math.abs(c - tete.va) < 0.002) { tete.va -= c; tete.a -= c; tete.vh = 0; tete.revient = false; } }
    else if (!tete.tenue) { tete.va += tete.elan * dt; tete.elan *= Math.exp(-dt * 4.5); if (tete.aimant && Math.abs(tete.elan) < 0.5) { const e = vues.map((v) => replie(v.a - tete.va)).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)); if (Math.abs(e) < (e * tete.sens < 0 ? 0.1 : 0.55)) { tete.va += e * (1 - Math.exp(-dt * 3)); tete.vh *= Math.exp(-dt * 2); } } }
    const k = calme.matches ? 1 : 1 - Math.exp(-dt * (tete.tenue ? 22 : 5.5)); tete.a += (tete.va - tete.a) * k; tete.h += (tete.vh - tete.h) * k;
  }

  // Pose la lampe devant une œuvre et peint son image
  function eclairer(o, dx, dy) { const [lx, ly, lz, la] = o.lum, r = repere(o), q = o === o1 ? 0 : o.recul || 1; r.updateMatrixWorld(); ou.set(lx + dx * (q ? 1.4 * q : 1.75), ly + dy * (q ? 0.8 * q : 0.3), lz).applyMatrix4(r.matrixWorld); but.set(...o.centre).applyMatrix4(r.matrixWorld); proj.angle = la; }
  function fixer() { proj.position.copy(ou); proj.target.position.copy(but); proj.updateMatrixWorld(); proj.target.updateMatrixWorld(); proj.shadow.updateMatrices(proj); }
  function peindre(o) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, S, S); if (o) { const m = repere(o).matrixWorld, cam = proj.shadow.camera; o.peindre(g, S, t, (x, y, z) => { pt.set(x, y, z).applyMatrix4(m).project(cam); return [(pt.x * 0.5 + 0.5) * S, (0.5 - pt.y * 0.5) * S]; }); } else mire(g, S, t); carte.needsUpdate = true; }

  // Un vrai tirage : la scène est rendue depuis l'objectif de l'appareil, puis passée dans la table de la pellicule
  const negatif = new THREE.WebGLRenderTarget(640, 480, { type: THREE.HalfFloatType, samples: 4 });
  function photographier(n) {
    const r = repere(p2), cam = p2.oeilPhoto; eclairer(p2, 0.15, 0.1); fixer(); peindre(p2); proj.intensity = 3.6; ciel.intensity = 2.1; veille.value = 0.62; jour.intensity = 0.3;
    o2.groupe.updateMatrixWorld(); cam.position.set(0.2, 1.6, 1.7).applyMatrix4(o2.groupe.matrixWorld); cam.lookAt(tmp.copy(p2.L).applyMatrix4(r.matrixWorld)); cam.updateMatrixWorld(); rayons.groupe.visible = false;
    renderer.setRenderTarget(negatif); renderer.render(scene, cam); const u = fin.uniforms; u.uI.value = negatif.texture; u.uL.value = tables[n]; u.uF.value = 1; u.uE.value = 1.12; renderer.setRenderTarget(p2.tirage(n, t)); renderer.render(ecran, plat); u.uI.value = cible.texture; renderer.setRenderTarget(null);
  }

  // Pendant que le visiteur lit l'entrée, chaque salle est dessinée une fois en tout petit : rien ne saccade en la découvrant
  const loge = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: 4 }), large180 = new THREE.PerspectiveCamera(100, 1, 0.1, 60), attente = autour.flatMap((v, i) => v.map((q) => ({ i, o: q.o }))).filter((q) => q.o && q.o.groupe !== rayons.groupe); let pause = 0;
  function preparer() {
    if (pret || pause-- > 0) return; const q = attente.shift(); if (!q) {
      // Le faisceau en dernier : c'est le dessin le plus long à préparer
      pret = true; eclairer(o1, 0, 0); fixer(); large180.position.set(0, 1.7, zc(1) + 3); large180.lookAt(0, 1.7, zc(1)); large180.updateMatrixWorld(); rayons.groupe.traverse((x) => (x.frustumCulled = false));
      rayons.placer(proj.shadow.camera, proj.angle, 2.75 + HW - 0.24, 1, large180, 40); renderer.setRenderTarget(loge); renderer.render(scene, large180); renderer.setRenderTarget(null); return;
    } pause = 3; const vis = autour.flat().filter((v) => v.o).map((v) => [v.o.groupe, v.o.groupe.visible]), coupe = [];
    vis.forEach(([x]) => (x.visible = x === q.o.groupe)); q.o.groupe.traverse((x) => { if (x.frustumCulled) { x.frustumCulled = false; coupe.push(x); } });
    q.o.animer?.(t, 0.016); if (q.o.peindre) { eclairer(q.o, 0, 0); fixer(); peindre(q.o); } large180.position.set(0, 1.7, zc(q.i)); large180.lookAt(q.o.groupe.position.x || 5, 1.7, zc(q.i)); large180.updateMatrixWorld();
    renderer.setRenderTarget(loge); renderer.render(scene, large180); renderer.setRenderTarget(null); vis.forEach(([x, b]) => (x.visible = b)); coupe.forEach((x) => (x.frustumCulled = true));
  }

  function trame(now) {
    requestAnimationFrame(trame); if (document.hidden) { avant = now; return; }
    if (enPlat()) { avant = now; ici.salle = lue(); situer(ici.salle); return; }
    const brut = (now - avant) / 1000, dt = clamp(brut, 0, 0.05); avant = now; t += calme.matches ? 0 : dt; temps.value = t;
    // Si la machine peine, on baisse la définition plutôt que la fluidité
    if (pret && ++images > 30 && brut < 0.12) { lent = lent * 0.95 + brut * 0.05; if (lent > 0.028 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.84); plafond = ratio * 1.1; lent = 0.017; images = 0; mesurer(); } else if (images > 360 && lent < 0.0175 && ratio < plafond * 0.99) { ratio = Math.min(plafond, ratio * 1.1); images = 0; mesurer(); } }

    const d = premier ? 1 : 1 - Math.exp(-dt * 7); if (!souris.vu && !calme.matches) { souris.x = 0.42 * Math.sin(t * 0.55); souris.y = 0.36 + 0.16 * Math.sin(t * 0.83); } souris.sx += (souris.x - souris.sx) * d; souris.sy += (souris.y - souris.sy) * d;
    bouger(dt); ici = marcher(progression()); const i = ici.salle, vues = autour[i], pose = ici.pose, vueN = vues[ici.n], net = lisse((ici.w[ici.n] - 0.5) / 0.42);
    situer(i); if (montree !== i + "/" + ici.n) { montree = i + "/" + ici.n; vues.forEach((v, n) => (v.fiche.hidden = n !== ici.n)); const b = cartels[i].querySelector("[data-tour] span"); b.textContent = vues[(ici.n + 1) % vues.length].fiche.dataset.vers; }
    cartels.forEach((c, n) => { const v = n === i ? lisse((pose - 0.35) / 0.5) : 0; c.style.opacity = v; c.style.visibility = v > 0.01 ? "visible" : "hidden"; c.style.translate = `0 ${(1 - v) * 18}px`; });
    // On ne dessine que la salle courante et ses voisines
    autour.forEach((v, n) => v.forEach(({ o }, m) => { if (o && o.groupe !== rayons.groupe) o.groupe.visible = Math.abs(n - i) <= 1 || (n === 6 && m === 0); }));

    const dt2 = calme.matches ? 0.05 : dt; vues.forEach(({ o }, n) => { if (o?.animer && ((n === 0 && !o.lourd) || ici.w[n] > 0.004 || premier)) o.animer(t, dt2); });
    if (i === 2 && !dejaPhoto && pose > 0.4) { dejaPhoto = true; aTirer = 0; } if (aTirer >= 0) { photographier(aTirer); aTirer = -1; }

    preparer();
    // Où se tient le projecteur, et ce qu'il vise
    const sujetN = i === 1 ? o1 : vueN.o?.peindre ? vueN.o : null, travail = sujetN && pose > 0.5, plein = i === 1 ? 1 : net, seul = i ? lisse((pose - 0.4) / 0.6) : 0;
    if (travail) eclairer(sujetN, souris.sx, souris.sy);
    else { rayon.setFromCamera(pt.set(souris.sx, souris.sy, 0), camera); but.copy(rayon.ray.origin).addScaledVector(rayon.ray.direction, 8); ou.copy(camera.position).add(tmp.set(1.5, 0.35, 0.1).applyQuaternion(camera.quaternion)); proj.angle = portrait ? 0.24 : 0.3; }
    fixer(); const force = Math.abs(pose - 0.5) * 2; proj.intensity = (i ? 3.5 * (vueN.o?.gain?.() ?? 1) : 4.0) * (travail ? force * plein : i === 0 ? force : 0.55 * force);
    ciel.intensity = 2.35 * (i ? lerp(1, i === 6 ? 0.8 : 0.78, seul) : 1); veille.value = 1 - 0.62 * seul; jour.intensity = 0.9 * (1 - 0.8 * seul); jour.position.set(-2, 6, camera.position.z + 5); jour.target.position.set(0, 1, camera.position.z - 3); jour.target.updateMatrixWorld();
    peindre(travail ? sujetN : null);

    // La salle 1 garde sa vraie machine : elle suit la lampe, et son faisceau se voit quand on se tourne
    if (Math.abs(i - 1) <= 1) { if (travail && i === 1) p1.placer(ou, but, 1); else if (premier || i !== 1) { eclairer(o1, 0, 0); p1.placer(ou, but, 0.12); } }
    rayons.placer(proj.shadow.camera, proj.angle, 2.75 + HW - 0.24, travail && i === 1 ? force * (0.1 + 0.9 * lisse(Math.abs(replie(tete.a)) / 1.1)) : 0, camera, vh * ratio * 1.6);

    const vf = film >= 0 && i === 2 ? lisse((pose - 0.3) / 0.5) * ici.w[0] : 0, u = fin.uniforms; if (film >= 0) u.uL.value = tables[film]; u.uF.value = vf; u.uT.value = t; u.uE.value = 1 + (calme.matches || i !== 2 ? 0 : 0.9 * Math.exp(-(t - flash) * 9) * (ici.n ? 1 : 0));
    renderer.setRenderTarget(cible); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(ecran, plat); premier = false;
  }
  // La salle courante : elle s'allume sur le plan, et la précédente se tait
  function situer(i) {
    if (i === dernier) return;
    pieces.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"))); document.body.classList.toggle("accueil", i === 0);
    taire(dernier); dernier = i; ecrire(i);
  }
  // En version texte, la salle courante est la dernière dont le cartel a passé le milieu de l'écran
  function lue() { const y = scrollY + innerHeight / 2; let i = 0; while (i < sections.length - 1 && sections[i + 1].offsetTop <= y) i++; return i; }
  document.fonts.load("400 40px Federo"); document.fonts.load("700 40px Ysabeau");
  requestAnimationFrame(trame);
}
