import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import Lenis from 'lenis';
import gsap from 'gsap';

import { VIDEOS, GALLERY, VideoSource } from './media.js';
import { createPortal } from './three/portal.js';
import { createLaptop } from './three/laptop.js';
import { createGallery } from './three/gallery.js';
import { createOrb } from './three/orb.js';
import { createEnvironment, createParticles, createTunnel } from './three/world.js';
import { clamp, lerp, range, easeInOut, damp } from './three/utils.js';
import { createLightbox, initCompare, initReveals } from './ui.js';

const isTouch = matchMedia('(pointer: coarse)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.classList.add('loading');

/* ------------------------------------------------------------------ Renderer */
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NeutralToneMapping;

const BG = 0x04060b;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 14, 52);
scene.environment = createEnvironment(renderer);

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 160);
camera.position.set(0, 0, 13);

const rt = new THREE.WebGLRenderTarget(innerWidth * DPR, innerHeight * DPR, { type: THREE.HalfFloatType, samples: isTouch ? 0 : 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.5, 0.86);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ------------------------------------------------------------------ Loading */
const loaderEl = document.getElementById('loader');
const loaderBar = loaderEl.querySelector('.loader-bar i');
const loaderPct = loaderEl.querySelector('.loader-pct');
const manager = new THREE.LoadingManager();
const texturesLoaded = new Promise((res) => (manager.onLoad = res));
manager.onProgress = (_url, loaded, total) => {
  const f = loaded / total;
  loaderBar.style.transform = `scaleX(${f})`;
  loaderPct.textContent = `${Math.round(f * 100)}%`;
};
const texLoader = new THREE.TextureLoader(manager);
const sources = {};
for (const v of Object.values(VIDEOS)) sources[v.id] = new VideoSource(v, texLoader);

/* ------------------------------------------------------------------ World */
// Each section of the page has a "stage" along -Z; the camera flies between them as you scroll.
const Z = { hero: 0, showreel: -45, work: -86, compare: -150, platforms: -178, packages: -212, contact: -250 };

const portal = createPortal();
scene.add(portal.group);

const laptop = createLaptop(sources.showreel);
scene.add(laptop.group);

const gallery = createGallery(GALLERY.map((id) => VIDEOS[id]), sources);
gallery.group.position.set(0, 0, Z.work);
scene.add(gallery.group);

const backdrop = createPortal({ dim: 0.4 });
backdrop.group.position.z = Z.compare;
backdrop.group.scale.setScalar(1.5);
scene.add(backdrop.group);

const finalPortal = createPortal();
finalPortal.group.position.z = Z.contact;
scene.add(finalPortal.group);

const particles = createParticles(isTouch ? 1600 : 3600, -275, 22);
scene.add(particles);
scene.add(createTunnel(6, -246, 6.5, [[3, -5], [-38, -53], [-73, -101], [-144, -156], [-168, -188], [-243, -260]]));

await Promise.all([texturesLoaded, Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))])]);

const orb = createOrb(['WordPress', 'Webflow', 'Wix', 'Shopify', 'Squarespace', 'Framer', 'React / Next']);
scene.add(orb.group);

/* ------------------------------------------------------------------ Layout & scroll mapping */
let portrait = false;
const laptopX = { v: 1.9 };
const orbX = { v: 2.7 };

function layout() {
  portrait = innerWidth / innerHeight < 0.85;
  camera.fov = portrait ? 60 : 42;
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  laptopX.v = portrait ? 0 : 1.9;
  orbX.v = portrait ? 0 : 3.5;
  laptop.group.position.set(laptopX.v, -0.95, Z.showreel);
  orb.group.position.set(orbX.v, 0, Z.platforms);
}

function keyframes() {
  const P = portrait;
  return {
    hero: [{ p: [0, 0, P ? 19 : 13], l: [0, 0, 0] }],
    showreel: [
      { p: P ? [0, 1.5, -35] : [-0.7, 1.05, -38.4], l: P ? [0, 1.9, -45] : [0.95, -0.05, -45] },
      { p: P ? [0, 1.3, -35.8] : [-0.2, 0.75, -39.3], l: P ? [0, 1.8, -45] : [1.15, 0.05, -45] },
    ],
    work: [{ p: [0, 0.15, Z.work], l: [0, 0.15, Z.work - 10] }],
    compare: [
      { p: [0, 0, Z.compare + 25], l: [0, 0, Z.compare] },
      { p: [0, 0, Z.compare + 22], l: [0, 0, Z.compare] },
    ],
    platforms: [
      { p: P ? [0, 1.2, -165.5] : [0, 0.4, -167], l: P ? [0, 1.7, -178] : [2.0, 0, -178] },
      { p: P ? [0.4, 1.0, -166.5] : [0.5, 0.2, -168.4], l: P ? [0, 1.6, -178] : [2.25, 0, -178] },
    ],
    packages: [
      { p: [0, 0, -202], l: [0, 0, -232] },
      { p: [0, 0, -206], l: [0, 0, -234] },
    ],
    contact: [{ p: [0, 0, P ? -231 : -237], l: [0, 0, Z.contact] }],
  };
}

let points = [];
const secs = {};
let vh = innerHeight, maxScroll = 1;

function measure() {
  vh = innerHeight;
  const K = keyframes();
  points = [];
  document.querySelectorAll('[data-stage]').forEach((el) => {
    const name = el.dataset.stage;
    const top = el.getBoundingClientRect().top + scrollY;
    const h = el.offsetHeight;
    const end = top + Math.max(0, h - vh);
    const [a, b = a] = K[name];
    secs[name] = { top, h, end };
    points.push({ y: top, p: a.p, l: a.l }, { y: end, p: b.p, l: b.l });
  });
  maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
}

const camP = new THREE.Vector3(), camL = new THREE.Vector3();
function cameraAt(y) {
  let i = 0;
  while (i < points.length - 2 && y > points[i + 1].y) i++;
  const a = points[i], b = points[i + 1];
  let t = clamp((y - a.y) / (b.y - a.y || 1));
  if (i % 2 === 1) t = easeInOut(t); // odd segments are flights between stages
  camP.set(lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t));
  camL.set(lerp(a.l[0], b.l[0], t), lerp(a.l[1], b.l[1], t), lerp(a.l[2], b.l[2], t));
}
const prog = (name, y) => { const s = secs[name]; return clamp((y - s.top) / Math.max(1, s.end - s.top)); };

/* ------------------------------------------------------------------ Smooth scroll & UI */
const lenis = new Lenis({ lerp: reduced ? 1 : 0.085, smoothWheel: !reduced, wheelMultiplier: 0.9 });
lenis.stop();

const lightbox = createLightbox({
  onOpen: () => { lenis.stop(); Object.values(sources).forEach((s) => s.pause()); },
  onClose: () => lenis.start(),
});
document.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => lightbox.open(VIDEOS[b.dataset.play])));
document.querySelectorAll('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
  const target = a.getAttribute('href');
  if (!target?.startsWith('#')) return;
  e.preventDefault();
  lenis.scrollTo(target === '#hero' ? 0 : target, { duration: reduced ? 0 : 2.4, easing: easeInOut });
}));
initCompare(document.querySelector('.compare'));
initReveals();

const heroInner = document.querySelector('.hero-inner');
const heroBits = document.querySelectorAll('.hero-meta, .scroll-hint');
const progressBar = document.querySelector('.progress i');
const navLinks = [...document.querySelectorAll('.nav-links a')];
const cap = document.querySelector('.work-caption');
const capCount = cap.querySelector('.cap-count b');
const capTotal = cap.querySelector('.cap-count span');
const capTitle = cap.querySelector('.cap-title');
const capTag = cap.querySelector('.cap-tag');
capTotal.textContent = String(gallery.cards.length).padStart(2, '0');
let focusIndex = -1, capTimer = 0;
function updateCaption(i) {
  if (i === focusIndex) return;
  focusIndex = i;
  const it = gallery.cards[i].it;
  cap.classList.add('swap');
  clearTimeout(capTimer);
  capTimer = setTimeout(() => {
    capCount.textContent = String(i + 1).padStart(2, '0');
    capTitle.textContent = it.title;
    capTag.textContent = it.tag;
    cap.classList.remove('swap');
  }, 220);
}
updateCaption(0);

/* ------------------------------------------------------------------ Pointer, drag, click */
const pointer = new THREE.Vector2(), sp = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const drag = { active: false, x: 0, moved: 0, start: 0 };
let dragOffset = 0, dragVel = 0, phi = gallery.thetaMin;
let galleryActive = false, laptopActive = false, overCanvas = false, hovered = null, hoverScreen = false;

const setPointer = (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
addEventListener('pointermove', (e) => {
  setPointer(e);
  overCanvas = e.target === canvas;
  if (drag.active) {
    const dx = e.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    const next = drag.start - dx * (isTouch ? 0.003 : 0.0016);
    dragVel = next - dragOffset;
    dragOffset = next;
  }
});
canvas.addEventListener('pointerdown', (e) => {
  setPointer(e);
  drag.active = galleryActive;
  drag.x = e.clientX;
  drag.moved = 0;
  drag.start = dragOffset;
  dragVel = 0;
  if (galleryActive) canvas.setPointerCapture(e.pointerId);
});
addEventListener('pointerup', (e) => {
  const wasDrag = drag.active && drag.moved > 6;
  drag.active = false;
  if (wasDrag || e.target !== canvas || lightbox.isOpen) return;
  setPointer(e);
  raycaster.setFromCamera(pointer, camera);
  if (galleryActive) {
    const hit = raycaster.intersectObjects(gallery.meshes)[0];
    if (hit) lightbox.open(hit.object.userData.card.it);
  } else if (laptopActive && raycaster.intersectObject(laptop.screen)[0]) {
    lightbox.open(VIDEOS.showreel);
  }
});
addEventListener('pointercancel', () => (drag.active = false));

/* ------------------------------------------------------------------ Video budget */
function manageVideos(camZ) {
  const want = new Set();
  if (!lightbox.isOpen && !document.hidden) {
    if (laptop.group.visible && camZ < Z.showreel + 32) want.add('showreel');
    if (gallery.group.visible && camZ < Z.work + 38) {
      for (const c of gallery.cards) if (Math.abs(c.theta - phi) < 0.8) want.add(c.it.id);
    }
  }
  for (const id in sources) (want.has(id) ? sources[id].play() : sources[id].pause());
}

/* ------------------------------------------------------------------ Loop */
const clock = new THREE.Clock();
let tick = 0;

function frame(time) {
  lenis.raf(time);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  const y = lenis.scroll;

  // Camera
  cameraAt(y);
  sp.x = damp(sp.x, isTouch ? 0 : pointer.x, 2.5, dt);
  sp.y = damp(sp.y, isTouch ? 0 : pointer.y, 2.5, dt);
  camera.position.copy(camP);
  camera.position.x += sp.x * 0.3;
  camera.position.y += sp.y * 0.18;
  camera.lookAt(camL);
  const camZ = camera.position.z;

  // Hero
  const heroOut = range(y, 0, vh * 0.55);
  heroInner.style.opacity = String(1 - heroOut);
  heroInner.style.transform = `translateY(${-heroOut * 80}px) scale(${1 - heroOut * 0.06})`;
  heroBits.forEach((el) => (el.style.opacity = String(1 - range(y, 0, vh * 0.2))));
  portal.group.visible = camZ > 0.3;
  if (portal.group.visible) portal.update(t, dt, sp, 1 + range(y, 0, vh) * 3);

  // Laptop
  const s = secs.showreel;
  const open = easeInOut(range(y, s.top - vh * 0.8, s.top - vh * 0.06));
  laptop.setOpen(open);
  const hold = prog('showreel', y);
  laptop.body.rotation.y = portrait ? lerp(0.5, 0, open) + hold * 0.15 : lerp(-1.1, -0.5, open) + hold * 0.28;
  const exitL = range(camZ, Z.showreel + 7.5, Z.showreel + 1.8);
  laptop.group.position.x = laptopX.v + exitL * exitL * 6;
  laptop.group.visible = camZ < Z.showreel + 52 && camZ > Z.showreel + 1.8;
  laptopActive = laptop.group.visible && Math.abs(camZ - (Z.showreel + 6.5)) < 3;

  // Gallery
  const w = secs.work;
  const basePhi = lerp(gallery.thetaMin, gallery.thetaMax, prog('work', y));
  if (!drag.active) { dragOffset += dragVel; dragVel *= 0.88; }
  dragOffset = clamp(dragOffset, gallery.thetaMin - 0.12 - basePhi, gallery.thetaMax + 0.12 - basePhi);
  phi = damp(phi, basePhi + dragOffset, 7, dt);
  const exitG = range(y, w.end + vh * 0.04, w.end + vh * 0.5);
  gallery.spin.position.y = -exitG * exitG * 6;
  gallery.setOpacity(1 - exitG);
  gallery.group.visible = camZ < Z.work + 55 && exitG < 1;
  galleryActive = gallery.group.visible && exitG < 0.2 && Math.abs(camZ - Z.work) < 4;

  // Hover
  hovered = null;
  hoverScreen = false;
  if (!isTouch && overCanvas && !drag.active) {
    raycaster.setFromCamera(pointer, camera);
    if (galleryActive) hovered = raycaster.intersectObjects(gallery.meshes)[0]?.object.userData.card ?? null;
    else if (laptopActive) hoverScreen = !!raycaster.intersectObject(laptop.screen)[0];
  }
  if (gallery.group.visible) {
    const best = gallery.update(phi, dt, hovered);
    if (galleryActive) updateCaption(best);
  }
  canvas.style.cursor = hovered || hoverScreen ? 'pointer' : galleryActive ? (drag.active ? 'grabbing' : 'grab') : '';

  // Compare backdrop
  backdrop.group.visible = camZ > Z.compare + 0.3 && camZ < Z.compare + 60;
  if (backdrop.group.visible) backdrop.update(t * 0.7, dt, sp, 1);

  // Platforms orb (collapses as the camera flies past)
  const orbShrink = easeInOut(range(camZ, -168.6, -175));
  orb.group.scale.setScalar(Math.max(0.001, 1 - orbShrink));
  orb.group.visible = camZ < Z.platforms + 60 && orbShrink < 1;
  if (orb.group.visible) orb.update(t, camera);

  // Final portal
  finalPortal.group.visible = camZ < Z.contact + 58;
  if (finalPortal.group.visible) finalPortal.update(t, dt, sp, 1);

  particles.rotation.z = t * 0.012;

  // DOM bits
  progressBar.style.transform = `scaleX(${clamp(y / maxScroll)})`;
  if (++tick % 12 === 0) {
    manageVideos(camZ);
    const mid = y + vh * 0.5;
    navLinks.forEach((a) => {
      const sec = secs[a.getAttribute('href').slice(1)];
      a.classList.toggle('active', !!sec && mid >= sec.top && mid < sec.top + sec.h);
    });
  }

  composer.render(dt);
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------------ Resize */
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  composer.setSize(innerWidth, innerHeight);
  layout();
  measure();
}
addEventListener('resize', onResize);
new ResizeObserver(() => measure()).observe(document.body);

/* ------------------------------------------------------------------ Start */
layout();
measure();
portal.intro.v = 0;
renderer.compile(scene, camera);
requestAnimationFrame(frame);
sources.showreel.ensure();

setTimeout(() => {
  loaderEl.classList.add('done');
  document.body.classList.remove('loading');
  document.body.classList.add('ready');
  gsap.to(portal.intro, { v: 1, duration: reduced ? 0.01 : 2.6, ease: 'expo.out' });
  lenis.start();
}, 350);

if (import.meta.env.DEV) window.__app = { scene, camera, laptop, gallery, orb, portal, backdrop, finalPortal, particles };
