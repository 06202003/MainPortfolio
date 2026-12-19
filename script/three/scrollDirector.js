/**
 * Scroll Director — Clean, Bug-Free GSAP ScrollTrigger Timeline
 * - Native browser scroll (zero wheel-hijack / pin-jitter)
 * - Smooth 3D camera glide from Hero -> S-SPARC (P1->P7) -> Calm field
 * - Single clean pin on S-SPARC (+90% desktop only) with anticipatePin: 1
 * - Top progress bar, section dots, project parallax, & timeline draw
 */

const SPARC_PHASES = [
  'Phase P1–P2: Initial student prompts route heavily to LLM inference.',
  'Phase P3–P5: Semantic cache accumulates; green retrieval paths overtake LLM calls.',
  'Phase P6–P7: Peak reuse — 83.94% of 2,122,873 tokens served without external LLM calls.',
];

export function createScrollDirector(camera) {
  const state = {
    sparcProgress: 0,
    heroOpacity: 1,
    lookTargetX: 0,
    lookTargetY: 0,
    lookTargetZ: 0,
  };

  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const progressBar = document.getElementById('scrollProgressBar');
  const dotLinks = Array.from(document.querySelectorAll('.ns-dot-link'));
  const navLinks = Array.from(document.querySelectorAll('.ns-navbar .nav-link[href^="#"]'));
  const trackedSections = ['home', 'sparc', 'publications', 'peer-review', 'portfolio', 'reach']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function syncNavAndProgress() {
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    if (progressBar) progressBar.style.width = `${pct}%`;

    let currentId = 'home';
    const triggerY = window.scrollY + window.innerHeight * 0.35;
    for (const sec of trackedSections) {
      if (sec.offsetTop <= triggerY) currentId = sec.id;
    }

    dotLinks.forEach((d) => d.classList.toggle('active', d.getAttribute('href') === `#${currentId}`));
    navLinks.forEach((n) => n.classList.toggle('active', n.getAttribute('href') === `#${currentId}`));
  }

  window.addEventListener('scroll', syncNavAndProgress, { passive: true });
  syncNavAndProgress();

  // Smooth anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  if (prefersReducedMotion || typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') {
    return state;
  }

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  const phaseTextEl = document.getElementById('sparc-phase-text');
  const mm = gsap.matchMedia();

  // Desktop (>= 992px): Smooth camera scrub + single clean S-SPARC pin
  mm.add('(min-width: 992px)', () => {
    // 1. Hero -> S-SPARC camera fly-in (unpinned, buttery smooth)
    const heroSec = document.getElementById('home');
    const heroCue = document.getElementById('heroScrollCue');
    if (heroSec) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSec,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.5,
        },
      });
      heroTl.to(camera.position, { z: 9.5, y: 0.4, ease: 'none' }, 0);
      if (heroCue) heroTl.to(heroCue, { opacity: 0, ease: 'none' }, 0);
    }

    // 2. S-SPARC Pinned Stage (+90% viewport, anticipatePin: 1)
    const sparcSec = document.getElementById('sparc');
    if (sparcSec) {
      const sparcTl = gsap.timeline({
        scrollTrigger: {
          trigger: sparcSec,
          start: 'top top+=68',
          end: '+=90%',
          pin: true,
          anticipatePin: 1,
          scrub: 0.5,
          onUpdate: (self) => {
            if (phaseTextEl) {
              const p = self.progress;
              phaseTextEl.textContent = p < 0.33 ? SPARC_PHASES[0] : p < 0.72 ? SPARC_PHASES[1] : SPARC_PHASES[2];
            }
          },
        },
      });
      sparcTl
        .to(camera.position, { x: 22.0, y: 0.2, z: 7.5, duration: 0.25, ease: 'power1.inOut' }, 0)
        .to(state, { lookTargetX: 22.2, lookTargetY: 0, lookTargetZ: -2, heroOpacity: 0.22, duration: 0.25, ease: 'power1.inOut' }, 0)
        .to(state, { sparcProgress: 1, duration: 0.75, ease: 'none' }, 0.2);
    }

    // 3. Return camera to calm distant field as Publications enters
    const pubSec = document.getElementById('publications');
    if (pubSec) {
      gsap.to(camera.position, {
        x: 0,
        y: 1.5,
        z: 20,
        scrollTrigger: {
          trigger: pubSec,
          start: 'top 90%',
          end: 'top 35%',
          scrub: 0.6,
        },
      });
      gsap.to(state, {
        lookTargetX: 0,
        lookTargetY: 0,
        lookTargetZ: 0,
        heroOpacity: 0.45,
        scrollTrigger: {
          trigger: pubSec,
          start: 'top 90%',
          end: 'top 35%',
          scrub: 0.6,
        },
      });
    }
  });

  // 4. Project Thumbnail Parallax & Timeline Draw
  document.querySelectorAll('.ns-proj-thumb img').forEach((img) => {
    gsap.fromTo(
      img,
      { y: -18 },
      {
        y: 18,
        ease: 'none',
        scrollTrigger: {
          trigger: img.closest('.ns-card-small'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
  });

  const timelineLine = document.getElementById('timelineProgress');
  if (timelineLine) {
    gsap.to(timelineLine, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: '.ns-timeline',
        start: 'top 75%',
        end: 'bottom 65%',
        scrub: 0.5,
      },
    });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  return state;
}
