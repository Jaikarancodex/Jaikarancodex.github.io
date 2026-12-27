# Jaikaran · Portfolio

Personal portfolio of Jaikaran, Data Engineer.

**Live:** https://jaikarancodex.github.io

Thousands of particles start as scattered "raw data" and organize themselves as you scroll through the page. The skills section goes from the word SKILLS to APPLIED, showing where each skill is used along the way. Visitors can also send their own messy record through a small working pipeline, crash it, and watch it recover from its last checkpoint. Clicking anywhere breaks nearby headings, which then rebuild.

## Built with

TypeScript, Vite, Three.js (custom GLSL shaders), GSAP ScrollTrigger and Lenis.

## Structure

```
index.html               Page content
public/                  Favicon, link preview image and resume
src/
  main.ts                Entry point
  motion.ts              Scroll animations
  name.ts                Stretching name in the hero
  shatter.ts             Headings that break and rebuild
  blur.ts                Directional motion blur
  flow/                  Interactive data pipeline and its crash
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
