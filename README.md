# Jaikaran · Portfolio

Personal portfolio of Jaikaran, Data Engineer.

**Live:** https://jaikarancodex.github.io

## Built with

Semantic HTML5, modern CSS (custom properties, grid, `clamp`) and JavaScript (ES modules).
No frameworks, dependencies or build step.

## Structure

```
index.html          Page content
assets/
  css/styles.css    Theme, layout and responsive rules
  js/main.js        Theme switch, menu, scroll effects, contact form
  images/           Portrait and favicon
```

## Run locally

ES modules need a web server, so opening the file directly will not run the script.

```
python -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

GitHub Pages publishes the `main` branch. Pushing to `main` updates the live site.
