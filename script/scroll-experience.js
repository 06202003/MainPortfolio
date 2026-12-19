/**
 * Scroll & 100vh Deck Experience Engine
 * - Auto-running Chrome T-Rex sprite in navbar
 * - Stage-aware Canvas 2D (Hero aurora + cursor dot grid, S-SPARC token chips, Calm reading, Contact green chips)
 * - Desktop (>= 1024px): 100vh Viewport-Locked Deck Mode (no vertical scroll; smooth slide & card transitions)
 * - Mobile (< 1024px): Natural responsive vertical flow with horizontal scroll-snap showcases
 */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // =========================================================================
  // 1. Auto-Running T-Rex Brand Animation (chrome://dino inspired)
  // =========================================================================
  const trexCanvas = document.getElementById('trex-brand-canvas');
  if (trexCanvas) {
    const tctx = trexCanvas.getContext('2d');
    let frame = 0;
    let cactusX = 48;
    let dinoY = 0;
    let velY = 0;
    let lastDraw = 0;

    function drawTrex(now) {
      if (!document.hidden && now - lastDraw > 55) {
        lastDraw = now;
        frame++;
        tctx.clearRect(0, 0, 56, 30);

        tctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        tctx.fillRect(0, 26, 56, 1);

        if (!prefersReducedMotion) {
          cactusX -= 2.2;
          if (cactusX < -6) cactusX = 56 + Math.random() * 14;
          if (cactusX < 24 && cactusX > 10 && dinoY === 0) velY = -4.6;
          dinoY += velY;
          if (dinoY < 0) velY += 0.65;
          if (dinoY >= 0) { dinoY = 0; velY = 0; }
        }
        tctx.fillStyle = '#10b981';
        tctx.fillRect(Math.round(cactusX), 18, 3, 8);
        tctx.fillRect(Math.round(cactusX) - 2, 20, 2, 3);
        tctx.fillRect(Math.round(cactusX) + 3, 21, 2, 3);

        const y = Math.round(12 + dinoY);
        tctx.fillStyle = '#f8fafc';
        tctx.fillRect(8, y, 7, 5);
        tctx.fillStyle = '#07131f';
        tctx.fillRect(10, y + 1, 1, 1);
        tctx.fillStyle = '#f8fafc';
        tctx.fillRect(6, y + 5, 6, 6);
        tctx.fillRect(4, y + 7, 3, 3);
        tctx.fillRect(12, y + 6, 2, 2);
        if (dinoY < 0 || Math.floor(frame / 3) % 2 === 0) {
          tctx.fillRect(7, y + 11, 2, 3);
          tctx.fillRect(10, y + 11, 2, 2);
        } else {
          tctx.fillRect(7, y + 11, 2, 2);
          tctx.fillRect(10, y + 11, 2, 3);
        }
      }
      if (!prefersReducedMotion) requestAnimationFrame(drawTrex);
    }
    requestAnimationFrame(drawTrex);
  }

  // =========================================================================
  // 2. Stage-Aware Ambient Canvas 2D
  // =========================================================================
  let activeStageId = 'home';
  const bgCanvas = document.getElementById('neural-canvas');
  if (bgCanvas && !prefersReducedMotion) {
    const ctx = bgCanvas.getContext('2d');
    const isMobile = window.innerWidth < 768;
    let w = (bgCanvas.width = window.innerWidth);
    let h = (bgCanvas.height = window.innerHeight);

    const mouse = { x: w * 0.5, y: h * 0.4, active: false };
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    }, { passive: true });
    window.addEventListener('mouseleave', () => { mouse.active = false; }, { passive: true });
    window.addEventListener('resize', () => {
      w = bgCanvas.width = window.innerWidth;
      h = bgCanvas.height = window.innerHeight;
    }, { passive: true });

    const CHIP_COUNT = isMobile ? 28 : 56;
    const chips = Array.from({ length: CHIP_COUNT }, (_, idx) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      speed: 0.45 + Math.random() * 0.75,
      w: 8 + Math.random() * 6,
      h: 4,
      rank: idx / CHIP_COUNT,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    function getStageState() {
      if (document.documentElement.classList.contains('ns-deck-mode')) {
        if (activeStageId === 'home') return { stage: 'hero', greenRatio: 0.84, dim: 1.0, speedMul: 1.0 };
        if (activeStageId === 'sparc') return { stage: 'sparc', greenRatio: 0.8394, dim: 1.0, speedMul: 1.0 };
        if (activeStageId === 'reach') return { stage: 'contact', greenRatio: 1.0, dim: 0.85, speedMul: 0.32 };
        return { stage: 'calm', greenRatio: 0.8394, dim: 0.16, speedMul: 0.55 };
      }

      const secSparc = document.getElementById('sparc');
      const secPub = document.getElementById('publications');
      const secReach = document.getElementById('reach');
      const sy = window.scrollY + h * 0.45;
      const sparcTop = secSparc ? secSparc.offsetTop : h;
      const pubTop = secPub ? secPub.offsetTop : h * 2.2;
      const reachTop = secReach ? secReach.offsetTop : document.body.scrollHeight - h * 1.2;

      if (sy < sparcTop) return { stage: 'hero', greenRatio: 0.84, dim: 1.0, speedMul: 1.0 };
      if (sy < pubTop) return { stage: 'sparc', greenRatio: 0.8394, dim: 1.0, speedMul: 1.0 };
      if (sy < reachTop) return { stage: 'calm', greenRatio: 0.8394, dim: 0.16, speedMul: 0.55 };
      return { stage: 'contact', greenRatio: 1.0, dim: 0.85, speedMul: 0.32 };
    }

    let t = 0;
    function drawBg() {
      if (!document.hidden) {
        t += 0.008;
        ctx.clearRect(0, 0, w, h);
        const st = getStageState();

        const auroraAlpha = st.stage === 'hero' ? 0.16 : st.stage === 'calm' ? 0.04 : 0.09;
        const ax1 = w * (0.28 + Math.sin(t * 0.7) * 0.08);
        const ay1 = h * (0.32 + Math.cos(t * 0.5) * 0.07);
        const g1 = ctx.createRadialGradient(ax1, ay1, 0, ax1, ay1, Math.max(w, h) * 0.45);
        g1.addColorStop(0, `rgba(45, 212, 160, ${auroraAlpha})`);
        g1.addColorStop(1, 'rgba(45, 212, 160, 0)');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const ax2 = w * (0.74 + Math.cos(t * 0.6) * 0.08);
        const ay2 = h * (0.65 + Math.sin(t * 0.55) * 0.07);
        const g2 = ctx.createRadialGradient(ax2, ay2, 0, ax2, ay2, Math.max(w, h) * 0.42);
        g2.addColorStop(0, `rgba(20, 184, 166, ${auroraAlpha * 0.85})`);
        g2.addColorStop(1, 'rgba(20, 184, 166, 0)');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);

        if (st.stage === 'hero') {
          const pitch = isMobile ? 34 : 28;
          const glowRadius = 190;
          for (let gx = pitch / 2; gx < w; gx += pitch) {
            for (let gy = pitch / 2; gy < h; gy += pitch) {
              let a = 0.075;
              let r = 1.05;
              if (mouse.active) {
                const d = Math.hypot(gx - mouse.x, gy - mouse.y);
                if (d < glowRadius) {
                  const k = 1 - d / glowRadius;
                  a += k * k * 0.52;
                  r += k * 1.15;
                }
              }
              ctx.fillStyle = `rgba(45, 212, 160, ${a})`;
              ctx.beginPath();
              ctx.arc(gx, gy, r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          for (let i = 0; i < CHIP_COUNT; i++) {
            const c = chips[i];
            c.y -= c.speed * st.speedMul;
            if (c.y < -12) {
              c.y = h + 12;
              c.x = Math.random() * w;
            }
            const isGreen = c.rank <= st.greenRatio;
            const alpha = c.alpha * st.dim;
            ctx.fillStyle = isGreen
              ? `rgba(45, 212, 160, ${alpha})`
              : `rgba(251, 191, 36, ${alpha})`;
            ctx.beginPath();
            ctx.roundRect(c.x, c.y, c.w, c.h, 2);
            ctx.fill();
          }
        }
      }
      requestAnimationFrame(drawBg);
    }
    requestAnimationFrame(drawBg);
  }

  // =========================================================================
  // 3. Desktop (>= 1024px) 100vh Viewport-Locked Deck Controller
  // =========================================================================
  const progressBar = document.getElementById('scrollProgressBar');
  const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
  const sectionIds = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'qualification', 'reach'];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

  const trackConfigs = {
    publications: { trackId: 'pubScroller', cardSel: '.ns-pub-showcase-card', indId: 'pubPageIndicator', prevId: 'pubPrevBtn', nextId: 'pubNextBtn', idx: 0 },
    'peer-review': { trackId: 'prScroller', cardSel: '.ns-pr-showcase-card', indId: 'prPageIndicator', prevId: 'prPrevBtn', nextId: 'prNextBtn', idx: 0 },
    portfolio: { trackId: 'projScroller', cardSel: '.ns-proj-showcase-card', indId: 'projPageIndicator', prevId: 'projPrevBtn', nextId: 'projNextBtn', idx: 0 },
  };

  let curSecIdx = 0;

  function getVisibleCards(cfg) {
    const track = document.getElementById(cfg.trackId);
    if (!track) return [];
    return Array.from(track.querySelectorAll(`${cfg.cardSel}:not(.is-hidden)`));
  }

  function renderTrack(secId) {
    const cfg = trackConfigs[secId];
    if (!cfg) return;
    const track = document.getElementById(cfg.trackId);
    const ind = document.getElementById(cfg.indId);
    if (!track) return;
    const cards = getVisibleCards(cfg);
    const total = Math.max(1, cards.length);
    cfg.idx = Math.min(total - 1, Math.max(0, cfg.idx));
    const stepPx = track.clientWidth + 24;
    track.style.transform = `translateX(-${cfg.idx * stepPx}px)`;
    if (ind) ind.textContent = `${String(cfg.idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
  }

  function renderDeck() {
    const activeId = sections[curSecIdx]?.id || 'home';
    activeStageId = activeId;

    sections.forEach((sec, i) => {
      sec.classList.toggle('is-active-slide', i === curSecIdx);
    });

    navLinks.forEach((n) => {
      const target = n.getAttribute('href');
      n.classList.toggle('active', target === `#${activeId}`);
    });

    if (progressBar) {
      const pct = sections.length > 1 ? (curSecIdx / (sections.length - 1)) * 100 : 0;
      progressBar.style.width = `${pct}%`;
    }

    if (trackConfigs[activeId]) {
      requestAnimationFrame(() => renderTrack(activeId));
    }
  }

  function goToSection(id, resetSubIdx = false) {
    const targetIdx = sections.findIndex((s) => s.id === id);
    if (targetIdx === -1) return;
    curSecIdx = targetIdx;
    if (resetSubIdx && trackConfigs[id]) trackConfigs[id].idx = 0;
    renderDeck();
  }

  function stepDeck(dir) {
    const activeId = sections[curSecIdx]?.id;
    const cfg = trackConfigs[activeId];
    if (cfg) {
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

  const isDesktopDeck = () => !prefersReducedMotion && window.innerWidth >= 1024;

  function syncMode() {
    if (isDesktopDeck()) {
      document.documentElement.classList.add('ns-deck-mode');
      window.scrollTo(0, 0);
      renderDeck();
      Object.keys(trackConfigs).forEach(renderTrack);
    } else {
      document.documentElement.classList.remove('ns-deck-mode');
      sections.forEach((s) => s.classList.remove('is-active-slide'));
      Object.values(trackConfigs).forEach((cfg) => {
        const tr = document.getElementById(cfg.trackId);
        if (tr) tr.style.transform = '';
      });
    }
  }

  syncMode();
  window.addEventListener('resize', syncMode, { passive: true });

  // Wire Prev/Next buttons in Deck Mode
  Object.entries(trackConfigs).forEach(([secId, cfg]) => {
    const prev = document.getElementById(cfg.prevId);
    const next = document.getElementById(cfg.nextId);
    if (prev) {
      prev.addEventListener('click', (e) => {
        if (!isDesktopDeck()) return;
        e.stopImmediatePropagation();
        const total = getVisibleCards(cfg).length;
        cfg.idx = Math.max(0, cfg.idx - 1);
        renderTrack(secId);
      }, true);
    }
    if (next) {
      next.addEventListener('click', (e) => {
        if (!isDesktopDeck()) return;
        e.stopImmediatePropagation();
        const total = getVisibleCards(cfg).length;
        cfg.idx = Math.min(total - 1, cfg.idx + 1);
        renderTrack(secId);
      }, true);
    }
  });

  // Reset publication index when filter changes
  const pubFilterBar = document.getElementById('pubListFilter');
  if (pubFilterBar) {
    pubFilterBar.addEventListener('click', () => {
      if (!isDesktopDeck()) return;
      trackConfigs.publications.idx = 0;
      setTimeout(() => renderTrack('publications'), 30);
    });
  }

  // Intercept anchor links in Deck Mode
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      if (!isDesktopDeck()) return;
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const id = href.slice(1);
      if (sections.some((s) => s.id === id)) {
        e.preventDefault();
        goToSection(id, true);
      }
    });
  });

  // Wheel & Keyboard Navigation in Deck Mode
  let deckLocked = false;
  window.addEventListener('wheel', (e) => {
    if (!isDesktopDeck()) return;
    if (document.body.classList.contains('modal-open')) return;
    if (e.target.closest('#sparc-3d-canvas, #yehez-chatbot-window, iframe, .modal')) return;
    if (Math.abs(e.deltaY) < 8) return;

    e.preventDefault();
    if (deckLocked) return;
    deckLocked = true;
    stepDeck(e.deltaY > 0 ? 1 : -1);
    setTimeout(() => { deckLocked = false; }, 420);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!isDesktopDeck()) return;
    if (document.body.classList.contains('modal-open')) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown') {
      e.preventDefault();
      stepDeck(1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault();
      stepDeck(-1);
    }
  });

  // Mobile fallback scroll sync
  window.addEventListener('scroll', () => {
    if (isDesktopDeck()) return;
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    if (progressBar) progressBar.style.width = `${pct}%`;
  }, { passive: true });
});
