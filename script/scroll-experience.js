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
  // 2. Lightweight Canvas 2D Particle Background (<= 110 particles)
  // =========================================================================
  const bgCanvas = document.getElementById('neural-canvas');
  if (bgCanvas && !prefersReducedMotion) {
    const ctx = bgCanvas.getContext('2d');
    const isMobile = window.innerWidth < 768;
    const COUNT = isMobile ? 48 : 105;
    const MAX_DIST = isMobile ? 95 : 135;
    let w = (bgCanvas.width = window.innerWidth);
    let h = (bgCanvas.height = window.innerHeight);

    const pts = Array.from({ length: COUNT }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1 + Math.random() * 1.4,
    }));

    let scrollOffset = 0;
    window.addEventListener('scroll', () => { scrollOffset = window.scrollY * 0.12; }, { passive: true });
    window.addEventListener('resize', () => {
      w = bgCanvas.width = window.innerWidth;
      h = bgCanvas.height = window.innerHeight;
    }, { passive: true });

    function drawBg() {
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < COUNT; i++) {
          const p = pts[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;

          const py = ((p.y - scrollOffset) % h + h) % h;
          ctx.fillStyle = 'rgba(45, 212, 160, 0.55)';
          ctx.beginPath();
          ctx.arc(p.x, py, p.r, 0, Math.PI * 2);
          ctx.fill();

          for (let j = i + 1; j < COUNT; j++) {
            const q = pts[j];
            const qy = ((q.y - scrollOffset) % h + h) % h;
            const dx = p.x - q.x;
            const dy = py - qy;
            const dist = Math.hypot(dx, dy);
            if (dist < MAX_DIST) {
              ctx.strokeStyle = `rgba(45, 212, 160, ${(1 - dist / MAX_DIST) * 0.22})`;
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(p.x, py);
              ctx.lineTo(q.x, qy);
              ctx.stroke();
            }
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

  // Hero: Title scales to 0.9 + fades, Portrait parallax ~40px
  const heroTitle = document.getElementById('heroTitle');
  const heroImg = document.getElementById('fotoHero');
  const heroCue = document.getElementById('heroScrollCue');
  if (heroTitle) {
    gsap.to(heroTitle, {
      scale: 0.9,
      opacity: 0.2,
      ease: 'none',
      scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (heroImg) {
    gsap.to(heroImg, {
      y: 40,
      ease: 'none',
      scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true },
    });
  }
  if (heroCue) {
    gsap.to(heroCue, {
      opacity: 0,
      scrollTrigger: { trigger: '#home', start: 'top top', end: '35% top', scrub: true },
    });
  }

  // Desktop (>= 1024px) Pinned Experiences
  const mm = gsap.matchMedia();
  const phaseEl = document.getElementById('sparc-phase-text');
  const retEl = document.getElementById('sparc-retrieval-counter');
  const llmEl = document.getElementById('sparc-llm-counter');
  const sessEl = document.getElementById('sparc-session-label');

  const SPARC_STEPS = [
    'Phase P1–P2: Initial student prompts route heavily to LLM inference.',
    'Phase P3–P5: Semantic cache accumulates; green retrieval paths overtake LLM calls.',
    'Phase P6–P7: Peak reuse — 83.94% of 2,122,873 tokens served via Knowledge Base.',
  ];

  mm.add('(min-width: 1024px)', () => {
    // S-SPARC Pinned (180vh scrub, aggregate verified counters: 1,781,845 vs 341,028)
    const sparcSec = document.getElementById('sparc');
    if (sparcSec) {
      ScrollTrigger.create({
        trigger: sparcSec,
        start: 'top top+=68',
        end: '+=150%',
        pin: true,
        anticipatePin: 1,
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          if (phaseEl) {
            phaseEl.textContent = p < 0.33 ? SPARC_STEPS[0] : p < 0.7 ? SPARC_STEPS[1] : SPARC_STEPS[2];
          }
          if (sessEl) {
            const sIdx = Math.min(7, Math.max(1, Math.round(1 + p * 6)));
            sessEl.textContent = `Session P${sIdx} (P1 → P7)`;
          }
          const easeP = 0.15 + 0.85 * p;
          if (retEl) retEl.textContent = `${Math.round(1781845 * easeP).toLocaleString()} tokens (83.94%)`;
          if (llmEl) llmEl.textContent = `${Math.round(341028 * easeP).toLocaleString()} tokens (16.06%)`;
        },
      });
    }

    // Publications Full-Page Horizontal Pinned Track (10 papers -> scroll moves 1 card per step)
    const pubSec = document.getElementById('publications');
    const pubTrack = document.getElementById('pubScroller');
    if (pubSec && pubTrack) {
      const getDist = () => Math.max(0, pubTrack.scrollWidth - pubSec.clientWidth + 64);
      gsap.to(pubTrack, {
        x: () => -getDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: pubSec,
          start: 'top top+=68',
          end: () => `+=${getDist()}`,
          pin: true,
          anticipatePin: 1,
          scrub: 0.7,
          invalidateOnRefresh: true,
        },
      });
    }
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
