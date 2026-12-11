import * as THREE from 'three';
import { sectorShape, radialTexture, lineFadeTexture, glow, BLUE, WARM, damp } from './utils.js';

/**
 * The Daap "light portal": concentric neon rings + rotating segmented rings of
 * champagne metal and blue glass, inspired by the campaign's motion graphics.
 */
export function createPortal({ dim = 1 } = {}) {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  group.add(tilt);

  // Neon rings
  const rings = [];
  const ringSpec = [
    [1.05, 0.02, 5], [1.55, 0.01, 2.6], [2.62, 0.014, 4], [3.75, 0.01, 2.4],
    [4.85, 0.02, 4.4], [6.35, 0.012, 2.6], [7.7, 0.008, 1.8],
  ];
  for (const [r, tube, k] of ringSpec) {
    const mat = new THREE.MeshBasicMaterial({ color: glow(...BLUE, k * dim), transparent: true });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 240), mat);
    tilt.add(ring);
    rings.push(ring);
  }

  // Segmented rings
  const gold = new THREE.MeshStandardMaterial({
    color: 0xe2c296, metalness: 1, roughness: 0.3, envMapIntensity: 2.4,
    emissive: 0x3a2410, emissiveIntensity: 0.5,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x9fbfff, metalness: 0.15, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08,
    transparent: true, opacity: 0.26, envMapIntensity: 1.8, emissive: 0x08205a, emissiveIntensity: 0.35, depthWrite: false,
  });
  const edgeGold = new THREE.LineBasicMaterial({ color: glow(...WARM, 2.4 * dim), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const edgeBlue = new THREE.LineBasicMaterial({ color: glow(0.4, 0.65, 1, 2.6 * dim), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });

  const layerSpec = [
    { r0: 1.95, r1: 2.35, n: 10, gap: 0.3, depth: 0.32, mat: gold, edge: edgeGold, speed: 0.12 },
    { r0: 2.95, r1: 3.5, n: 14, gap: 0.22, depth: 0.26, mat: glass, edge: edgeBlue, speed: -0.08 },
    { r0: 4.05, r1: 4.62, n: 18, gap: 0.3, depth: 0.36, mat: gold, edge: edgeGold, speed: 0.05 },
    { r0: 5.2, r1: 6.0, n: 22, gap: 0.24, depth: 0.3, mat: glass, edge: edgeBlue, speed: -0.035 },
  ];
  const layers = layerSpec.map((L, li) => {
    const layer = new THREE.Group();
    const span = (Math.PI * 2) / L.n;
    const arc = span * (1 - L.gap);
    const geo = new THREE.ExtrudeGeometry(sectorShape(L.r0, L.r1, -arc / 2, arc / 2), {
      depth: L.depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 10,
    });
    geo.translate(0, 0, -L.depth / 2);
    const edges = new THREE.EdgesGeometry(geo, 30);
    const segs = [];
    for (let i = 0; i < L.n; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.z = i * span;
      const mesh = new THREE.Mesh(geo, L.mat);
      mesh.add(new THREE.LineSegments(edges, L.edge));
      pivot.add(mesh);
      layer.add(pivot);
      segs.push({ mesh, phase: i * 0.75 + li * 1.3 });
    }
    layer.rotation.z = li * 0.4;
    tilt.add(layer);
    return { group: layer, speed: L.speed, segs, base: layer.rotation.z };
  });

  // Crosshair light lines
  const fade = lineFadeTexture();
  const lineMat = new THREE.MeshBasicMaterial({
    color: glow(0.3, 0.6, 1, 2.6 * dim), alphaMap: fade, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const hLine = new THREE.Mesh(new THREE.PlaneGeometry(30, 0.022), lineMat);
  const vLine = hLine.clone();
  vLine.rotation.z = Math.PI / 2;
  vLine.scale.x = 0.7;
  tilt.add(hLine, vLine);

  // Core glow
  const glowTex = radialTexture();
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: glow(0.25, 0.5, 1, 0.8 * dim), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  core.scale.set(3.6, 3.6, 1);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: glow(0.15, 0.3, 0.8, 0.22 * dim), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  halo.scale.set(18, 18, 1);
  halo.position.z = -1;
  tilt.add(core, halo);

  // Lights so the metal reads blue on the inside, warm on the front
  const blueLight = new THREE.PointLight(0x3d7bff, 14 * dim, 12, 2);
  blueLight.position.set(0, 0, 1.2);
  const warmLight = new THREE.PointLight(0xffc98a, 22 * dim, 18, 2);
  warmLight.position.set(0, 3.5, 5.5);
  group.add(blueLight, warmLight);

  const intro = { v: 1 };

  function update(t, dt, pointer, energy = 1) {
    for (const L of layers) {
      L.group.rotation.z = L.base + t * L.speed * energy;
      for (const s of L.segs) s.mesh.position.z = Math.sin(t * 1.3 + s.phase) * 0.14;
    }
    rings.forEach((r, i) => (r.material.opacity = (0.72 + 0.28 * Math.sin(t * 1.8 + i * 1.7)) * intro.v));
    core.material.opacity = 0.85 + 0.15 * Math.sin(t * 2.4);
    tilt.rotation.x = damp(tilt.rotation.x, -pointer.y * 0.16, 3, dt);
    tilt.rotation.y = damp(tilt.rotation.y, pointer.x * 0.22, 3, dt);
    const s = 0.35 + 0.65 * intro.v;
    tilt.scale.setScalar(s);
  }

  return { group, update, intro };
}
