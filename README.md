# Yehezkiel David Setiawan — AI Engineer & LLM Researcher Portfolio

Official static portfolio, research showcase (S-SPARC), peer-reviewed publications, and engineering archive hosted at [yehezkiel.netlify.app](https://yehezkiel.netlify.app/).

## Tech Stack
- **Core:** Vanilla HTML5, CSS3 (`css/neural-space.css`), ES Modules (`script/main.js`)
- **3D & Motion:** Pinned `three@0.160.0` (ES Module via `importmap`), `gsap@3.12.5` + `ScrollTrigger` (lazy-loaded after first paint via `requestIdleCallback`, zero `.glb` assets)
- **UI & Components:** Bootstrap `5.2.3`, FontAwesome `6.1.1`
- **AI Assistant:** YZ.AI RAG-guardrailed portfolio chatbot (`script/rag-knowledge.js`, `script/chatbot-rag.js`, `script/chatbot-ui.js`)
- **Pages:** `index.html`, `projects.html`, `blog.html`, `blog-s-sparc.html`, `blog-peer-review.html`, `blog-super-app.html`, `laporan-keuangan.html`

## Local Development
```bash
npx serve .
```
Or using Python:
```bash
python -m http.server 8080
```

## Deployment
Static site deployed directly on **Netlify** with custom caching and security headers in `_headers` and serverless functions in `netlify/functions/`. No build step required.
