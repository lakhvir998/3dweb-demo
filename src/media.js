import * as THREE from 'three';

const m = (file) => ({ src: `/media/${file}.mp4`, poster: `/media/${file}.jpg` });

/** Daap's campaign videos (transcoded to H.264 720p from the supplied HEVC masters). */
export const VIDEOS = {
  showreel: { id: 'showreel', ...m('video-1-long-3d'), vertical: false, title: '3D Websites: the showreel', tag: 'Showreel · 1:33' },
  noirline: { id: 'noirline', ...m('video-3-short-3-1'), vertical: false, title: 'Noirline: automotive detailing', tag: 'Interactive 3D · 0:36' },
  aurelle: { id: 'aurelle', ...m('video-4-short-4-1'), vertical: true, title: 'Aurelle: boutique hotel on Shopify', tag: 'Interactive experience · 0:38' },
  products: { id: 'products', ...m('video-2-short-3d'), vertical: true, title: 'Product worlds: Nocturne GT, Polar & more', tag: '3D products · 0:29' },
  brand: { id: 'brand', ...m('video-long-marketing'), vertical: false, title: 'Daap: premium solutions, real growth', tag: 'Brand film · 1:27' },
  add3d: { id: 'add3d', ...m('video-5-short-5-1'), vertical: true, title: 'Add 3D effects to your website', tag: 'Campaign spot · 0:19' },
  grow: { id: 'grow', ...m('video-short-marketing'), vertical: true, title: 'Grow your business with Daap', tag: 'Social cut · 0:31' },
};

export const GALLERY = ['noirline', 'aurelle', 'products', 'brand', 'add3d', 'grow'];

/**
 * A video that shows its poster until it is actually playing, then swaps to a live VideoTexture.
 * Videos are only created/decoded when first needed.
 */
export class VideoSource {
  constructor(item, loader) {
    this.item = item;
    this.poster = loader.load(item.poster);
    this.poster.colorSpace = THREE.SRGBColorSpace;
    this.video = null;
    this.vtex = null;
    this.live = false;
    this.listeners = [];
  }
  get texture() { return this.live ? this.vtex : this.poster; }
  onTexture(fn) { this.listeners.push(fn); }
  ensure() {
    if (this.video) return this.video;
    const v = document.createElement('video');
    v.src = this.item.src;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.preload = 'auto';
    v.crossOrigin = 'anonymous';
    v.addEventListener('playing', () => {
      if (this.live) return;
      this.vtex = new THREE.VideoTexture(v);
      this.vtex.colorSpace = THREE.SRGBColorSpace;
      this.live = true;
      this.listeners.forEach((fn) => fn(this.vtex));
    });
    this.video = v;
    return v;
  }
  play() {
    const v = this.ensure();
    if (v.paused) v.play().catch(() => {});
  }
  pause() {
    if (this.video && !this.video.paused) this.video.pause();
  }
}
