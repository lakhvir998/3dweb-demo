import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const range = (v, a, b) => clamp((v - a) / (b - a || 1));
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));

/** Linear HDR colour: values > 1 bloom. */
export const glow = (r, g, b, k = 1) => new THREE.Color(r * k, g * k, b * k);
export const BLUE = [0.22, 0.5, 1.0];
export const WARM = [1.0, 0.76, 0.48];

export function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** Rounded plane with UVs normalised to 0..1 across the full rect. */
export function roundedPlane(w, h, r, seg = 8) {
  const g = new THREE.ShapeGeometry(roundedRectShape(w, h, r), seg);
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  return g;
}

/** Annular sector (ring segment) centred on angle 0. */
export function sectorShape(r0, r1, a0, a1) {
  const s = new THREE.Shape();
  s.moveTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
  s.absarc(0, 0, r1, a0, a1, false);
  s.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0);
  s.absarc(0, 0, r0, a1, a0, true);
  s.closePath();
  return s;
}

function canvasTex(size, draw, w = size, h = size) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  return t;
}

export const radialTexture = (inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.25)', stops = null) =>
  canvasTex(256, (ctx, w) => {
    const g = ctx.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [o, c] of stops || [[0, inner], [0.25, mid], [1, 'rgba(255,255,255,0)']]) g.addColorStop(o, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, w);
  });

/** Horizontal fade: transparent → white → transparent (used as alphaMap). */
export const lineFadeTexture = () =>
  canvasTex(0, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(0.5, '#fff');
    g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 512, 4);

/** Vertical fade for reflections: white at the bottom (v=0) → black by the middle. */
export const reflectionFadeTexture = () =>
  canvasTex(0, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.55, '#000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }, 4, 256);

export function labelTexture(text) {
  const t = canvasTex(0, (ctx, w, h) => {
    const r = 64;
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, r);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(26,40,78,0.88)');
    g.addColorStop(1, 'rgba(8,14,30,0.88)');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(130,175,255,0.65)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(72, h / 2, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#5b97ff';
    ctx.shadowColor = '#5b97ff';
    ctx.shadowBlur = 24;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 70px "Inter Tight", Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 110, h / 2 + 3);
  }, 640, 200);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
