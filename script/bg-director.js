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
          window.gsap.to(layer.video, { '--layer-op': 1, duration: 1.1, ease: 'sine.inOut', overwrite: 'auto' });
        } else {
          layer.video.style.setProperty('--layer-op', '1');
        }
      } else {
        if (typeof window.gsap !== 'undefined' && !prefersReduced) {
          window.gsap.to(layer.video, {
            '--layer-op': 0,
            duration: 1.1,
            ease: 'sine.inOut',
            overwrite: 'auto',
            onComplete: () => {
              if (!activeIds.has(id)) layer.video.pause();
            },
          });
        } else {
          layer.video.style.setProperty('--layer-op', '0');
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
          heroLayer.video.style.setProperty('--layer-op', '1');
          const sparcLayer = layers.get('sparc-cache');
          if (sparcLayer) attachSource(sparcLayer);
        };
        heroLayer.video.addEventListener('canplay', onReady, { once: true });
        setTimeout(() => {
          if (!ready) heroLayer.video.style.setProperty('--layer-op', '0');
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
    const progressBar = document.getElementById('scrollProgressBar');
    const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
    const sectionIds = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'qualification', 'reach'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

    if (prefersReduced) {
      const mapEl = document.getElementById('reachMapIframe');
      if (mapEl && mapEl.dataset.src && !mapEl.getAttribute('src')) mapEl.src = mapEl.dataset.src;
      return;
    }

    document.documentElement.classList.add('ns-deck-mode');
    window.scrollTo(0, 0);

    const trackConfigs = {
      publications: { trackId: 'pubScroller', cardSel: '.ns-pub-showcase-card', indId: 'pubPageIndicator', prevId: 'pubPrevBtn', nextId: 'pubNextBtn', idx: 0 },
      'peer-review': { trackId: 'prScroller', cardSel: '.ns-pr-showcase-card', indId: 'prPageIndicator', prevId: 'prPrevBtn', nextId: 'prNextBtn', idx: 0 },
      portfolio: { trackId: 'projScroller', cardSel: '.ns-proj-showcase-card', indId: 'projPageIndicator', prevId: 'projPrevBtn', nextId: 'projNextBtn', idx: 0 },
    };

    let curSecIdx = 0;

    function getVisibleCards(cfg) {
      const track = document.getElementById(cfg.trackId);
      return track ? Array.from(track.querySelectorAll(`${cfg.cardSel}:not(.is-hidden)`)) : [];
    }

    function renderTrack(secId) {
      const cfg = trackConfigs[secId];
      if (!cfg) return;
      const track = document.getElementById(cfg.trackId);
      const ind = document.getElementById(cfg.indId);
      if (!track) return;
      const total = Math.max(1, getVisibleCards(cfg).length);
      cfg.idx = Math.min(total - 1, Math.max(0, cfg.idx));
      if (window.innerWidth >= 1024) {
        track.style.transform = `translateX(-${cfg.idx * (track.clientWidth + 24)}px)`;
      } else {
        track.style.transform = '';
        const card = getVisibleCards(cfg)[cfg.idx];
        if (card) card.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      }
      if (ind) ind.textContent = `${String(cfg.idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    }

    function syncBackgroundForSlide(secId) {
      const entry = BG_MANIFEST.find((e) => e.section === `#${secId}`);
      if (entry) setActiveClips([entry.id], entry);
      else setActiveClips([], { overlay: 'heavy', brightness: 0.45 });
    }

    function renderDeck() {
      const activeId = sections[curSecIdx]?.id || 'home';
      sections.forEach((sec, i) => {
        const active = i === curSecIdx;
        sec.classList.toggle('is-active-slide', active);
        if (active) sec.scrollTop = 0;
      });
      navLinks.forEach((n) => n.classList.toggle('active', n.getAttribute('href') === `#${activeId}`));
      if (progressBar) {
        const pct = sections.length > 1 ? (curSecIdx / (sections.length - 1)) * 100 : 0;
        progressBar.style.width = `${pct}%`;
      }
      syncBackgroundForSlide(activeId);
      if (trackConfigs[activeId]) requestAnimationFrame(() => renderTrack(activeId));
      if (activeId === 'reach') {
        const mapEl = document.getElementById('reachMapIframe');
        if (mapEl && mapEl.dataset.src && !mapEl.getAttribute('src')) {
          setTimeout(() => {
            if (!mapEl.getAttribute('src')) mapEl.src = mapEl.dataset.src;
          }, 560);
        }
      }
    }

    function goToSection(id, resetSub = true) {
      const idx = sections.findIndex((s) => s.id === id);
      if (idx === -1) return;
      curSecIdx = idx;
      if (resetSub && trackConfigs[id]) trackConfigs[id].idx = 0;
      renderDeck();
    }

    function stepDeck(dir) {
      const activeId = sections[curSecIdx]?.id;
      const cfg = trackConfigs[activeId];
      if (cfg && window.innerWidth >= 1024) {
        const total = getVisibleCards(cfg).length;
        const nextSub = cfg.idx + dir;
        if (nextSub >= 0 && nextSub < total) {
          cfg.idx = nextSub;
          renderTrack(activeId);
          return;
        }
      }
      const nextSec = curSecIdx + dir;
      if (nextSec >= 0 && nextSec < sections.length) {
        curSecIdx = nextSec;
        const nextId = sections[curSecIdx].id;
        if (trackConfigs[nextId]) {
          const total = getVisibleCards(trackConfigs[nextId]).length;
          trackConfigs[nextId].idx = dir > 0 ? 0 : Math.max(0, total - 1);
        }
        renderDeck();
      }
    }

    // Wire Prev/Next & Filter buttons
    Object.entries(trackConfigs).forEach(([secId, cfg]) => {
      const prev = document.getElementById(cfg.prevId);
      const next = document.getElementById(cfg.nextId);
      if (prev) prev.addEventListener('click', (e) => { e.stopImmediatePropagation(); cfg.idx = Math.max(0, cfg.idx - 1); renderTrack(secId); }, true);
      if (next) next.addEventListener('click', (e) => { e.stopImmediatePropagation(); cfg.idx = Math.min(getVisibleCards(cfg).length - 1, cfg.idx + 1); renderTrack(secId); }, true);
    });
    const pubFilter = document.getElementById('pubListFilter');
    if (pubFilter) pubFilter.addEventListener('click', () => { trackConfigs.publications.idx = 0; setTimeout(() => renderTrack('publications'), 30); });

    // Anchor clicks -> direct 100dvh slide switch
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = (a.getAttribute('href') || '').slice(1);
        if (sections.some((s) => s.id === id)) {
          e.preventDefault();
          goToSection(id, true);
        }
      });
    });

    // Mouse Wheel
    let locked = false;
    window.addEventListener('wheel', (e) => {
      if (document.body.classList.contains('modal-open')) return;
      if (e.target.closest('#sparc-3d-canvas, #yehez-chatbot-window, iframe, .modal')) return;
      if (Math.abs(e.deltaY) < 8) return;
      e.preventDefault();
      if (locked) return;
      locked = true;
      stepDeck(e.deltaY > 0 ? 1 : -1);
      setTimeout(() => { locked = false; }, 440);
    }, { passive: false });

    // Touchscreen Swipe (respects internal scroll on smaller screens, advances at top/bottom edges)
    let touchStartY = 0;
    let touchStartX = 0;
    window.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
      if (document.body.classList.contains('modal-open')) return;
      if (e.target.closest('#sparc-3d-canvas, #yehez-chatbot-window, iframe, .modal, .ns-h-scroller')) return;
      if (e.changedTouches.length !== 1) return;
      const dy = touchStartY - e.changedTouches[0].clientY;
      const dx = touchStartX - e.changedTouches[0].clientX;
      if (Math.abs(dy) < 42 || Math.abs(dy) < Math.abs(dx)) return;

      const activeSec = sections[curSecIdx];
      if (activeSec) {
        const atTop = activeSec.scrollTop <= 4;
        const atBottom = activeSec.scrollTop + activeSec.clientHeight >= activeSec.scrollHeight - 4;
        if (dy > 0 && !atBottom) return;
        if (dy < 0 && !atTop) return;
      }
      if (locked) return;
      locked = true;
      stepDeck(dy > 0 ? 1 : -1);
      setTimeout(() => { locked = false; }, 440);
    }, { passive: true });

    // Keyboard Arrows / PageUp / PageDown
    window.addEventListener('keydown', (e) => {
      if (document.body.classList.contains('modal-open')) return;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); stepDeck(1); }
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); stepDeck(-1); }
    });

    let resizeMapTimer = null;
    window.addEventListener('resize', () => {
      const activeId = sections[curSecIdx]?.id;
      if (trackConfigs[activeId]) renderTrack(activeId);
      if (activeId === 'reach') {
        clearTimeout(resizeMapTimer);
        resizeMapTimer = setTimeout(() => {
          const mapEl = document.getElementById('reachMapIframe');
          if (mapEl && mapEl.dataset.src) mapEl.src = mapEl.dataset.src;
        }, 280);
      }
    }, { passive: true });

    // Seamless loop seam-feathering: gently dips --loop-op at clip boundaries (0s & end)
    // so AI-generated clips never show a jarring jump-cut at the loop point
    function featherLoopSeams() {
      if (!document.hidden && allowVideo) {
        activeIds.forEach((id) => {
          const l = layers.get(id);
          if (!l || l.video.paused || !Number.isFinite(l.video.duration) || l.video.duration < 2) return;
          const t = l.video.currentTime;
          const d = l.video.duration;
          const fadeOutWin = 0.65;
          const fadeInWin = 0.55;
          let op = 1;
          if (t > d - fadeOutWin) {
            op = 0.22 + 0.78 * clamp01((d - t) / fadeOutWin);
          } else if (t < fadeInWin) {
            op = 0.22 + 0.78 * clamp01(t / fadeInWin);
          }
          l.video.style.setProperty('--loop-op', op.toFixed(3));
        });
      }
      requestAnimationFrame(featherLoopSeams);
    }
    requestAnimationFrame(featherLoopSeams);

    // Seismic Easter Egg: rapid up/down scroll shaking ("dikocok") triggers earthquake + collapse
    let shakeLastDir = 0;
    let shakeCount = 0;
    let shakeLastAt = 0;
    let quakeActive = false;

    function triggerSeismicCollapse() {
      if (quakeActive) return;
      quakeActive = true;
      document.documentElement.classList.add('ns-earthquake');

      const collapseEls = Array.from(
        document.querySelectorAll('.ns-navbar, #yehez-chatbot-launcher, .is-active-slide .ns-hero-role, .is-active-slide .ns-eyebrow, .is-active-slide .ns-section-desc, .is-active-slide .ns-btn-primary, .is-active-slide .ns-btn-ghost, .is-active-slide .ns-scroll-cue, .is-active-slide .ns-filter-bar, .is-active-slide .ns-scroller-nav, .is-active-slide h1, .is-active-slide h2, .is-active-slide p, .is-active-slide .ns-portrait-wrap, .is-active-slide .ns-stats-strip, .is-active-slide .ns-card-large, .is-active-slide .ns-timeline-item, .is-active-slide .ns-contact-form, .is-active-slide iframe, .is-active-slide footer')
      );

      setTimeout(() => {
        document.documentElement.classList.remove('ns-earthquake');
        collapseEls.forEach((el, idx) => {
          const rot = ((idx % 2 === 0 ? 1 : -1) * (10 + (idx * 7) % 28));
          const dx = ((idx % 3) - 1) * 45;
          el.classList.add('ns-collapsed-item');
          el.style.transform = `translate(${dx}px, 105vh) rotate(${rot}deg)`;
          el.style.opacity = '0.1';
        });

        const banner = document.createElement('div');
        banner.id = 'ns-quake-banner';
        banner.innerHTML = `
          <div class="ns-quake-card">
            <div class="font-mono small text-warning mb-2">&#9888; SEISMIC OVERLOAD DETECTED</div>
            <h3 class="h4 text-white fw-bold mb-2">System Collapsed!</h3>
            <p class="small text-muted mb-3">Too much vertical turbulence detected. S-SPARC structural integrity temporarily offline.</p>
            <button type="button" id="ns-rebuild-btn" class="ns-btn-primary">
              <i class="fa-solid fa-rotate-right"></i>
              <span>Rebuild Portfolio</span>
            </button>
          </div>
        `;
        document.body.appendChild(banner);
        document.getElementById('ns-rebuild-btn')?.addEventListener('click', () => {
          banner.remove();
          collapseEls.forEach((el) => {
            el.style.transform = '';
            el.style.opacity = '';
          });
          setTimeout(() => {
            collapseEls.forEach((el) => el.classList.remove('ns-collapsed-item'));
            quakeActive = false;
            shakeCount = 0;
          }, 950);
        });
      }, 850);
    }
    window.triggerSeismicCollapse = triggerSeismicCollapse;

    function recordShakeDelta(dy) {
      if (quakeActive || Math.abs(dy) < 10) return;
      const dir = dy > 0 ? 1 : -1;
      const now = performance.now();
      if (now - shakeLastAt > 1800) shakeCount = 0;
      if (shakeLastDir && dir !== shakeLastDir) {
        shakeCount++;
        shakeLastAt = now;
        if (shakeCount >= 6) triggerSeismicCollapse();
      }
      shakeLastDir = dir;
    }

    window.addEventListener('wheel', (e) => recordShakeDelta(e.deltaY), { passive: true });
    let lastTouchMoveY = 0;
    window.addEventListener('touchstart', (e) => { if (e.touches[0]) lastTouchMoveY = e.touches[0].clientY; }, { passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!e.touches[0]) return;
      const dy = lastTouchMoveY - e.touches[0].clientY;
      lastTouchMoveY = e.touches[0].clientY;
      recordShakeDelta(dy);
    }, { passive: true });

    renderDeck();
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
