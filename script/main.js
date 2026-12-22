/**
 * Main Portfolio Application Script (Zero jQuery, ES6+)
 * Handles: Publications list filter, Count-up stats, GSAP motion reveals,
 * Magnetic buttons, Card tilt, Poster PDF modal lazy-load, Contact form, & YZ.AI CTA.
 */

document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Publications Horizontal Showcase Filter (All / Journals / Conferences)
  const pubFilterBar = document.getElementById('pubListFilter');
  const pubList = document.getElementById('pubScroller');
  if (pubFilterBar && pubList) {
    const btns = pubFilterBar.querySelectorAll('.ns-filter-btn');
    const rows = pubList.querySelectorAll('.ns-pub-showcase-card');
    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        btns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const filter = btn.getAttribute('data-filter');
        rows.forEach((row) => {
          const cats = (row.getAttribute('data-cat') || '').split(/\s+/);
          row.classList.toggle('is-hidden', filter !== 'all' && !cats.includes(filter));
        });
        pubList.scrollTo({ left: 0, behavior: 'smooth' });
      });
    });
  }

  // 1a. Horizontal Scroller Prev/Next Buttons
  function bindScroller(scrollerId, prevId, nextId) {
    const scroller = document.getElementById(scrollerId);
    const prevBtn = document.getElementById(prevId);
    const nextBtn = document.getElementById(nextId);
    if (!scroller) return;
    const step = () => Math.min(scroller.clientWidth * 0.82, 740);
    if (prevBtn) prevBtn.addEventListener('click', () => scroller.scrollBy({ left: -step(), behavior: 'smooth' }));
    if (nextBtn) nextBtn.addEventListener('click', () => scroller.scrollBy({ left: step(), behavior: 'smooth' }));
  }
  bindScroller('pubScroller', 'pubPrevBtn', 'pubNextBtn');
  bindScroller('prScroller', 'prPrevBtn', 'prNextBtn');
  bindScroller('projScroller', 'projPrevBtn', 'projNextBtn');

  // 1a-ii. Auto-Running T-Rex Brand Animation (chrome://dino inspired)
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

  // 1b. S-SPARC Media Tabs (3D Flow / Video / Chart / Poster)
  const sparcTabBar = document.getElementById('sparcTabBar');
  if (sparcTabBar) {
    const tabBtns = sparcTabBar.querySelectorAll('[data-sparc-tab]');
    const panes = document.querySelectorAll('#sparc-viz-anchor .sparc-pane');
    tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.getAttribute('data-sparc-tab');
        panes.forEach((p) => p.classList.toggle('d-none', p.id !== `sparc-tab-${target}`));
      });
    });
  }

  // 1c. Global Image onerror Fallback (never show broken image icons)
  document.querySelectorAll('img').forEach((img) => {
    img.addEventListener('error', () => {
      img.style.display = 'none';
      const parent = img.parentElement;
      if (parent && !parent.querySelector('.ns-img-fallback')) {
        const span = document.createElement('span');
        span.className = 'ns-img-fallback font-mono small fw-bold text-dark';
        span.textContent = (img.alt || 'YZ').slice(0, 3).toUpperCase();
        parent.appendChild(span);
      }
    }, { once: true });
  });

  // 2a. Hero Graduation Photo Cycler
  const heroPhotoEl = document.getElementById('fotoHero');
  if (heroPhotoEl && !prefersReducedMotion) {
    const wisudaPhotos = [
      'img/wisuda/wisuda-s2-master-studio.webp',
      'img/wisuda/wisuda-s2-ceremony.webp',
      'img/wisuda/wisuda-s1-cumlaude.webp',
    ];
    let wIdx = 0;
    heroPhotoEl.style.transition = 'opacity 0.45s ease';
    setInterval(() => {
      if (document.hidden) return;
      wIdx = (wIdx + 1) % wisudaPhotos.length;
      const nextSrc = wisudaPhotos[wIdx];
      const pre = new Image();
      pre.onload = () => {
        heroPhotoEl.style.opacity = '0.25';
        setTimeout(() => {
          heroPhotoEl.src = nextSrc;
          heroPhotoEl.style.opacity = '1';
        }, 280);
      };
      pre.src = nextSrc;
    }, 4500);
  }

  // 2. Hero Typewriter
  const roleEl = document.getElementById('heroTypewriter');
  if (roleEl && !prefersReducedMotion) {
    const roles = [
      'AI Engineer & LLM Researcher',
      'Master of Computer Science (GPA 4.00)',
      'AIREA 2026 Merit Award Winner (Hong Kong)',
      'Verified Nature & Springer Reviewer',
      'Technical Lead @ Royal Medicalink Pharmalab',
    ];
    let rIdx = 0;
    let cIdx = roles[0].length;
    let deleting = true;

    const tick = () => {
      const current = roles[rIdx];
      if (deleting) {
        cIdx--;
        roleEl.textContent = current.slice(0, cIdx);
        if (cIdx <= 0) {
          deleting = false;
          rIdx = (rIdx + 1) % roles.length;
          setTimeout(tick, 350);
          return;
        }
        setTimeout(tick, 30);
      } else {
        cIdx++;
        roleEl.textContent = current.slice(0, cIdx);
        if (cIdx >= current.length) {
          deleting = true;
          setTimeout(tick, 2200);
          return;
        }
        setTimeout(tick, 55);
      }
    };
    setTimeout(tick, 2000);
  }

  // 3. Stats Strip Count-Up Animation
  const countEls = document.querySelectorAll('.ns-countup');
  if (countEls.length && !prefersReducedMotion && 'IntersectionObserver' in window) {
    const countObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseFloat(el.getAttribute('data-target') || '0');
          const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
          const duration = 550;
          const start = performance.now();

          function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = (target * eased).toFixed(decimals);
            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              el.textContent = target.toFixed(decimals);
            }
          }
          requestAnimationFrame(step);
          obs.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    countEls.forEach((el) => countObserver.observe(el));
  }

  // 4. GSAP Reveal-on-Scroll (only when not in 100dvh Deck Mode)
  if (!prefersReducedMotion && !document.documentElement.classList.contains('ns-deck-mode') && typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    window.gsap.registerPlugin(window.ScrollTrigger);
    document.querySelectorAll('.ns-section .ns-card-large, .ns-section .ns-card-small, .ns-timeline-item').forEach((el) => {
      window.gsap.from(el, {
        y: 24,
        opacity: 0,
        duration: 0.5,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 88%',
          once: true,
        },
      });
    });
  }

  // 5. Magnetic Hover on Primary Buttons & Subtle Tilt on Project Cards
  if (!prefersReducedMotion && window.innerWidth >= 992) {
    document.querySelectorAll('.ns-magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.18;
        btn.style.transform = `translate(${x}px, ${y}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });

    document.querySelectorAll('.ns-tilt-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const rx = ((r.height / 2 - (e.clientY - r.top)) / (r.height / 2)) * 3.5;
        const ry = ((e.clientX - r.left - r.width / 2) / (r.width / 2)) * 3.5;
        card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }

  // 6. Lazy-Load & Switch Documents inside #modalPosterPdf
  window.switchSparcDoc = function (docType) {
    const pdfFrame = document.getElementById('posterPdfFrame');
    const certWrap = document.getElementById('posterCertFrame');
    const certImg = document.getElementById('sparcCertImg');
    const titleEl = document.getElementById('sparcModalTitle');
    const switcher = document.getElementById('sparcDocSwitcher');

    if (switcher) {
      switcher.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    }

    if (docType === 'airea-cert' || docType === 'impact-cert' || docType === 'cert') {
      if (pdfFrame) pdfFrame.classList.add('d-none');
      if (certWrap) certWrap.classList.remove('d-none');
      const isImpact = docType === 'impact-cert' || docType === 'cert';
      if (certImg) {
        certImg.src = isImpact
          ? 'img/SL Yehezkiel David Setiawan_page-0001.jpg'
          : 'img/S2-4130-e-cert-2nd_AIREA_Competition_2026 (1)_page-0001.jpg';
      }
      if (titleEl) titleEl.textContent = isImpact ? 'Impact-Edu 2026 Certificate' : 'AIREA 2026 Merit Award Certificate';
    } else {
      if (certWrap) certWrap.classList.add('d-none');
      if (pdfFrame) {
        pdfFrame.classList.remove('d-none');
        pdfFrame.src = docType === 'deck' || docType === 'pitch'
          ? 'data/S-SPARC Pitch Deck.pdf'
          : 'data/S-SPARC_IMPACT_EDU.pdf';
      }
      if (titleEl) {
        titleEl.textContent = docType === 'deck' || docType === 'pitch'
          ? 'S-SPARC Pitch Deck'
          : 'S-SPARC Research Poster';
      }
    }
  };

  const posterModal = document.getElementById('modalPosterPdf');
  if (posterModal) {
    posterModal.addEventListener('show.bs.modal', (event) => {
      const trigger = event.relatedTarget;
      const docType = trigger ? trigger.getAttribute('data-sparc-doc') : 'poster';
      window.switchSparcDoc(docType || 'poster');
    });
    posterModal.addEventListener('hidden.bs.modal', () => {
      const pdfFrame = document.getElementById('posterPdfFrame');
      if (pdfFrame) pdfFrame.src = '';
    });
  }

  // 7. Ask YZ.AI about S-SPARC CTA
  const askSparcBtn = document.getElementById('btn-ask-sparc-ai');
  if (askSparcBtn) {
    askSparcBtn.addEventListener('click', () => {
      if (typeof window.askYZAI === 'function') {
        window.askYZAI('Tell me more about the S-SPARC research.');
      } else {
        const launcher = document.getElementById('yehez-chatbot-launcher');
        if (launcher) launcher.click();
      }
    });
  }

  // 8. Contact Form Async Submit Handler
  const scriptURL = 'https://script.google.com/macros/s/AKfycbzQfsD0exjJzspn8oFDqwOJ8WAczFy5T06iq1G7GEMmOto-KUie3GpeAnJUVe6USAog0A/exec';
  const contactForm = document.forms['NewPort'];
  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = document.getElementById('contact-button');
      const statusEl = document.getElementById('contactFormStatus');
      const originalHtml = submitBtn ? submitBtn.innerHTML : '';

      if (statusEl) {
        statusEl.className = 'small mb-3 d-none';
        statusEl.textContent = '';
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2" aria-hidden="true"></i> Sending...';
      }

      try {
        const formData = new FormData(contactForm);
        const payload = {
          email: formData.get('email') || '',
          name: formData.get('name') || '',
          country: formData.get('country') || '',
          message: formData.get('message') || ''
        };

        const [googleResult, telegramResult] = await Promise.allSettled([
          fetch(scriptURL, { method: 'POST', body: formData }),
          fetch('/.netlify/functions/contact', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
        ]);

        const googleOk = googleResult.status === 'fulfilled' && googleResult.value.ok;
        const telegramOk = telegramResult.status === 'fulfilled' && telegramResult.value.ok;
        if (!googleOk && !telegramOk) throw new Error('Both endpoints failed');

        contactForm.reset();
        const thxEl = document.getElementById('contact-thx');
        if (thxEl && typeof window.bootstrap !== 'undefined') {
          new window.bootstrap.Modal(thxEl).show();
        }
      } catch (err) {
        if (statusEl) {
          statusEl.className = 'small mb-3 text-danger';
          statusEl.textContent = 'Failed to send message. Please try again or reach out via WhatsApp.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHtml;
        }
      }
    });
  }

  // 9. Clean Tab Title on Visibility Change
  document.addEventListener('visibilitychange', () => {
    document.title = document.hidden
      ? 'Yehezkiel David Setiawan | AI Portfolio'
      : 'Yehezkiel David Setiawan | AI Engineer & LLM Researcher';
  });
});
