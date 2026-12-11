import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { roundedPlane, radialTexture, lineFadeTexture, glow, lerp } from './utils.js';

/** A procedural laptop whose screen plays a live video texture. */
export function createLaptop(source) {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const alu = new THREE.MeshStandardMaterial({ color: 0x3b3f48, metalness: 0.9, roughness: 0.3, envMapIntensity: 1.3 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x0b0c10, metalness: 0.2, roughness: 0.7 });
  const W = 3.6, D = 2.4, T = 0.1;

  const base = new THREE.Mesh(new RoundedBoxGeometry(W, T, D, 4, 0.045), alu);
  base.position.y = T / 2;
  body.add(base);

  const deck = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 1.12), dark);
  deck.rotation.x = -Math.PI / 2;
  deck.position.set(0, T + 0.002, -0.38);
  body.add(deck);

  // Keys
  const keyGeo = new THREE.BoxGeometry(0.17, 0.018, 0.15);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x16181e, metalness: 0.3, roughness: 0.55 });
  const cols = 15, rows = 5;
  const keys = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
  const m = new THREE.Matrix4();
  let k = 0;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    m.makeTranslation(-1.47 + c * 0.21, T + 0.01, -0.82 + r * 0.205);
    keys.setMatrixAt(k++, m);
  }
  body.add(keys);

  const pad = new THREE.Mesh(roundedPlane(1.25, 0.72, 0.06), new THREE.MeshStandardMaterial({ color: 0x2a2e36, metalness: 0.7, roughness: 0.35 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, T + 0.002, 0.68);
  body.add(pad);

  // Lid (hinged at the back edge)
  const hinge = new THREE.Group();
  hinge.position.set(0, T, -D / 2 + 0.03);
  body.add(hinge);
  const LH = 2.3, LT = 0.065;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(W, LH, LT, 4, 0.03), alu);
  lid.position.set(0, LH / 2, -LT / 2);
  hinge.add(lid);
  const bezel = new THREE.Mesh(roundedPlane(W - 0.06, LH - 0.06, 0.05), new THREE.MeshStandardMaterial({ color: 0x040507, metalness: 0.3, roughness: 0.2 }));
  bezel.position.set(0, LH / 2, 0.002);
  hinge.add(bezel);

  const sw = W - 0.26, sh = sw * (1080 / 1930);
  const screenMat = new THREE.MeshBasicMaterial({ map: source.texture, color: new THREE.Color(0.86, 0.86, 0.86), toneMapped: false });
  source.onTexture((t) => { screenMat.map = t; screenMat.needsUpdate = true; });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), screenMat);
  screen.position.set(0, LH / 2 + 0.05, 0.004);
  screen.userData.play = 'showreel';
  hinge.add(screen);

  const spill = new THREE.PointLight(0x7aa4ff, 5, 6, 2);
  spill.position.set(0, 1.2, 1.0);
  hinge.add(spill);

  // Contact shadow
  const shadowTex = radialTexture(null, null, [[0, '#fff'], [0.45, '#bbb'], [0.8, '#222'], [1, '#000']]);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.7, D * 1.9),
    new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: shadowTex, transparent: true, opacity: 0.85, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.003;
  group.add(shadow);

  // Reflective floor that fades into the background
  const floorFade = radialTexture(null, null, [[0, '#fff'], [0.3, '#777'], [0.6, '#151515'], [0.85, '#000']]);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({ color: 0x080a10, metalness: 0.6, roughness: 0.4, alphaMap: floorFade, transparent: true, opacity: 0.9, depthWrite: false, envMapIntensity: 0.3 }),
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // Blue horizon light line behind the laptop (signature of the campaign videos)
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 0.03),
    new THREE.MeshBasicMaterial({ color: glow(0.25, 0.55, 1, 4), alphaMap: lineFadeTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
  );
  line.position.set(0, 0.02, -2.2);
  group.add(line);

  const glowSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: glow(0.2, 0.42, 1, 0.5), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glowSprite.scale.set(9, 4.5, 1);
  glowSprite.position.set(0, 1.4, -1.6);
  group.add(glowSprite);

  const CLOSED = Math.PI / 2 - 0.02, OPEN = -0.27;
  function setOpen(p) { hinge.rotation.x = lerp(CLOSED, OPEN, p); spill.intensity = 5 * p; }
  setOpen(0);

  return { group, body, screen, setOpen };
}
