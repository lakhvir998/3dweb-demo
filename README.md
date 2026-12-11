# Daap · 3D Websites concept demo

Scroll-driven, real-time 3D landing page built around Daap Company's campaign videos.

- **Stack:** Vite · Three.js (WebGL, bloom post-processing) · GSAP · Lenis smooth scroll
- **Scenes:** light-portal hero → laptop playing the showreel → curved 3D video wall (drag/scroll, click to watch)
  → before/after slider → platforms orb → packages → closing portal
- **Media:** `public/media/` holds H.264 720p web versions transcoded from the HEVC masters in `source-videos/`
  (the masters are not needed to run or deploy the site)

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # static site in dist/, deploy anywhere (Netlify, Vercel, S3, cPanel…)
npm run preview   # serve the production build locally
```
