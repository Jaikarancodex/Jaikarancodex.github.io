# Jaikaran · Portfolio

Personal portfolio of Jaikaran, Data Engineer.

**Live:** https://jaikarancodex.github.io

Thousands of particles start as scattered "raw data" and organize themselves as you scroll through the page. Visitors can also send their own messy record through a small working pipeline.

## Built with

TypeScript, Vite, Three.js (custom GLSL shaders), GSAP ScrollTrigger and Lenis.

## Structure

```
index.html               Page content
public/                  Portrait and favicon
src/
  main.ts                Entry point
  motion.ts              Scroll animations
  name.ts                Stretching name in the hero
  portrait.ts            Portrait that assembles from data tiles
  flow/                  Interactive data pipeline
  art.ts                 Drawings for the interest panels
  contact.ts             Email link and contact form
  styles.css             Theme, layout and responsive rules
  scene/                 3D particles and their shaders
.github/workflows/       Build and deploy to GitHub Pages
```

## Run locally

Needs Node.js 22 or newer.

```
npm install
npm run dev
```

`npm run build` type-checks the code and writes the finished site to `dist/`.

## Deploy

Pushing to `main` builds and publishes the site. In the repository settings, Pages → Source must be set to **GitHub Actions**.
