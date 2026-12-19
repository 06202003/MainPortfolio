/**
 * Scroll Experience Engine (Lightweight Canvas 2D + GSAP 3.12.5 + Lenis 1.1.13)
 * - Auto-running Chrome T-Rex sprite in navbar
 * - Lightweight Canvas 2D particle field (<= 120 particles, pauses when hidden)
 * - Lenis smooth scroll synced with GSAP ScrollTrigger (pins only >= 1024px)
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

        // Ground line
        tctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
        tctx.fillRect(0, 26, 56, 1);

        // Cactus obstacle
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

        // T-Rex pixel silhouette
        const y = Math.round(12 + dinoY);
        tctx.fillStyle = '#f8fafc';
        tctx.fillRect(8, y, 7, 5);       // head
        tctx.fillRect(10, y + 1, 1, 1);  // eye cutout (dark below)
        tctx.fillStyle = '#07131f';
        tctx.fillRect(10, y + 1, 1, 1);
        tctx.fillStyle = '#f8fafc';
        tctx.fillRect(6, y + 5, 6, 6);   // torso
        tctx.fillRect(4, y + 7, 3, 3);   // tail
        tctx.fillRect(12, y + 6, 2, 2);  // arm
        // Alternating legs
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
  // 2. Stage-Aware Ambient Canvas 2D (No Constellations)
  //    - Hero: slow green-teal aurora + cursor-illuminated dot grid
  //    - S-SPARC: floating token chips shifting amber -> 83.94% green
  //    - Publications / Profile: dimmed calm gradient for reading focus
  //    - Contact (#reach): 100% green chips slowing down (efficient system)
  // =========================================================================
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
      rank: idx / CHIP_COUNT, // 0..1 threshold for green vs amber ratio
      alpha: 0.35 + Math.random() * 0.45,
    }));

    const secSparc = document.getElementById('sparc');
    const secPub = document.getElementById('publications');
    const secReach = document.getElementById('reach');

    function getStageState() {
      const sy = window.scrollY + h * 0.45;
      const sparcTop = secSparc ? secSparc.offsetTop : h;
      const pubTop = secPub ? secPub.offsetTop : h * 2.2;
      const reachTop = secReach ? secReach.offsetTop : document.body.scrollHeight - h * 1.2;

      if (sy < sparcTop) {
        return { stage: 'hero', greenRatio: 0.84, dim: 1.0, speedMul: 1.0 };
      }
      if (sy < pubTop) {
        const p = Math.min(1, Math.max(0, (sy - sparcTop) / Math.max(1, pubTop - sparcTop)));
        return { stage: 'sparc', greenRatio: 0.32 + (0.8394 - 0.32) * p, dim: 1.0, speedMul: 1.0 };
      }
      if (sy < reachTop) {
        return { stage: 'calm', greenRatio: 0.8394, dim: 0.16, speedMul: 0.55 };
      }
      return { stage: 'contact', greenRatio: 1.0, dim: 0.85, speedMul: 0.32 };
    }

    let t = 0;
    function drawBg() {
      if (!document.hidden) {
        t += 0.008;
        ctx.clearRect(0, 0, w, h);
        const st = getStageState();

        // Slow-moving green-teal aurora blobs (prominent in Hero, calm elsewhere)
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

        // Hero: subtle dot grid that shifts with scroll depth & illuminates near cursor
        if (st.stage === 'hero') {
          const pitch = isMobile ? 34 : 28;
          const glowRadius = 190;
          const gridShift = (window.scrollY * 0.25) % pitch;
          for (let gx = pitch / 2; gx < w; gx += pitch) {
            for (let gy = (pitch / 2) - gridShift; gy < h + pitch; gy += pitch) {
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
        }

        // S-SPARC & Contact (plus dimmed in calm): small token chips floating upward
        if (st.stage !== 'hero') {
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
  // 3. Top Scroll Progress Bar & Navbar Active State
  // =========================================================================
  const progressBar = document.getElementById('scrollProgressBar');
  const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
  const trackedSections = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'reach']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function syncNav() {
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    if (progressBar) progressBar.style.width = `${pct}%`;

    let currentId = 'home';
    const triggerY = window.scrollY + window.innerHeight * 0.35;
    for (const sec of trackedSections) {
      if (sec.offsetTop <= triggerY) currentId = sec.id;
    }
    navLinks.forEach((n) => n.classList.toggle('active', n.getAttribute('href') === `#${currentId}`));
  }
  window.addEventListener('scroll', syncNav, { passive: true });
  syncNav();

  // =========================================================================
  // 4. GSAP ScrollTrigger + Lenis Smooth Scroll (Desktop >= 1024px pins)
  // =========================================================================
  if (prefersReducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (typeof window.Lenis !== 'undefined') {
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
          lenis.scrollTo(target, { offset: -70 });
        }
      });
    });
  }

  // Hero -> S-SPARC -> Sections: Smooth Scroll-Driven Motion
  const heroLeft = document.querySelector('#home .col-lg-7');
  const heroImg = document.getElementById('fotoHero');
  const heroCue = document.getElementById('heroScrollCue');
  if (heroLeft) {
    gsap.to(heroLeft, {
      y: -48,
      scale: 0.94,
      opacity: 0.12,
      ease: 'none',
      scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (heroImg) {
    gsap.to(heroImg, {
      y: 55,
      scale: 0.93,
      opacity: 0.35,
      ease: 'none',
      scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (heroCue) {
    gsap.to(heroCue, {
      opacity: 0,
      scrollTrigger: { trigger: '#home', start: 'top top', end: '30% top', scrub: true },
    });
  }

  // Stats strip staggered entrance
  const statsItems = document.querySelectorAll('.ns-stats-strip .ns-stats-row > div');
  if (statsItems.length) {
    gsap.from(statsItems, {
      y: 26,
      opacity: 0,
      duration: 0.5,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: '.ns-stats-strip', start: 'top 90%', once: true },
    });
  }

  // S-SPARC flagship card scrubbed entrance
  const sparcCard = document.getElementById('pub-card-sparc');
  if (sparcCard) {
    gsap.fromTo(
      sparcCard,
      { y: 48, scale: 0.97, opacity: 0.35 },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: '#sparc', start: 'top 92%', end: 'top 28%', scrub: true },
      }
    );
  }

  // Section container entrances (smooth slide-up + fade)
  ['#publications', '#peer-review', '#portfolio', '#qualification', '#reach'].forEach((sel) => {
    const el = document.querySelector(`${sel} .container`);
    if (!el) return;
    gsap.from(el, {
      y: 36,
      opacity: 0,
      duration: 0.55,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: sel, start: 'top 86%', once: true },
    });
  });

  // Desktop (>= 1024px) Pinned 1-Card-Per-Page Horizontal Tracks
  const mm = gsap.matchMedia();

  function initHorizontalShowcase({ sectionId, trackId, cardSelector, indicatorId, prevBtnId, nextBtnId }) {
    const sec = document.getElementById(sectionId);
    const track = document.getElementById(trackId);
    const indicator = indicatorId ? document.getElementById(indicatorId) : null;
    if (!sec || !track) return;

    const getVisibleCount = () => track.querySelectorAll(`${cardSelector}:not(.is-hidden)`).length;
    const getDist = () => Math.max(0, track.scrollWidth - track.clientWidth);

    const updateIndicator = (progress) => {
      if (!indicator) return;
      const total = Math.max(1, getVisibleCount());
      const idx = Math.min(total, Math.max(1, Math.round(progress * (total - 1)) + 1));
      indicator.textContent = `${String(idx).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    };
    updateIndicator(0);

    const tween = gsap.to(track, {
      x: () => -getDist(),
      ease: 'none',
      scrollTrigger: {
        trigger: sec,
        start: 'top top+=68',
        end: () => `+=${Math.max(400, getDist())}`,
        pin: true,
        anticipatePin: 1,
        scrub: 0.6,
        invalidateOnRefresh: true,
        snap: {
          snapTo: (value) => {
            const steps = Math.max(1, getVisibleCount() - 1);
            return Math.round(value * steps) / steps;
          },
          duration: { min: 0.15, max: 0.35 },
          ease: 'power1.inOut',
        },
        onUpdate: (self) => updateIndicator(self.progress),
      },
    });

    const stepBy = (dir) => {
      const st = tween.scrollTrigger;
      if (!st) return;
      const steps = Math.max(1, getVisibleCount() - 1);
      const curIdx = Math.round(st.progress * steps);
      const nextIdx = Math.min(steps, Math.max(0, curIdx + dir));
      const targetY = st.start + (st.end - st.start) * (nextIdx / steps);
      if (lenis) lenis.scrollTo(targetY);
      else window.scrollTo({ top: targetY, behavior: 'smooth' });
    };

    const prevBtn = prevBtnId ? document.getElementById(prevBtnId) : null;
    const nextBtn = nextBtnId ? document.getElementById(nextBtnId) : null;
    if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopImmediatePropagation(); stepBy(-1); }, true);
    if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopImmediatePropagation(); stepBy(1); }, true);
    return tween.scrollTrigger;
  }

  mm.add('(min-width: 1024px)', () => {
    // Store horizontal showcase triggers so wheel stepper can step card-by-card
    const showcaseTriggers = [
      initHorizontalShowcase({
        sectionId: 'publications',
        trackId: 'pubScroller',
        cardSelector: '.ns-pub-showcase-card',
        indicatorId: 'pubPageIndicator',
        prevBtnId: 'pubPrevBtn',
        nextBtnId: 'pubNextBtn',
      }),
      initHorizontalShowcase({
        sectionId: 'peer-review',
        trackId: 'prScroller',
        cardSelector: '.ns-pr-showcase-card',
        indicatorId: 'prPageIndicator',
        prevBtnId: 'prPrevBtn',
        nextBtnId: 'prNextBtn',
      }),
      initHorizontalShowcase({
        sectionId: 'portfolio',
        trackId: 'projScroller',
        cardSelector: '.ns-proj-showcase-card',
        indicatorId: 'projPageIndicator',
        prevBtnId: 'projPrevBtn',
        nextBtnId: 'projNextBtn',
      }),
    ];

    // Full-Page & Card-by-Card Wheel Stepper (Desktop >= 1024px)
    // Eliminates awkward half-way vertical scroll between sections
    const getAllStops = () => {
      const stops = [0];
      const sparcEl = document.getElementById('sparc');
      if (sparcEl) stops.push(Math.max(0, sparcEl.offsetTop - 68));

      const trackDefs = [
        { trackId: 'pubScroller', sel: '.ns-pub-showcase-card' },
        { trackId: 'prScroller', sel: '.ns-pr-showcase-card' },
        { trackId: 'projScroller', sel: '.ns-proj-showcase-card' },
      ];
      showcaseTriggers.forEach((st, idx) => {
        if (!st) return;
        const track = document.getElementById(trackDefs[idx].trackId);
        const count = track ? track.querySelectorAll(`${trackDefs[idx].sel}:not(.is-hidden)`).length : 1;
        const steps = Math.max(1, count - 1);
        for (let i = 0; i <= steps; i++) {
          stops.push(Math.round(st.start + (st.end - st.start) * (i / steps)));
        }
      });

      const qualEl = document.getElementById('qualification');
      const reachEl = document.getElementById('reach');
      if (qualEl) stops.push(Math.max(0, qualEl.offsetTop - 68));
      if (reachEl) stops.push(Math.max(0, reachEl.offsetTop - 68));
      return stops;
    };

    let isStepping = false;
    window.addEventListener('wheel', (e) => {
      if (document.body.classList.contains('modal-open')) return;
      if (e.target.closest('#sparc-3d-canvas, #yehez-chatbot-window, iframe, .modal')) return;
      if (Math.abs(e.deltaY) < 8) return;

      const y = window.scrollY;
      const qualEl = document.getElementById('qualification');
      const reachEl = document.getElementById('reach');
      const qualTop = qualEl ? qualEl.offsetTop - 68 : Infinity;
      const reachTop = reachEl ? reachEl.offsetTop - 68 : Infinity;

      // Allow free scroll inside taller #qualification timeline until hitting its edges
      if (y > qualTop + 24 && y < reachTop - 24) {
        return;
      }

      e.preventDefault();
      if (isStepping) return;

      const stops = getAllStops();
      const dir = e.deltaY > 0 ? 1 : -1;
      let targetY = null;

      if (dir > 0) {
        targetY = stops.find((s) => s > y + 24);
      } else {
        for (let i = stops.length - 1; i >= 0; i--) {
          if (stops[i] < y - 24) {
            targetY = stops[i];
            break;
          }
        }
      }

      if (typeof targetY !== 'number') return;
      isStepping = true;
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 0.62, lock: true });
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      setTimeout(() => { isStepping = false; }, 520);
    }, { passive: false });
  });

  // Profile Timeline: vertical line draws as you scroll (scrub)
  const timelineProgress = document.getElementById('timelineProgress');
  const timelineWrap = document.querySelector('#qualification .ns-timeline');
  if (timelineProgress && timelineWrap) {
    gsap.fromTo(
      timelineProgress,
      { scaleY: 0, transformOrigin: 'top center' },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: timelineWrap,
          start: 'top 75%',
          end: 'bottom 65%',
          scrub: true,
        },
      }
    );
  }

  // Selected Projects: subtle +-30px vertical parallax on thumbnails
  document.querySelectorAll('#portfolio .ns-proj-thumb img').forEach((img) => {
    gsap.fromTo(
      img,
      { y: -22 },
      {
        y: 22,
        ease: 'none',
        scrollTrigger: {
          trigger: img.closest('.ns-card-small') || img,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  // Section headings reveal (slide-up 24px + fade <= 600ms)
  document.querySelectorAll('.ns-section-title').forEach((heading) => {
    gsap.from(heading, {
      y: 24,
      opacity: 0,
      duration: 0.52,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
    });
  });

  // Refresh ScrollTrigger when publications filter changes visible card count
  const pubFilterBar = document.getElementById('pubListFilter');
  if (pubFilterBar) {
    pubFilterBar.addEventListener('click', () => {
      setTimeout(() => ScrollTrigger.refresh(), 60);
    });
  }

  // Refresh ScrollTrigger after all images finish loading
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
});
