/**
 * Background Video Director & Scroll Choreography (ES Module)
 * - Syncs Lenis 1.1.13 + GSAP 3.12.5 ScrollTrigger
 * - Crossfades section background videos (<= 2 decoding/playing at once)
 * - S-SPARC 3-stage scrub: sparc-costly -> sparc-cache -> sparc-efficient
 * - Strict fallbacks for reduced-motion, saveData, 2g, mobile (< 768px), and missing files
 */
import { BG_MANIFEST } from './bg-manifest.js';

const OVERLAY_PRESETS = {
  'left-dark': { left: 0.78, mid: 0.35, right: 0.15, vig: 0.38 },
  even: { left: 0.56, mid: 0.52, right: 0.56, vig: 0.42 },
  medium: { left: 0.62, mid: 0.56, right: 0.62, vig: 0.46 },
  heavy: { left: 0.74, mid: 0.68, right: 0.74, vig: 0.52 },
};

const SPARC_STEPS = [
  'Phase P1–P2 (Costly): Initial student prompts route heavily to external LLM inference.',
  'Phase P3–P5 (Cache): FAISS semantic cache accumulates; local reuse overtakes LLM calls.',
  'Phase P6–P7 (Efficient): Peak reuse — 83.94% of 2,122,873 tokens served via Knowledge Base.',
];

async function headExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function initBgDirector() {
  const stage = document.getElementById('bg-stage');
  const videoHost = document.getElementById('bg-videos');
  if (!stage || !videoHost) return;

  const debugOn = new URLSearchParams(window.location.search).has('bgdebug');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(conn && conn.saveData);
  const slowNet = Boolean(conn && ['slow-2g', '2g'].includes(conn.effectiveType));
  const vw = window.innerWidth;
  const isSmallMobile = vw < 768;
  const isTablet = vw >= 768 && vw < 1024;
  const isDesktop = vw >= 1024;
  const allowVideo = !prefersReduced && !saveData && !slowNet && !isSmallMobile;

  const layers = new Map();
  const missingIds = [];
  const loadedIds = [];
  const activeIds = new Set();
  let currentOverlay = 'left-dark';
  let currentBrightness = 0.75;

  // Debug HUD (?bgdebug)
  let debugBox = null;
  let fpsVal = 0;
  if (debugOn) {
    debugBox = document.createElement('div');
    debugBox.id = 'bg-debug-hud';
    debugBox.style.cssText =
      'position:fixed;bottom:14px;left:14px;z-index:9999;background:rgba(4,7,10,0.88);color:#6ee7b7;border:1px solid rgba(45,212,160,0.45);border-radius:10px;padding:10px 14px;font:11px/1.5 monospace;max-width:340px;pointer-events:none;';
    document.body.appendChild(debugBox);

    let frames = 0;
    let lastT = performance.now();
    const countFps = (now) => {
      frames++;
      if (now - lastT >= 500) {
        fpsVal = Math.round((frames * 1000) / (now - lastT));
        frames = 0;
        lastT = now;
      }
      requestAnimationFrame(countFps);
    };
    requestAnimationFrame(countFps);
  }

  function updateDebug() {
    if (!debugBox) return;
    const playing = Array.from(layers.values()).filter((l) => !l.video.paused).map((l) => l.entry.id);
    const attached = Array.from(layers.values()).filter((l) => l.attached).map((l) => l.entry.id);
    debugBox.innerHTML = [
      `<b>BGDEBUG</b> | ${allowVideo ? (isTablet ? 'tablet-mp4' : 'desktop') : 'static-fallback'} | ${fpsVal} FPS`,
      `Active: ${Array.from(activeIds).join(', ') || 'css-aurora'}`,
      `Playing (${playing.length}): ${playing.join(', ') || 'none'} | Src (${attached.length}): ${attached.length}`,
      `Loaded (${loadedIds.length}): ${loadedIds.join(', ')}`,
      `Missing (${missingIds.length}): ${missingIds.join(', ') || 'none'}`,
      `Overlay: ${currentOverlay} | Brightness: ${currentBrightness.toFixed(2)}`,
    ].join('<br>');
  }
  if (debugOn) setInterval(updateDebug, 250);

  function applyVisualStyle(entry) {
    const preset = OVERLAY_PRESETS[entry.overlay] || OVERLAY_PRESETS.even;
    currentOverlay = entry.overlay || 'even';
    currentBrightness = entry.brightness ?? 0.65;

    if (typeof window.gsap !== 'undefined' && !prefersReduced) {
      window.gsap.to(stage, {
        '--bg-overlay-left': preset.left,
        '--bg-overlay-mid': preset.mid,
        '--bg-overlay-right': preset.right,
        '--bg-vignette': preset.vig,
        '--bg-brightness': currentBrightness,
        duration: 0.75,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
    } else {
      stage.style.setProperty('--bg-overlay-left', String(preset.left));
      stage.style.setProperty('--bg-overlay-mid', String(preset.mid));
      stage.style.setProperty('--bg-overlay-right', String(preset.right));
      stage.style.setProperty('--bg-vignette', String(preset.vig));
      stage.style.setProperty('--bg-brightness', String(currentBrightness));
    }
  }

  function safePlay(video) {
    if (!video || document.hidden) return;
    const p = video.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  }

  function attachSource(layer) {
    if (layer.attached || !allowVideo) return;
    const { entry, video, srcMp4, srcWebm } = layer;
    if (srcWebm) {
      const sW = document.createElement('source');
      sW.src = srcWebm;
      sW.type = 'video/webm';
      video.appendChild(sW);
    }
    const sM = document.createElement('source');
    sM.src = srcMp4;
    sM.type = 'video/mp4';
    video.appendChild(sM);
    video.load();
    layer.attached = true;
    layer.lastUsed = performance.now();
  }

  function detachSource(layer) {
    if (!layer.attached || activeIds.has(layer.entry.id)) return;
    layer.video.pause();
    layer.video.innerHTML = '';
    layer.video.removeAttribute('src');
    layer.video.load();
    layer.attached = false;
  }

  function enforceDecodeBudget() {
    const playing = Array.from(layers.values())
      .filter((l) => !l.video.paused && !activeIds.has(l.entry.id))
      .sort((a, b) => a.lastUsed - b.lastUsed);
    while (playing.length + activeIds.size > 2 && playing.length > 0) {
      const old = playing.shift();
      old.video.pause();
    }
  }

  function setActiveClips(ids, styleEntry) {
    activeIds.clear();
    ids.forEach((id) => {
      if (layers.has(id)) activeIds.add(id);
    });

    layers.forEach((layer, id) => {
      if (activeIds.has(id)) {
        attachSource(layer);
        layer.lastUsed = performance.now();
        safePlay(layer.video);
        if (typeof window.gsap !== 'undefined' && !prefersReduced) {
          window.gsap.to(layer.video, { opacity: 1, duration: 1.1, ease: 'sine.inOut', overwrite: 'auto' });
        } else {
          layer.video.style.opacity = '1';
        }
      } else {
        if (typeof window.gsap !== 'undefined' && !prefersReduced) {
          window.gsap.to(layer.video, {
            opacity: 0,
            duration: 1.1,
            ease: 'sine.inOut',
            overwrite: 'auto',
            onComplete: () => {
              if (!activeIds.has(id)) layer.video.pause();
            },
          });
        } else {
          layer.video.style.opacity = '0';
          layer.video.pause();
        }
      }
    });

    enforceDecodeBudget();
    if (styleEntry) applyVisualStyle(styleEntry);
  }

  // Probe manifest entries & mount available video layers
  async function setupLayers() {
    for (const entry of BG_MANIFEST) {
      const fmts = Array.isArray(entry.formats) ? entry.formats : [];
      if (!fmts.length) {
        missingIds.push(entry.id);
        console.info(`[bg-director] Clip "${entry.id}" not provided; using CSS aurora fallback.`);
        continue;
      }
      if (!allowVideo) {
        loadedIds.push(entry.id);
        continue;
      }

      const base = `media/bg/${entry.file}`;
      const desktopMp4 = `${base}.mp4`;
      const mobileMp4 = `${base}-mobile.mp4`;
      const webmUrl = `${base}.webm`;
      const posterUrl = `${base}-poster.webp`;

      const mp4ToUse = isTablet && fmts.includes('mobile') ? mobileMp4 : desktopMp4;
      const hasWebm = isDesktop && fmts.includes('webm');
      const hasPoster = fmts.includes('poster');
      loadedIds.push(entry.id);

      const video = document.createElement('video');
      video.className = 'ns-bg-video';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = entry.id === 'hero' ? 'auto' : 'none';
      video.disablePictureInPicture = true;
      video.width = 1920;
      video.height = 1080;
      video.setAttribute('aria-hidden', 'true');
      if (hasPoster) video.poster = posterUrl;
      if (entry.flip) video.style.transform = 'scaleX(-1)';
      if (entry.position) video.style.objectPosition = entry.position;

      video.addEventListener('error', () => {
        console.info(`[bg-director] Decode error on "${entry.id}"; falling back to CSS aurora.`);
        video.remove();
        layers.delete(entry.id);
      }, { once: true });

      videoHost.appendChild(video);
      layers.set(entry.id, {
        entry,
        video,
        srcMp4: mp4ToUse,
        srcWebm: hasWebm ? webmUrl : null,
        attached: false,
        lastUsed: 0,
      });
    }

    // Hero first-paint safe attach (3s canplay timeout fallback)
    const heroLayer = layers.get('hero');
    if (heroLayer && allowVideo) {
      const mountHero = () => {
        attachSource(heroLayer);
        activeIds.add('hero');
        let ready = false;
        const onReady = () => {
          ready = true;
          safePlay(heroLayer.video);
          heroLayer.video.style.opacity = '1';
        };
        heroLayer.video.addEventListener('canplay', onReady, { once: true });
        setTimeout(() => {
          if (!ready) heroLayer.video.style.opacity = '0';
        }, 3000);
      };
      if ('requestIdleCallback' in window) {
        requestIdleCallback(mountHero, { timeout: 600 });
      } else {
        setTimeout(mountHero, 50);
      }
      applyVisualStyle(heroLayer.entry);
    }

    // Mobile (<768px) or reduced-motion: show sparc-cache poster in #sparc if available
    if (!allowVideo) {
      const sparcCachePoster = 'media/bg/sparc-cache-poster.webp';
      if (await headExists(sparcCachePoster)) {
        const box = document.getElementById('sparc-viz-anchor');
        if (box) {
          box.setAttribute('data-poster-fallback', sparcCachePoster);
        }
      }
    }

    setupChoreography();
  }

  function setupChoreography() {
    if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    // Lenis smooth scroll synced with ScrollTrigger
    let lenis = null;
    if (!prefersReduced && typeof window.Lenis !== 'undefined') {
      lenis = new window.Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);

      document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', (e) => {
          const href = anchor.getAttribute('href');
          if (!href || href === '#') return;
          const target = document.querySelector(href);
          if (target && lenis) {
            e.preventDefault();
            lenis.scrollTo(target, { offset: -68 });
          }
        });
      });
    }

    // IntersectionObserver for memory management (attach within 100% viewport, detach far away)
    if (allowVideo && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((ioe) => {
          const secId = `#${ioe.target.id}`;
          layers.forEach((layer) => {
            if (layer.entry.section === secId) {
              if (ioe.isIntersecting) attachSource(layer);
              else if (!activeIds.has(layer.entry.id)) detachSource(layer);
            }
          });
        });
      }, { rootMargin: '100% 0px' });

      ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'qualification', 'reach']
        .map((id) => document.getElementById(id))
        .filter(Boolean)
        .forEach((el) => io.observe(el));
    }

    // Non-SPARC Section ScrollTriggers (start 'top 60%', end 'bottom 40%')
    if (!prefersReduced) {
      BG_MANIFEST.filter((e) => e.section !== '#sparc').forEach((entry) => {
        const el = document.querySelector(entry.section);
        if (!el) return;
        ScrollTrigger.create({
          trigger: el,
          start: 'top 60%',
          end: 'bottom 40%',
          onEnter: () => setActiveClips([entry.id], entry),
          onEnterBack: () => setActiveClips([entry.id], entry),
        });
      });
    }

    // S-SPARC 3-Stage Scrub Crossfade (pinned ~300vh on desktop >= 1024px)
    const sparcEl = document.getElementById('sparc');
    const stepTextEl = document.getElementById('sparc-phase-text');
    const retEl = document.getElementById('sparc-retrieval-counter');
    const llmEl = document.getElementById('sparc-llm-counter');

    if (sparcEl && isDesktop && !prefersReduced) {
      const c1 = layers.get('sparc-costly');
      const c2 = layers.get('sparc-cache');
      const c3 = layers.get('sparc-efficient');

      ScrollTrigger.create({
        trigger: sparcEl,
        start: 'top top+=68',
        end: '+=200%',
        pin: true,
        anticipatePin: 1,
        scrub: true,
        onEnter: () => {
          [c1, c2, c3].forEach((l) => l && attachSource(l));
          applyVisualStyle({ overlay: 'even', brightness: 0.75 });
        },
        onEnterBack: () => {
          [c1, c2, c3].forEach((l) => l && attachSource(l));
          applyVisualStyle({ overlay: 'even', brightness: 0.75 });
        },
        onLeave: () => {
          [c1, c2, c3].forEach((l) => {
            if (!l) return;
            window.gsap.to(l.video, { opacity: 0, duration: 0.9, ease: 'sine.inOut', onComplete: () => l.video.pause() });
          });
        },
        onLeaveBack: () => {
          [c1, c2, c3].forEach((l) => {
            if (!l) return;
            window.gsap.to(l.video, { opacity: 0, duration: 0.9, ease: 'sine.inOut', onComplete: () => l.video.pause() });
          });
        },
        onUpdate: (self) => {
          const p = self.progress;
          // 10% overlap crossfades across 0-0.33 (costly), 0.33-0.66 (cache), 0.66-1 (efficient)
          const w1 = p < 0.28 ? 1 : p < 0.38 ? clamp01(1 - (p - 0.28) / 0.1) : 0;
          const w2 = p < 0.28 ? 0 : p < 0.38 ? clamp01((p - 0.28) / 0.1) : p < 0.61 ? 1 : p < 0.71 ? clamp01(1 - (p - 0.61) / 0.1) : 0;
          const w3 = p < 0.61 ? 0 : p < 0.71 ? clamp01((p - 0.61) / 0.1) : 1;

          if (allowVideo) {
            layers.forEach((l, id) => {
              if (!['sparc-costly', 'sparc-cache', 'sparc-efficient'].includes(id)) {
                l.video.style.opacity = '0';
                l.video.pause();
              }
            });
            const weights = [
              [c1, w1],
              [c2, w2],
              [c3, w3],
            ];
            weights.forEach(([l, w]) => {
              if (!l) return;
              l.video.style.opacity = String(w);
              if (w > 0.02) safePlay(l.video);
              else l.video.pause();
            });
          }

          if (stepTextEl) {
            stepTextEl.textContent = p < 0.33 ? SPARC_STEPS[0] : p < 0.66 ? SPARC_STEPS[1] : SPARC_STEPS[2];
          }
        },
      });
    }

    // Top Scroll Progress Bar & Navbar Active State
    const progressBar = document.getElementById('scrollProgressBar');
    const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
    const trackedSections = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'qualification', 'reach']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    window.addEventListener('scroll', () => {
      const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
      if (progressBar) progressBar.style.width = `${clamp01(window.scrollY / maxScroll) * 100}%`;
      let cur = 'home';
      const triggerY = window.scrollY + window.innerHeight * 0.35;
      for (const sec of trackedSections) {
        if (sec.offsetTop <= triggerY) cur = sec.id;
      }
      navLinks.forEach((n) => n.classList.toggle('active', n.getAttribute('href') === `#${cur}`));
    }, { passive: true });

    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      layers.forEach((l) => l.video.pause());
    } else if (allowVideo) {
      activeIds.forEach((id) => {
        const l = layers.get(id);
        if (l) safePlay(l.video);
      });
    }
  });

  setupLayers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initBgDirector);
} else {
  initBgDirector();
}
