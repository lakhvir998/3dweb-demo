import * as THREE from 'three';
import { radialTexture, glow } from './utils.js';

/** Custom dark studio environment: blue softbox left, warm right, white strip above. */
export function createEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x020306);
  const panel = (color, k, w, h, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(0x2f6bff, 6, 9, 4, [-9, 2, 1]);
  panel(0xffc07a, 4.5, 6, 3, [9, 1.5, -2]);
  panel(0xffffff, 3, 14, 0.8, [0, 9, 0]);
  panel(0x3b7bff, 1.4, 12, 5, [0, -1, 9]);
  panel(0x7aa8ff, 1.2, 10, 4, [0, 1, -9]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.035).texture;
  pmrem.dispose();
  return tex;
}

/** Floating dust that gives depth while flying between scenes. */
export function createParticles(count, zFar, zNear) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const blue = new THREE.Color(0.45, 0.65, 1), warm = new THREE.Color(1, 0.8, 0.55);
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(Math.random(), 0.6) * 22;
    const a = Math.random() * Math.PI * 2;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = Math.sin(a) * r * 0.6;
    pos[i * 3 + 2] = zNear + Math.random() * (zFar - zNear);
    const c = Math.random() < 0.8 ? blue : warm;
    const k = 0.5 + Math.random() * 1.1;
    col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.075, map: radialTexture(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return points;
}

/** Thin light rings along the flight path, skipping the scene "stages". */
export function createTunnel(from, to, step, avoid) {
  const group = new THREE.Group();
  const geo = new THREE.TorusGeometry(8.5, 0.01, 6, 200);
  for (let z = from; z > to; z -= step) {
    if (avoid.some(([a, b]) => z <= a && z >= b)) continue;
    const ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: glow(0.25, 0.5, 1, 1.6), transparent: true, opacity: 0.55 }));
    ring.position.z = z;
    group.add(ring);
  }
  return group;
}
