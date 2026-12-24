// The visit: scrolling walks, dragging turns your head, the cursor holds the projector, clicking makes a work react.
import * as THREE from "three";
import { ROOMS, HW, D, T, zc, reducedMotion, build, merge, word, plaster, time, ambient } from "./museum.js";
import { flowerPanel, compactCamera, watch, veiledBust, shuttle, cursor, testCard } from "./works.js";
import { buildingSite, projector, beam, subject, wave, pinWall, departures, agents, team, storeroom } from "./surroundings.js";
import { FILMS, LUT_SIZE } from "../data/films.js";
import { text } from "./strings.js";

const $ = (s) => document.querySelector(s), sections = [...document.querySelectorAll("main > section")], labels = sections.map((s) => s.firstElementChild);
const { PI } = Math;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, smooth = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const wrapAngle = (a) => a - 2 * PI * Math.round(a / (2 * PI)); // wraps an angle between -π and π

// Floor plan: the navigation is the museum map
$("#plan").innerHTML = ROOMS.map((s, i) => `<a href="#${s.id}" style="--p:${s.wall}" aria-label="${sections[i].dataset.room}"><i></i><span aria-hidden="true">${sections[i].dataset.room}</span></a>`).join("");
const planRooms = [...document.querySelectorAll("#plan a")];

function setTextMode(on) {
  document.body.classList.toggle("text-mode", on); const b = $("#mode"); b.setAttribute("aria-pressed", on); b.innerHTML = on ? text.mode3d : text.modeText;
  labels.forEach((c) => c.removeAttribute("style"));
}

try { start(); } catch (e) { console.error(e); setTextMode(true); $("#mode").hidden = true; }

function start() {
  const canvas = $("#scene"), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
  const touch = matchMedia("(pointer: coarse)").matches; let ratio = Math.min(devicePixelRatio, touch ? 1.5 : 1.75);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 90); scene.background = new THREE.Color("#0b0605");
  build(scene);

  const sky = new THREE.HemisphereLight("#fff6ea", "#c2ad9c", 2.35), daylight = new THREE.DirectionalLight("#ffeeda", 0.9); daylight.position.set(-2, 6, 5); scene.add(sky, daylight, daylight.target);

  // The projector: a real light that carries an image
  const S = touch ? 768 : 1024, image = Object.assign(document.createElement("canvas"), { width: S, height: S }), g = image.getContext("2d");
  const imageMap = new THREE.CanvasTexture(image); imageMap.generateMipmaps = false; imageMap.minFilter = THREE.LinearFilter;
  const proj = new THREE.SpotLight("#fff", 1, 0, 0.42, 0.12, 0); proj.map = imageMap; proj.castShadow = true; proj.shadow.mapSize.setScalar(touch ? 1024 : 1536); proj.shadow.bias = -0.0006; proj.shadow.normalBias = 0.018; proj.shadow.radius = 3; proj.shadow.camera.near = 0.6; proj.shadow.camera.far = 26; scene.add(proj, proj.target);

  // The name, in plaster letters above the first door
  const plasterMat = plaster(0), wallZ = zc(0) - D / 2, wideName = word("YOUNES MAHFOUDI", 0.56, 0.14, plasterMat), topName = word("YOUNES", 0.42, 0.12, plasterMat), bottomName = word("MAHFOUDI", 0.42, 0.12, plasterMat);
  wideName.position.set(0, 3.5, wallZ); topName.position.set(0, 4.05, wallZ); bottomName.position.set(0, 3.48, wallZ); scene.add(wideName, topName, bottomName);

  // Color grading: the 17x17x17 tables from the CHDK module, applied to the frame and to the prints
  const tables = FILMS.map(({ lut }) => { const s = atob(lut), n = LUT_SIZE ** 3, d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = s.charCodeAt(i * 3 + c); d[i * 4 + 3] = 255; } const t = new THREE.Data3DTexture(d, LUT_SIZE, LUT_SIZE, LUT_SIZE); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  let film = -1, toPrint = -1, flash = -9;
  const voice = $("#voice"), o1 = flowerPanel(), o2 = compactCamera((n) => { film = n; if (n >= 0) { toPrint = n; flash = t; } }), o3 = watch(), o4 = veiledBust(voice, () => updateStatus(4)), o5 = shuttle(), o6 = cursor();
  for (const o of [o1, o2, o3, o4, o5, o6]) { for (const v of o.moving || []) if (v.isGroup) merge(v); merge(o.group, o.moving); }
  const p1 = projector(imageMap), lightBeam = beam(imageMap), p2 = subject(o2); scene.add(lightBeam.group);
  const agentLine = agents(), miniatures = storeroom([{ group: o1.group, k: 0.3, dy: -0.35, room: 1 }, { group: o2.group, k: 0.38, dy: -0.08, dz: -0.1, room: 2 }, { group: o3.group, k: 0.3, dy: -0.16, room: 3 }, { group: o4.group, k: 0.36, dy: 0, dz: -0.08, room: 4 }, { group: o5.group, k: 0.27, dy: 0, dz: 0, room: 5 }]);
  // For each room, the views around the visitor: the angle of the head, then what stands there
  const around = [
    [{ a: 0 }, { a: PI, o: buildingSite() }], [{ a: 0, o: o1 }, { a: PI / 2, o: { group: lightBeam.group, ...p1.profile, status: o1.status, act: o1.act } }, { a: PI, o: { ...p1, status: o1.status, act: o1.act } }], [{ a: 0, o: o2 }, { a: PI, o: p2 }], [{ a: 0, o: o3 }, { a: PI, o: wave(o3) }],
    [{ a: 0, o: o4 }, { a: PI, o: pinWall(o4, voice) }], [{ a: 0, o: o5 }, { a: PI, o: departures(o5) }], [{ a: 0, o: o6 }, { a: -PI / 2, o: agentLine }, { a: PI, o: miniatures }, { a: PI / 2, o: team() }],
  ];
  around.forEach((views, i) => views.forEach((v, n) => { v.card = labels[i].querySelectorAll(".card")[n]; v.key = `${i}${n ? "abc"[n - 1] : ""}`; if (v.o) scene.add(v.o.group); }));
  agentLine.onStatus = () => updateStatus(6);
  const anchor = (o) => o.anchor || o.group;
  // Lamps stand near the opposite wall: same direction, same framing, more distance
  for (const [v] of around.slice(1)) { const o = v.o; if (o.fixed) continue; const [x, y, z, a] = o.lamp, [cx, cy, cz] = o.center, k = (2 * HW - 1.5 - cz) / (z - cz); o.lamp = [cx + (x - cx) * k, cy + (y - cy) * k, 2 * HW - 1.5, Math.atan(Math.tan(a) / k)]; o.setback = k; }

  function updateStatus(i) { for (const { o, key } of around[i]) { const e = $(`[data-status="${key}"]`), b = $(`[data-act="${key}"]`); if (e && o?.status) e.textContent = o.status(); if (b && o?.buttonText) b.textContent = o.buttonText(); } }
  const act = (key) => { const i = parseInt(key, 10), v = around[i].find((q) => q.key === key); if (v?.o?.act) { v.o.act(); updateStatus(i); } };

  const frameTarget = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const finish = new THREE.ShaderMaterial({
    uniforms: { uI: { value: frameTarget.texture }, uL: { value: tables[0] }, uF: { value: 0 }, uT: { value: 0 }, uE: { value: 1 }, uR: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `precision highp sampler3D;varying vec2 v;uniform sampler2D uI;uniform sampler3D uL;uniform float uF,uT,uE;uniform vec2 uR;
      vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float k=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),k);}
      float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 c=texture2D(uI,v).rgb*uE;vec2 d=v-.5;c*=1.-dot(d,d)*.55;c=clamp(neutral(c),0.,1.);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));
       vec3 l=texture(uL,c*(16./17.)+.5/17.).rgb;c=mix(c,l,uF);float gr=h(gl_FragCoord.xy+floor(uT*24.)*17.3)-.5;c+=gr*mix(.012,.075*(1.-c.g*.6),uF);gl_FragColor=vec4(c,1.);}`,
  });
  const screenScene = new THREE.Scene(), flatCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); screenScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish));

  /* Stations: where the visitor stands for each view */
  let portrait = false, vw = 1, vh = 1, stations = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
  const heading = (s) => { const d = s.v.clone().sub(s.p); s.yaw = Math.atan2(-d.x, -d.z); s.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); return s; };
  const framing = { get dx() { return portrait ? 0 : 0.14; }, get dy() { return portrait ? 0.2 : 0; } };
  // On a narrow screen, widen the field of view until the useful width of the view fits
  const fieldOfView = (w, p, v) => (!portrait ? w.fov : w.halfWidth ? clamp((360 / PI) * Math.atan((w.halfWidth * vh) / (vw * p.distanceTo(v))), w.fov, 84) : Math.min(74, w.fov * 1.42));
  function station(i, n) {
    const c = ROOMS[i].side, z = zc(i), { o, a } = around[i][n];
    if (n === 0) {
      if (i === 0) return heading({ p: V(0, 1.72, z + D / 2 - 0.15), v: V(0, portrait ? 2.35 : 2.2, z - D / 2), fov: portrait ? 56 : 43, dx: 0, dy: 0 });
      if (i === 6) return heading({ p: V(0, 1.7, z + 1.95), v: V(0, 1.75, z - 2.75), fov: portrait ? 58 : 40, dx: framing.dx, dy: portrait ? 0.17 : 0 });
      return heading({ p: V(c * (HW - (portrait ? 6.7 : 6.35)), 1.66, z + (portrait ? 0.7 : 1.5)), v: V(c * (HW - o.center[2]), o.center[1] + (portrait ? 0.05 : 0), z - 0.1), fov: portrait ? (i === 5 ? 66 : 55) : o.fov, dx: portrait ? 0 : 0.15, dy: framing.dy });
    }
    const w = o.view; if (w.p) return heading({ p: V(...w.p), v: V(...o.world), fov: fieldOfView(w, V(...w.p), V(...o.world)), dx: w.dx ?? framing.dx, dy: framing.dy });
    const r = anchor(o); r.updateMatrixWorld(); const v = V(...o.center).applyMatrix4(r.matrixWorld), axis = V(0, 0, 1).applyQuaternion(r.quaternion), p = V(r.position.x, 1.66, r.position.z).addScaledVector(axis, w.dist).add(V(axis.x ? 0 : w.dz, 0, axis.x ? w.dz : 0));
    return heading({ p, v, fov: fieldOfView(w, p, v), dx: portrait ? 0 : w.dx ?? framing.dx, dy: framing.dy });
  }

  /* The visitor's head: free over 360°, it swings back to the walking direction as soon as you move on */
  const head = { a: 0, va: 0, h: 0, vh: 0, held: false, momentum: 0, returning: false, magnet: false, dir: 0 };
  // How much each view counts: a smooth blend from the one you leave to the next, whatever the gap between them
  const fullTurn = (x) => ((x % (2 * PI)) + 2 * PI) % (2 * PI);
  function weights(views, a) { let g = 0, d = 0, eg = 9, ed = 9; views.forEach((v, n) => { const x = fullTurn(a - v.a), y = fullTurn(v.a - a) || 2 * PI; if (x < eg) { eg = x; g = n; } if (y < ed) { ed = y; d = n; } }); const u = smooth(eg / (eg + ed)); return views.map((_, n) => (n === g ? 1 - u : 0) + (n === d ? u : 0)); }
  const turnBy = (d) => { head.va += d; head.momentum = 0; head.returning = head.magnet = false; };
  function turnToNext() { const views = around[here.room], n = (activeView(views) + 1) % views.length, b = views[n].a; const dir = here.room === 6 ? -1 : 1; let d = wrapAngle(b - head.va); if (d * dir < 0.01) d += dir * 2 * PI; turnBy(d); }
  const activeView = (views) => { const w = weights(views, head.va); return w.indexOf(Math.max(...w)); };

  let paths = [];
  const pos = V(0, 0, 0), view = V(0, 0, 0), tmp = V(0, 0, 0), euler = new THREE.Euler(0, 0, 0, "YXZ");
  function walk(p) {
    const i = Math.min(ROOMS.length - 1, Math.floor(p)), a = stations[i][0], b = stations[Math.min(i + 1, ROOMS.length - 1)][0], f = p - i;
    let k = i === ROOMS.length - 1 ? 0 : smooth((f - 0.22) / 0.7); if (reducedMotion.matches) k = f > 0.5 ? 1 : 0;
    const zp = zc(i) - D / 2 - T / 2; if (k > 0) paths[i].getPointAt(k, pos); else pos.copy(a.p);
    const ahead = tmp.set(0, 1.75, zp - 7), w1 = smooth(k / 0.42), w2 = smooth((k - 0.55) / 0.45); view.copy(a.v).lerp(ahead, w1).lerp(b.v, w2).sub(pos);
    const room = k < 0.5 ? i : i + 1, settled = 1 - smooth(Math.min(k, 1 - k) / 0.22), views = around[room], w = weights(views, head.a), q = smooth(k); let yaw = Math.atan2(-view.x, -view.z), pitch = Math.atan2(view.y, Math.hypot(view.x, view.z)), fov = lerp(a.fov, b.fov, q), dx = lerp(a.dx, b.dx, q), dy = lerp(a.dy, b.dy, q);
    // Turning your head also shifts you a few steps, so that you see what stands opposite properly
    const A = stations[room][0], P0 = tmp.copy(pos); let L = yaw + head.a;
    views.forEach((v, n) => { if (!n) return; const s = stations[room][n], u = w[n] * settled; if (u < 1e-4) return; pos.addScaledVector(V(0, 0, 0).subVectors(s.p, P0), u); L += wrapAngle(s.yaw - A.yaw - v.a) * u; pitch += (s.pitch - pitch) * u; fov += (s.fov - fov) * u; dx += (s.dx - dx) * u; dy += (s.dy - dy) * u; });
    if (!reducedMotion.matches) { pos.y += Math.sin(k * PI * 7) * 0.018 * Math.sin(k * PI); L -= mouse.sx * 0.035; pitch += (mouse.sy - 0.2) * 0.02; }
    camera.position.copy(pos); camera.quaternion.setFromEuler(euler.set(clamp(pitch + head.h, -1.2, 1.2), L, 0)); camera.fov = fov;
    camera.setViewOffset(vw, vh, -dx * vw, dy * vh, vw, vh); camera.updateMatrixWorld();
    return { room, settled, k, w, n: w.indexOf(Math.max(...w)) };
  }

  function measure() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; portrait = vw / vh < 0.85; camera.aspect = vw / vh; renderer.setPixelRatio(ratio); renderer.setSize(vw, vh, false);
    frameTarget.setSize(Math.floor(vw * ratio), Math.floor(vh * ratio)); wideName.visible = !portrait; topName.visible = bottomName.visible = portrait; stations = around.map((v, i) => v.map((_, n) => station(i, n)));
    paths = stations.slice(1).map(([b], i) => { const z = zc(i) - D / 2 - T / 2; return new THREE.CatmullRomCurve3([stations[i][0].p, V(0, 1.68, z + 1.7), V(0, 1.68, z - 1.3), b.p], false, "centripetal"); });
  }
  addEventListener("resize", measure); measure();

  /* Input */
  const mouse = { x: 0.12, y: 0.35, sx: 0.12, sy: 0.35, seen: false }, isTextMode = () => document.body.classList.contains("text-mode"); let drag = null, dragging = false;
  const perPixel = () => (2.1 * camera.fov * (PI / 180)) / vh;
  for (const type of ["pointermove", "pointerdown"]) addEventListener(type, (e) => { mouse.x = (e.clientX / vw) * 2 - 1; mouse.y = 1 - (e.clientY / vh) * 2; mouse.seen = true; }, { passive: true });
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), a0: head.va, gain: e.pointerType === "mouse" ? 1 : 1.9 }; dragging = false; });
  addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragging) { if (Math.hypot(dx, dy) < 7) return; dragging = true; head.held = true; head.returning = head.magnet = false; head.momentum = 0; document.body.classList.add("turning"); }
    const m = performance.now(), dt = Math.max(1, m - drag.t), d = dx * perPixel() * drag.gain; head.va += d; head.momentum = lerp(head.momentum, (d / dt) * 1000, 0.4); if (e.pointerType === "mouse") head.vh = clamp(head.vh + dy * perPixel() * 0.8, -0.6, 0.75); drag.x = e.clientX; drag.y = e.clientY; drag.t = m;
  }, { passive: true });
  const release = (e) => { if (!drag || e.pointerId !== drag.id) return; if (dragging) { if (performance.now() - drag.t > 90) head.momentum = 0; head.magnet = true; head.dir = Math.sign(head.va - drag.a0); } drag = null; head.held = false; document.body.classList.remove("turning"); };
  addEventListener("pointerup", release); addEventListener("pointercancel", release);
  addEventListener("wheel", (e) => { if (!isTextMode() && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { head.va -= e.deltaX * 0.0022; head.dir = -Math.sign(e.deltaX); head.magnet = true; head.momentum = 0; head.returning = false; } }, { passive: true });
  const picker = new THREE.Raycaster(), miniatureAt = (e) => { if (here.room !== 6 || here.n !== 2) return null; picker.setFromCamera(tmp.set((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2, 0), camera); return picker.intersectObjects(miniatures.minis)[0]?.object.userData.room; };
  addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]"); if (b) return act(b.dataset.act); if (e.target.closest("[data-turn]")) return turnToNext();
    if (isTextMode() || dragging || e.target.closest("a,button,.label > *, header")) return; const m = miniatureAt(e); if (m) sections[m].scrollIntoView(); else act(around[here.room][here.n].key);
  });
  addEventListener("keydown", (e) => { if (e.altKey || e.ctrlKey || e.metaKey || isTextMode()) return; const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key]; if (d) { e.preventDefault(); turnBy(d * PI / 4); } });
  $("#mode").addEventListener("click", () => { hush(here.room); setTextMode(!isTextMode()); measure(); sections[here.room].scrollIntoView({ behavior: "instant" }); });

  const progress = () => { const y = scrollY; let i = 0; while (i < sections.length - 1 && sections[i + 1].offsetTop <= y + 1) i++; return i === sections.length - 1 ? i : i + clamp((y - sections[i].offsetTop) / sections[i].offsetHeight, 0, 0.9999); };
  let restY = scrollY, seenY = scrollY, restTime = 0;

  let here = { room: 0, settled: 1, n: 0, w: [1, 0] }, lastTime = performance.now(), t = 0, lastRoom = -1, frameTime = 0.016, frames = 0, maxRatio = ratio, ready = false, shown = "", photoTaken = false;
  const pt = V(0, 0, 0), lampAim = V(0, 0, 0), lampPos = V(0, 0, 0), raycaster = new THREE.Raycaster(); let firstFrame = true;
  const hush = (i) => around[i]?.forEach((v) => v.o?.leave?.());

  function moveHead(dt) {
    // Scrolling means walking: the head swings back to the walking direction
    if (Math.abs(scrollY - seenY) > 0.5) { seenY = scrollY; restTime = 0; if (Math.abs(scrollY - restY) > vh * 0.05 && !head.held) { head.returning = true; head.magnet = false; } } else if ((restTime += dt) > 0.25) restY = scrollY;
    const views = around[here.room];
    if (head.returning) { const c = 2 * PI * Math.round(head.va / (2 * PI)); head.va += (c - head.va) * (1 - Math.exp(-dt * 6)); head.vh *= Math.exp(-dt * 6); if (Math.abs(c - head.va) < 0.002) { head.va -= c; head.a -= c; head.vh = 0; head.returning = false; } }
    else if (!head.held) { head.va += head.momentum * dt; head.momentum *= Math.exp(-dt * 4.5); if (head.magnet && Math.abs(head.momentum) < 0.5) { const e = views.map((v) => wrapAngle(v.a - head.va)).reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a)); if (Math.abs(e) < (e * head.dir < 0 ? 0.1 : 0.55)) { head.va += e * (1 - Math.exp(-dt * 3)); head.vh *= Math.exp(-dt * 2); } } }
    const k = reducedMotion.matches ? 1 : 1 - Math.exp(-dt * (head.held ? 22 : 5.5)); head.a += (head.va - head.a) * k; head.h += (head.vh - head.h) * k;
  }

  // Puts the lamp in front of a work and paints its image
  function aimLamp(o, dx, dy) { const [lx, ly, lz, la] = o.lamp, r = anchor(o), q = o === o1 ? 0 : o.setback || 1; r.updateMatrixWorld(); lampPos.set(lx + dx * (q ? 1.4 * q : 1.75), ly + dy * (q ? 0.8 * q : 0.3), lz).applyMatrix4(r.matrixWorld); lampAim.set(...o.center).applyMatrix4(r.matrixWorld); proj.angle = la; }
  function setLamp() { proj.position.copy(lampPos); proj.target.position.copy(lampAim); proj.updateMatrixWorld(); proj.target.updateMatrixWorld(); proj.shadow.updateMatrices(proj); }
  function paint(o) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, S, S); if (o) { const m = anchor(o).matrixWorld, cam = proj.shadow.camera; o.paint(g, S, t, (x, y, z) => { pt.set(x, y, z).applyMatrix4(m).project(cam); return [(pt.x * 0.5 + 0.5) * S, (0.5 - pt.y * 0.5) * S]; }); } else testCard(g, S, t); imageMap.needsUpdate = true; }

  // A real print: the scene is rendered through the lens of the camera, then goes through the color table of the film
  const negative = new THREE.WebGLRenderTarget(640, 480, { type: THREE.HalfFloatType, samples: 4 });
  function takePhoto(n) {
    const r = anchor(p2), cam = p2.photoCamera; aimLamp(p2, 0.15, 0.1); setLamp(); paint(p2); proj.intensity = 3.6; sky.intensity = 2.1; ambient.value = 0.62; daylight.intensity = 0.3;
    o2.group.updateMatrixWorld(); cam.position.set(0.2, 1.6, 1.7).applyMatrix4(o2.group.matrixWorld); cam.lookAt(tmp.copy(p2.L).applyMatrix4(r.matrixWorld)); cam.updateMatrixWorld(); lightBeam.group.visible = false;
    renderer.setRenderTarget(negative); renderer.render(scene, cam); const u = finish.uniforms; u.uI.value = negative.texture; u.uL.value = tables[n]; u.uF.value = 1; u.uE.value = 1.12; renderer.setRenderTarget(p2.print(n, t)); renderer.render(screenScene, flatCamera); u.uI.value = frameTarget.texture; renderer.setRenderTarget(null);
  }

  // While the visitor reads the entrance, every room is drawn once at a tiny size, so nothing stutters when they get there
  const warmupTarget = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType, samples: 4 }), wideCamera = new THREE.PerspectiveCamera(100, 1, 0.1, 60), queue = around.flatMap((v, i) => v.map((q) => ({ i, o: q.o }))).filter((q) => q.o && q.o.group !== lightBeam.group); let pause = 0;
  function warmUp() {
    if (ready || pause-- > 0) return; const q = queue.shift(); if (!q) {
      // The beam comes last: it is the slowest drawing to prepare
      ready = true; aimLamp(o1, 0, 0); setLamp(); wideCamera.position.set(0, 1.7, zc(1) + 3); wideCamera.lookAt(0, 1.7, zc(1)); wideCamera.updateMatrixWorld(); lightBeam.group.traverse((x) => (x.frustumCulled = false));
      lightBeam.aim(proj.shadow.camera, proj.angle, 2.75 + HW - 0.24, 1, wideCamera, 40); renderer.setRenderTarget(warmupTarget); renderer.render(scene, wideCamera); renderer.setRenderTarget(null); return;
    } pause = 3; const wasVisible = around.flat().filter((v) => v.o).map((v) => [v.o.group, v.o.group.visible]), culled = [];
    wasVisible.forEach(([x]) => (x.visible = x === q.o.group)); q.o.group.traverse((x) => { if (x.frustumCulled) { x.frustumCulled = false; culled.push(x); } });
    q.o.animate?.(t, 0.016); if (q.o.paint) { aimLamp(q.o, 0, 0); setLamp(); paint(q.o); } wideCamera.position.set(0, 1.7, zc(q.i)); wideCamera.lookAt(q.o.group.position.x || 5, 1.7, zc(q.i)); wideCamera.updateMatrixWorld();
    renderer.setRenderTarget(warmupTarget); renderer.render(scene, wideCamera); renderer.setRenderTarget(null); wasVisible.forEach(([x, b]) => (x.visible = b)); culled.forEach((x) => (x.frustumCulled = true));
  }

  function frame(now) {
    requestAnimationFrame(frame); if (document.hidden) { lastTime = now; return; }
    if (isTextMode()) { lastTime = now; here.room = roomBeingRead(); enterRoom(here.room); return; }
    const raw = (now - lastTime) / 1000, dt = clamp(raw, 0, 0.05); lastTime = now; t += reducedMotion.matches ? 0 : dt; time.value = t;
    // If the machine struggles, lower the resolution rather than the frame rate
    if (ready && ++frames > 30 && raw < 0.12) { frameTime = frameTime * 0.95 + raw * 0.05; if (frameTime > 0.028 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.84); maxRatio = ratio * 1.1; frameTime = 0.017; frames = 0; measure(); } else if (frames > 360 && frameTime < 0.0175 && ratio < maxRatio * 0.99) { ratio = Math.min(maxRatio, ratio * 1.1); frames = 0; measure(); } }

    const d = firstFrame ? 1 : 1 - Math.exp(-dt * 7); if (!mouse.seen && !reducedMotion.matches) { mouse.x = 0.42 * Math.sin(t * 0.55); mouse.y = 0.36 + 0.16 * Math.sin(t * 0.83); } mouse.sx += (mouse.x - mouse.sx) * d; mouse.sy += (mouse.y - mouse.sy) * d;
    moveHead(dt); here = walk(progress()); const i = here.room, views = around[i], settled = here.settled, currentView = views[here.n], focus = smooth((here.w[here.n] - 0.5) / 0.42);
    enterRoom(i); if (shown !== i + "/" + here.n) { shown = i + "/" + here.n; views.forEach((v, n) => (v.card.hidden = n !== here.n)); const b = labels[i].querySelector("[data-turn] span"); b.textContent = views[(here.n + 1) % views.length].card.dataset.to; }
    labels.forEach((c, n) => { const v = n === i ? smooth((settled - 0.35) / 0.5) : 0; c.style.opacity = v; c.style.visibility = v > 0.01 ? "visible" : "hidden"; c.style.translate = `0 ${(1 - v) * 18}px`; });
    // Draw only the current room and its neighbors
    around.forEach((v, n) => v.forEach(({ o }, m) => { if (o && o.group !== lightBeam.group) o.group.visible = Math.abs(n - i) <= 1 || (n === 6 && m === 0); }));

    const dt2 = reducedMotion.matches ? 0.05 : dt; views.forEach(({ o }, n) => { if (o?.animate && ((n === 0 && !o.heavy) || here.w[n] > 0.004 || firstFrame)) o.animate(t, dt2); });
    if (i === 2 && !photoTaken && settled > 0.4) { photoTaken = true; toPrint = 0; } if (toPrint >= 0) { takePhoto(toPrint); toPrint = -1; }

    warmUp();
    // Where the projector stands, and what it aims at
    const litWork = i === 1 ? o1 : currentView.o?.paint ? currentView.o : null, working = litWork && settled > 0.5, full = i === 1 ? 1 : focus, dim = i ? smooth((settled - 0.4) / 0.6) : 0;
    if (working) aimLamp(litWork, mouse.sx, mouse.sy);
    else { raycaster.setFromCamera(pt.set(mouse.sx, mouse.sy, 0), camera); lampAim.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, 8); lampPos.copy(camera.position).add(tmp.set(1.5, 0.35, 0.1).applyQuaternion(camera.quaternion)); proj.angle = portrait ? 0.24 : 0.3; }
    setLamp(); const strength = Math.abs(settled - 0.5) * 2; proj.intensity = (i ? 3.5 * (currentView.o?.gain?.() ?? 1) : 4.0) * (working ? strength * full : i === 0 ? strength : 0.55 * strength);
    sky.intensity = 2.35 * (i ? lerp(1, i === 6 ? 0.8 : 0.78, dim) : 1); ambient.value = 1 - 0.62 * dim; daylight.intensity = 0.9 * (1 - 0.8 * dim); daylight.position.set(-2, 6, camera.position.z + 5); daylight.target.position.set(0, 1, camera.position.z - 3); daylight.target.updateMatrixWorld();
    paint(working ? litWork : null);

    // Room 1 keeps its real machine: it follows the lamp, and its beam shows when you turn around
    if (Math.abs(i - 1) <= 1) { if (working && i === 1) p1.aim(lampPos, lampAim, 1); else if (firstFrame || i !== 1) { aimLamp(o1, 0, 0); p1.aim(lampPos, lampAim, 0.12); } }
    lightBeam.aim(proj.shadow.camera, proj.angle, 2.75 + HW - 0.24, working && i === 1 ? strength * (0.1 + 0.9 * smooth(Math.abs(wrapAngle(head.a)) / 1.1)) : 0, camera, vh * ratio * 1.6);

    const vf = film >= 0 && i === 2 ? smooth((settled - 0.3) / 0.5) * here.w[0] : 0, u = finish.uniforms; if (film >= 0) u.uL.value = tables[film]; u.uF.value = vf; u.uT.value = t; u.uE.value = 1 + (reducedMotion.matches || i !== 2 ? 0 : 0.9 * Math.exp(-(t - flash) * 9) * (here.n ? 1 : 0));
    renderer.setRenderTarget(frameTarget); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(screenScene, flatCamera); firstFrame = false;
  }
  // The current room lights up on the plan, and the previous one goes quiet
  function enterRoom(i) {
    if (i === lastRoom) return;
    planRooms.forEach((a, n) => (n === i ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current"))); document.body.classList.toggle("at-entrance", i === 0);
    hush(lastRoom); lastRoom = i; updateStatus(i); $("#lang").hash = i ? ROOMS[i].id : ""; // changing language keeps you in the same room
  }
  // In text mode, the current room is the last one whose label has passed the middle of the screen
  function roomBeingRead() { const y = scrollY + innerHeight / 2; let i = 0; while (i < sections.length - 1 && sections[i + 1].offsetTop <= y) i++; return i; }
  document.fonts.load("400 40px Federo"); document.fonts.load("700 40px Ysabeau");
  requestAnimationFrame(frame);
}
