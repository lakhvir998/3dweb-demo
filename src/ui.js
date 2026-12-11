import gsap from 'gsap';

export function createLightbox({ onOpen, onClose }) {
  const el = document.getElementById('lightbox');
  const video = el.querySelector('.lb-video');
  const title = el.querySelector('.lb-title');
  const tag = el.querySelector('.lb-tag');
  let isOpen = false;

  function open(item) {
    title.textContent = item.title;
    tag.textContent = item.tag;
    el.classList.toggle('vertical', item.vertical);
    video.poster = item.poster;
    video.src = item.src;
    video.muted = false;
    video.currentTime = 0;
    video.play().catch(() => {});
    el.classList.add('open');
    isOpen = true;
    onOpen?.();
  }
  function close() {
    if (!isOpen) return;
    el.classList.remove('open');
    video.pause();
    isOpen = false;
    onClose?.();
  }
  el.querySelector('.lb-close').addEventListener('click', close);
  el.querySelector('.lb-backdrop').addEventListener('click', close);
  addEventListener('keydown', (e) => e.key === 'Escape' && close());
  return { open, close, get isOpen() { return isOpen; } };
}

export function initCompare(el) {
  const video = el.querySelector('video');
  const state = { x: 50 };
  const set = (x) => {
    state.x = Math.min(100, Math.max(0, x));
    el.style.setProperty('--x', state.x + '%');
    el.setAttribute('aria-valuenow', Math.round(state.x));
  };
  const fromEvent = (e) => {
    const r = el.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  };
  let dragging = false;
  el.addEventListener('pointerdown', (e) => {
    dragging = true;
    gsap.killTweensOf(state);
    el.setPointerCapture(e.pointerId);
    fromEvent(e);
  });
  el.addEventListener('pointermove', (e) => dragging && fromEvent(e));
  const end = () => (dragging = false);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') set(state.x - 5);
    if (e.key === 'ArrowRight') set(state.x + 5);
  });

  let swept = false;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      video.play().catch(() => {});
      if (!swept) {
        swept = true;
        gsap.fromTo(state, { x: 88 }, { x: 50, duration: 2.2, ease: 'power3.inOut', delay: 0.5, onUpdate: () => set(state.x) });
      }
    } else video.pause();
  }, { threshold: 0.25 }).observe(el);
}

export function initReveals() {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
}
