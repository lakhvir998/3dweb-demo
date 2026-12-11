import * as THREE from 'three';
import { roundedPlane, labelTexture, radialTexture, glow } from './utils.js';

const fresnelVert = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const fresnelFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uPower; uniform float uOpacity;
  varying vec3 vN; varying vec3 vV;
  void main() {
    float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), uPower);
    gl_FragColor = vec4(uColor * f, f * uOpacity);
  }`;

/** Glass orb with a glowing core, orbited by the platforms we integrate with. */
export function createOrb(labels) {
  const group = new THREE.Group();
  const inner = new THREE.Group();
  group.add(inner);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 48, 32), new THREE.MeshBasicMaterial({ color: glow(0.45, 0.95, 1, 2.4) }));
  inner.add(core);
  const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTexture(), color: glow(0.3, 0.8, 1, 1.2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  coreGlow.scale.set(4.2, 4.2, 1);
  inner.add(coreGlow);

  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(1.1, 64, 48),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, metalness: 0, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.16, envMapIntensity: 3, depthWrite: false }),
  );
  inner.add(glass);

  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(1.12, 64, 48),
    new THREE.ShaderMaterial({
      vertexShader: fresnelVert, fragmentShader: fresnelFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uColor: { value: glow(0.35, 0.75, 1, 2.2) }, uPower: { value: 2.6 }, uOpacity: { value: 1 } },
    }),
  );
  inner.add(rim);

  const gold = new THREE.MeshStandardMaterial({ color: 0xdcbc8e, metalness: 1, roughness: 0.22, envMapIntensity: 1.6 });
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.03, 16, 200), gold);
  ringA.rotation.set(1.2, 0.3, 0);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.008, 8, 220), new THREE.MeshBasicMaterial({ color: glow(0.3, 0.6, 1, 3.5) }));
  ringB.rotation.set(1.35, -0.25, 0);
  inner.add(ringA, ringB);

  const light = new THREE.PointLight(0x66d9ff, 18, 10, 2);
  inner.add(light);

  const tiles = labels.map((text, i) => {
    const mat = new THREE.MeshBasicMaterial({ map: labelTexture(text), color: new THREE.Color(0.8, 0.8, 0.8), transparent: true, depthWrite: false });
    const mesh = new THREE.Mesh(roundedPlane(1.7, 0.53, 0.17), mat);
    group.add(mesh);
    return { mesh, mat, phase: (i / labels.length) * Math.PI * 2 };
  });

  function update(t, camera) {
    inner.rotation.y = t * 0.25;
    ringA.rotation.z = t * 0.4;
    ringB.rotation.z = -t * 0.3;
    core.scale.setScalar(1 + Math.sin(t * 2) * 0.04);
    for (const tile of tiles) {
      const a = tile.phase + t * 0.22;
      const x = Math.cos(a) * 2.75, z = Math.sin(a) * 2.3, y = Math.sin(a + 0.8) * 0.95;
      tile.mesh.position.set(x, y, z);
      tile.mesh.quaternion.copy(camera.quaternion);
      const front = (z + 2.3) / 4.6; // 0 back → 1 front
      tile.mat.opacity = 0.35 + 0.65 * front;
      tile.mesh.renderOrder = Math.round(front * 10);
      tile.mesh.scale.setScalar(0.82 + 0.25 * front);
    }
  }

  return { group, update };
}
