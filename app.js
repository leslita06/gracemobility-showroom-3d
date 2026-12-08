import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const $ = (s) => document.querySelector(s);
const DEBUG = new URLSearchParams(location.search).has("debug");

/* ---------- Données ---------- */
const COULEURS = [
  { id: "vert", nom: "Vert d'eau", hex: "#93CDB9" },
  { id: "blanc", nom: "Blanc nacré", hex: "#ECEBE4" },
  { id: "gris", nom: "Gris lune", hex: "#AEB4BA" },
  { id: "bleu", nom: "Bleu glacier", hex: "#B5D1E2" },
  { id: "noir", nom: "Noir minuit", hex: "#24272C" },
];
const SRC = "Source : fiche Wuling Bingo Plus (Wikipédia, données constructeur). À confirmer pour la version vendue en Côte d'Ivoire.";
const POINTS = [
  { id: "autonomie", n: 1, label: "Autonomie", court: "401 à 510 km selon version",
    k: "Batterie 50,6 kWh LFP", t: "401 à 510 km d'autonomie",
    p: "Selon la version, au cycle chinois CLTC. En conduite réelle à Abidjan, prévoir moins : pour 200 km par jour, une recharge chaque nuit suffit largement.",
    pos: [0.5, 0.25, 0.02], nrm: [1, 0, 0], cam: [5.6, 1.1, 1.4], tgt: [0, 0.55, 0], img: "img/bingo-plus-avant.jpg", alt: "Wuling Bingo Plus vu de trois quarts avant" },
  { id: "recharge", n: 2, label: "Recharge rapide", court: "30 → 80 % en 30 à 35 min",
    k: "Borne rapide DC", t: "De 30 à 80 % en 30 à 35 min",
    p: "Sur borne rapide en courant continu. À la maison ou au dépôt, la recharge lente se fait la nuit, sur une prise dédiée installée par un électricien.",
    pos: [0.16, 0.46, 0.5], nrm: [0.3, 0.2, 1], cam: [2.2, 1.3, 5.6], tgt: [0.2, 0.6, 1.2], img: "img/bingo-plus-face.jpg", alt: "Face avant du Wuling Bingo Plus" },
  { id: "coffre", n: 3, label: "Coffre", court: "Jusqu'à 1 450 L",
    k: "Hayon arrière", t: "Jusqu'à 1 450 L de chargement",
    p: "Sièges arrière rabattus. Empattement de 2,61 m, le plus long de sa catégorie selon le constructeur : de la place pour les jambes à l'arrière.",
    pos: [0, 0.58, -0.5], nrm: [0, 0.15, -1], cam: [1.4, 1.9, -5.6], tgt: [0, 0.75, 0], img: "img/bingo-plus-arriere.jpg", alt: "Wuling Bingo Plus vu de l'arrière" },
  { id: "ecran", n: 4, label: "Écrans", court: "Deux écrans séparés",
    k: "Poste de conduite", t: "Deux écrans, une cabine douce",
    p: "Combiné d'instruments et écran tactile multimédia séparés. Garnissage souple tout autour de l'habitacle et sièges en suédine.",
    pos: [0, 0.74, 0.16], nrm: [0, 1, 0.7], cam: [2.9, 1.7, 4.2], tgt: [0, 0.95, 0.3], img: "img/bingo-plus-interieur.jpg", alt: "Planche de bord du Wuling Bingo Plus" },
];
const VUES = {
  trois: { cam: [4.7, 1.75, 5.3], tgt: [0, 0.62, 0] },
  profil: { cam: [7.2, 1.15, 0.0], tgt: [0, 0.62, 0] },
  arriere: { cam: [-3.9, 1.9, -5.4], tgt: [0, 0.62, 0] },
  interieur: { cam: [2.9, 1.7, 4.2], tgt: [0, 0.95, 0.3], point: "ecran" },
};

/* ---------- Scène ---------- */
const canvas = $("#c3d"), stage = $("#stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
function studio() {
  // studio photo : fond sombre dégradé, grandes boîtes à lumière au plafond et sur les côtés
  const st = new THREE.Scene();
  const sph = new THREE.Mesh(new THREE.SphereGeometry(20, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "varying vec3 p; void main(){ float h = p.y; vec3 c = mix(vec3(0.02,0.02,0.022), vec3(0.16,0.165,0.17), smoothstep(-0.2,0.9,h)); gl_FragColor = vec4(c,1.0); }" }));
  st.add(sph);
  const boite = (w, h, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m);
  };
  boite(16, 3, 0, 12, 0, 6.0);
  boite(16, 1.2, 0, 11, 5, 4.0);
  boite(16, 1.2, 0, 11, -5, 4.0);      // plafond
  boite(3, 8, 11, 3, 4, 2.6);       // latérale droite
  boite(3, 8, -11, 3, -4, 2.2);     // latérale gauche
  boite(10, 2, 0, 2.5, 12, 1.2);    // bandeau avant
  boite(10, 2, 0, 2.5, -12, 1.0);   // bandeau arrière
  return pmrem.fromScene(st, 0.02).texture;
}
scene.environment = studio();
scene.environmentIntensity = 1.0;
const fill = new THREE.HemisphereLight(0xffffff, 0x444444, 0.35); scene.add(fill);
const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(3, 6, 4); scene.add(key);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
controls.minDistance = 3.6; controls.maxDistance = 11; controls.maxPolarAngle = 1.48; controls.minPolarAngle = 0.2;
controls.autoRotate = true; controls.autoRotateSpeed = 0.55; controls.rotateSpeed = 0.7;

function taille() {
  const r = stage.getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  camera.fov = camera.aspect < 0.9 ? 44 : 32;
  camera.updateProjectionMatrix();
}
new ResizeObserver(taille).observe(stage); taille();

function setVue(v, instant) {
  const c = new THREE.Vector3(...v.cam), t = new THREE.Vector3(...v.tgt);
  if (camera.aspect < 0.9) c.sub(t).multiplyScalar(1.06).add(t);
  if (instant) { camera.position.copy(c); controls.target.copy(t); controls.update(); return; }
  tween = { a: camera.position.clone(), b: c, ta: controls.target.clone(), tb: t, t0: performance.now(), d: 950 };
}
let tween = null;
setVue(VUES.trois, true);

/* Ombre de contact */
function ombre(L, W) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d"), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, "rgba(0,0,0,.62)"); gr.addColorStop(0.55, "rgba(0,0,0,.26)"); gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.7, L * 1.32), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003; scene.add(m);
}

/* ---------- Peinture ---------- */
const paint = new THREE.MeshPhysicalMaterial({ color: COULEURS[0].hex, roughness: 0.2, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.0 });
const verre = new THREE.MeshPhysicalMaterial({ color: 0x07090b, roughness: 0.14, metalness: 0.0, clearcoat: 0.4, clearcoatRoughness: 0.18, envMapIntensity: 0.32 });
let couleurCible = new THREE.Color(COULEURS[0].hex);
const MODE = new URLSearchParams(location.search).get("mode");
const nom = (m) => m.name.replace(/^M_2023_Honda_WR_V_RS_/, "");
const CACHER = /emblem|plate|License/i; // sigles et plaques d'origine retirés
const OBJETS_CACHES = new Set(["Object_26", "Object_41"]); // monogrammes chromés
function effacerSigles(m, avantSeul) {
  // retire les triangles chromés au centre de la calandre et du hayon (sigle de la marque d'origine)
  const geo = m.geometry; if (!geo.index) return;
  const pos = geo.attributes.position, idx = geo.index.array, keep = [], v = new THREE.Vector3();
  for (let t = 0; t < idx.length; t += 3) {
    let cx = 0, cy = 0, cz = 0;
    for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx[t + k]).applyMatrix4(m.matrixWorld); cx += v.x / 3; cy += v.y / 3; cz += v.z / 3; }
    if (!avantSeul && Math.abs(cx - 181.7) < 24 && cy > 105 && cy < 235 && (cz > -45 || cz < -695)) continue;
    if (avantSeul && Math.abs(cx - 181.7) < 21 && cy > 118 && cy < 172 && cz > -22 && Math.abs(cx - 181.7) < 21) continue;
    keep.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  geo.setIndex(keep);
}

/* ---------- Chargement ---------- */
const pinsEl = $("#pins"), pins = {};
let dims = null;
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
loader.load("models/citadine.glb", (g) => {
  const o = g.scene, cach = [];
  o.updateMatrixWorld(true);
  o.traverse((m) => {
    if (!m.isMesh) return;
    const mats = [].concat(m.material);
    if (OBJETS_CACHES.has(m.name) || mats.some((x) => CACHER.test(nom(x)))) { cach.push(m); return; }
    if (mats.some((x) => /chrome/i.test(nom(x)))) effacerSigles(m);
    else if (!mats.some((x) => /Red_paint|Windows/.test(nom(x)))) effacerSigles(m, true);
    m.material = Array.isArray(m.material) ? mats.map(remplacer) : remplacer(m.material);
  });
  cach.forEach((m) => m.parent.remove(m));
  if (MODE === "liste") { o.updateMatrixWorld(true); const L = []; o.traverse((m) => { if (m.isMesh) { const bb = new THREE.Box3().setFromObject(m); L.push([m.name, [].concat(m.material).map(nom).join("+"), bb.getCenter(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)), bb.getSize(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)), m.geometry.index ? m.geometry.index.count / 3 : 0]); } }); window.__liste = L; }
  let b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3());
  if (s.x > s.z) o.rotation.y = Math.PI / 2;
  b = new THREE.Box3().setFromObject(o); s = b.getSize(new THREE.Vector3());
  o.scale.multiplyScalar(4.09 / s.z);
  b = new THREE.Box3().setFromObject(o); s = b.getSize(new THREE.Vector3());
  const c = b.getCenter(new THREE.Vector3());
  o.position.x -= c.x; o.position.z -= c.z; o.position.y -= b.min.y;
  scene.add(o);
  dims = s; window.__dims = s.toArray();
  if (MODE !== "fond") ombre(s.z, s.x); else scene.background = new THREE.Color(0xff00ff);
  creerPins();
  $("#loader").classList.add("done");
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__pret = true; }));
}, (e) => { if (e.total) $("#loadbar").style.width = (100 * e.loaded / e.total).toFixed(0) + "%"; },
(err) => { $("#loader span").textContent = "Le modèle 3D n'a pas pu se charger. Rechargez la page."; console.warn(err); });

function remplacer(x) {
  const n = nom(x);
  if (n === "Red_paint") return paint;
  if (n === "Windows") return verre;
  if (n === "Black_paint") { x.color.set(0x050506); x.roughness = 0.22; x.metalness = 0.1; x.envMapIntensity = 0.7; }
  if (/PlasticBlack|Black1/.test(n)) { x.roughness = Math.max(x.roughness ?? 0.5, 0.55); x.envMapIntensity = 0.6; }
  return x;
}

function posPoint(p) {
  return new THREE.Vector3(p.pos[0] * dims.x, p.pos[1] * dims.y, p.pos[2] * dims.z);
}
function creerPins() {
  for (const p of POINTS) {
    const el = document.createElement("button");
    el.className = "pin"; el.dataset.id = p.id; el.setAttribute("aria-label", p.label);
    el.innerHTML = `<b>${p.n}</b><span>${p.label}</span>`;
    el.addEventListener("click", () => ouvrirPoint(p.id));
    pinsEl.appendChild(el);
    pins[p.id] = { el, v: posPoint(p), nrm: new THREE.Vector3(...p.nrm).normalize() };
  }
}

/* ---------- Interface ---------- */
const sw = $("#swatches");
COULEURS.forEach((c, i) => {
  const b = document.createElement("button");
  b.className = "sw" + (i === 0 ? " on" : ""); b.style.setProperty("--c", c.hex);
  b.title = c.nom; b.setAttribute("aria-label", c.nom);
  b.addEventListener("click", () => choisirCouleur(c, b));
  sw.appendChild(b);
});
function choisirCouleur(c, b) {
  document.querySelectorAll(".sw").forEach((x) => x.classList.toggle("on", x === b));
  couleurCible = new THREE.Color(c.hex);
  $("#colname").textContent = c.nom; $("#rcol").textContent = c.nom; $("#fcol").textContent = c.nom;
}
const feats = $("#feats");
POINTS.forEach((p) => {
  const li = document.createElement("li");
  li.innerHTML = `<button data-id="${p.id}"><b>${p.n}</b><span><strong>${p.label}</strong><small>${p.court}</small></span></button>`;
  li.firstChild.addEventListener("click", () => {
    ouvrirPoint(p.id);
    if (innerWidth <= 860) stage.scrollIntoView({ behavior: "smooth" });
  });
  feats.appendChild(li);
});
let actif = null;
function ouvrirPoint(id) {
  const p = POINTS.find((x) => x.id === id); actif = id;
  controls.autoRotate = false; $("#hint").style.opacity = 0;
  setVue(p);
  $("#cardk").textContent = p.k; $("#cardt").textContent = p.t; $("#cardp").textContent = p.p; $("#cards").textContent = SRC;
  const im = $("#cardimg");
  if (p.img) { im.src = p.img; im.alt = p.alt; im.hidden = false; } else { im.hidden = true; im.removeAttribute("src"); }
  $("#card").hidden = false; $("#card").classList.toggle("int", id === "ecran"); stage.classList.add("carte");
  document.querySelectorAll(".pin,.feats button").forEach((e) => e.classList.toggle("on", e.dataset.id === id));
}
function fermerCarte() {
  $("#card").hidden = true; actif = null; stage.classList.remove("carte");
  document.querySelectorAll(".pin,.feats button").forEach((e) => e.classList.remove("on"));
}
$("#cardx").addEventListener("click", fermerCarte);
document.querySelectorAll("#views button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll("#views button").forEach((x) => x.classList.toggle("on", x === b));
  const v = VUES[b.dataset.view]; controls.autoRotate = false; $("#hint").style.opacity = 0;
  if (v.point) ouvrirPoint(v.point); else { fermerCarte(); setVue(v); }
}));
function zoom(f) {
  controls.autoRotate = false;
  const t = controls.target, d = camera.position.clone().sub(t);
  const L = THREE.MathUtils.clamp(d.length() * f, controls.minDistance, controls.maxDistance);
  setVue({ cam: d.setLength(L).add(t).toArray(), tgt: t.toArray() });
  tween.d = 380; tween.b = d; // pas de recul supplémentaire en portrait
}
$("#zin").addEventListener("click", () => zoom(0.8));
$("#zout").addEventListener("click", () => zoom(1.25));
canvas.addEventListener("pointerdown", () => { controls.autoRotate = false; tween = null; $("#hint").style.opacity = 0; });

/* Réservation (rien n'est envoyé) */
const modal = $("#essai");
document.querySelectorAll("[data-open=essai]").forEach((b) => b.addEventListener("click", (e) => {
  e.preventDefault(); $("#formView").hidden = false; $("#okView").hidden = true; modal.hidden = false;
  setTimeout(() => modal.querySelector("input").focus({ preventScroll: true }), 50);
}));
modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-close]")) modal.hidden = true; });
addEventListener("keydown", (e) => { if (e.key === "Escape") { modal.hidden = true; fermerCarte(); } });
$("#f").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  $("#okTxt").textContent = `${f.get("date")} à ${f.get("h")}, showroom Cocody ENA. Bingo Plus ${$("#rcol").textContent}, usage ${({ VTC: "VTC / taxi", Perso: "personnel", Flotte: "flotte d'entreprise" })[f.get("u")]}.`;
  $("#formView").hidden = true; $("#okView").hidden = false;
});

/* ---------- Boucle ---------- */
const tmp = new THREE.Vector3(), vue = new THREE.Vector3();
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function boucle(now) {
  if (tween) {
    const x = Math.min(1, (now - tween.t0) / tween.d), e = ease(x);
    camera.position.lerpVectors(tween.a, tween.b, e); controls.target.lerpVectors(tween.ta, tween.tb, e);
    if (x >= 1) tween = null;
  }
  controls.update();
  paint.color.lerp(couleurCible, 0.12);
  renderer.render(scene, camera);
  if (dims) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    for (const id in pins) {
      const P = pins[id];
      tmp.copy(P.v).project(camera);
      vue.copy(camera.position).sub(P.v).normalize();
      const visible = vue.dot(P.nrm) > 0.12 && tmp.z < 1;
      P.el.style.left = ((tmp.x + 1) / 2 * w).toFixed(1) + "px";
      P.el.style.top = ((1 - tmp.y) / 2 * h).toFixed(1) + "px";
      P.el.classList.toggle("off", !visible && actif !== id);
      P.scr = [(tmp.x + 1) / 2 * w, (1 - tmp.y) / 2 * h, visible];
    }
  }
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);
window.__ecran = () => Object.fromEntries(Object.entries(pins).map(([k, v]) => [k, v.scr]));
window.__three = { camera, controls, renderer, scene };
