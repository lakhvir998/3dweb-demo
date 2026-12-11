import * as THREE from 'three';
import { roundedPlane, reflectionFadeTexture, glow, clamp, damp } from './utils.js';

/**
 * Curved video wall. The camera sits at the centre of a cylinder; video screens
 * line its inner surface. Rotation is driven by scroll + drag.
 */
export function createGallery(items, sources) {
  const R = 9, GAP = 0.6, BOTTOM = -1.5;
  const group = new THREE.Group();
  const spin = new THREE.Group();
  group.add(spin);

  const fade = reflectionFadeTexture();
  const dims = items.map((it) => (it.vertical ? { w: 3.45 * (9 / 16), h: 3.45 } : { w: 2.5 * (16 / 9), h: 2.5 }));
  const total = dims.reduce((s, d) => s + d.w, 0) + GAP * (items.length - 1);
  let cum = -total / 2;

  const cards = items.map((it, i) => {
    const { w, h } = dims[i];
    const theta = (cum + w / 2) / R;
    cum += w + GAP;

    const pivot = new THREE.Group();
    pivot.rotation.y = -theta;
    spin.add(pivot);
    const holder = new THREE.Group();
    holder.position.set(0, BOTTOM + h / 2, -R);
    pivot.add(holder);

    const src = sources[it.id];
    const mat = new THREE.MeshBasicMaterial({ map: src.texture, color: new THREE.Color(0.84, 0.84, 0.84), transparent: true, toneMapped: false });
    const refMat = new THREE.MeshBasicMaterial({ map: src.texture, color: new THREE.Color(0.84, 0.84, 0.84), alphaMap: fade, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
    src.onTexture((t) => {
      mat.map = t; mat.needsUpdate = true;
      refMat.map = t; refMat.needsUpdate = true;
    });

    const geo = roundedPlane(w, h, 0.14);
    const mesh = new THREE.Mesh(geo, mat);
    holder.add(mesh);

    const frameMat = new THREE.MeshBasicMaterial({ color: glow(0.3, 0.58, 1, 3.2), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const frame = new THREE.Mesh(roundedPlane(w + 0.08, h + 0.08, 0.18), frameMat);
    frame.position.z = -0.015;
    holder.add(frame);

    const ref = new THREE.Mesh(geo, refMat);
    ref.scale.y = -1;
    ref.position.y = -h - 0.05;
    holder.add(ref);

    const card = { it, mesh, holder, mat, refMat, frameMat, theta, hover: 0, focus: 0, src };
    mesh.userData.card = card;
    return card;
  });

  // Floor arc light
  const arc = new THREE.Mesh(
    new THREE.TorusGeometry(R + 0.4, 0.012, 6, 320),
    new THREE.MeshBasicMaterial({ color: glow(0.25, 0.55, 1, 3), transparent: true }),
  );
  arc.rotation.x = Math.PI / 2;
  arc.position.y = BOTTOM - 0.03;
  group.add(arc);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R + 6, 64),
    new THREE.MeshBasicMaterial({ color: 0x020307, transparent: true, opacity: 0.7, depthWrite: false }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = BOTTOM - 0.04;
  group.add(floor);

  const thetaMin = cards[0].theta;
  const thetaMax = cards[cards.length - 1].theta;
  const meshes = cards.map((c) => c.mesh);

  let opacity = 1;
  function setOpacity(o) {
    opacity = o;
    arc.material.opacity = o;
    floor.material.opacity = 0.7 * o;
  }

  function update(phi, dt, hovered) {
    spin.rotation.y = phi;
    let best = 0, bestD = Infinity;
    cards.forEach((c, i) => {
      const d = Math.abs(c.theta - phi);
      if (d < bestD) { bestD = d; best = i; }
      c.focus = damp(c.focus, clamp(1 - d / 0.42), 6, dt);
      c.hover = damp(c.hover, hovered === c ? 1 : 0, 10, dt);
      const s = 1 + 0.045 * c.hover;
      c.holder.scale.setScalar(s);
      c.frameMat.opacity = (0.08 + 0.4 * c.focus + 0.35 * c.hover) * opacity;
      const shade = 0.42 + 0.42 * Math.max(c.focus, c.hover);
      c.mat.color.setScalar(shade);
      c.mat.opacity = opacity;
      c.refMat.opacity = 0.16 * opacity;
    });
    return best;
  }

  return { group, spin, cards, meshes, thetaMin, thetaMax, update, setOpacity };
}
