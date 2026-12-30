/**
 * Portfolio Jason Caballero — Obsidian Dossier (Dirección 1: Arquitectura Viva)
 * Vanilla JavaScript modular, accesible y optimizado a 60 FPS para Firefox, Chrome y Safari.
 */
(() => {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopStackQuery = window.matchMedia('(min-width: 1024px)');

  /* ── 0. Embedded Static Runtime i18n Reader (0 network fetches) ───────── */
  const DEFAULT_I18N = {
    locale: 'es',
    clockLocale: 'es-SV',
    projects: {
      showing: 'Mostrando',
      of: 'de',
      singular: 'proyecto',
      plural: 'proyectos',
    },
    capabilities: {
      shortNames: [
        'Vista general',
        'Seguridad',
        'Persistencia',
        'Cómputo',
        'Conectividad',
        'Embebidos',
      ],
      announcements: [
        'Capacidades técnicas — vista general',
        'Capa 01 de 05: Red Team y defensa',
        'Capa 02 de 05: Bases de datos',
        'Capa 03 de 05: Servidores y virtualización',
        'Capa 04 de 05: Telecomunicaciones y redes',
        'Capa 05 de 05: Desarrollo, hardware e IoT',
      ],
    },
    awards: {
      hiResPrefix: 'Ver en alta resolución:',
    },
    diplomas: [
      {
        src: 'img/primer.webp',
        width: 1600,
        height: 1236,
        alt: 'Diploma oficial de Primer Lugar en Desarrollo de Software — FLIA UGB 2026',
        meta: 'Junio 2026 — FLIA UGB',
        title: 'Primer Lugar en Desarrollo de Software — FLIA UGB 2026',
      },
      {
        src: 'img/coninfo.webp',
        width: 1600,
        height: 1236,
        alt: 'Diploma oficial de Tercer Lugar Nacional — CONINFO 2026 (ASPROC)',
        meta: 'Octubre 2026 — Congreso Nacional CONINFO (ASPROC)',
        title: 'Tercer Lugar Nacional — CONINFO 2026',
      },
      {
        src: 'img/secon.webp',
        width: 1600,
        height: 1145,
        alt: 'Diploma oficial de Segundo Lugar en Automatización y Robótica — FLIA UGB 2025',
        meta: 'Diciembre 2025 — FLIA UGB',
        title: 'Segundo Lugar en Automatización y Robótica — FLIA UGB 2025',
      },
      {
        src: 'img/tercero.webp',
        width: 1600,
        height: 1117,
        alt: 'Diploma oficial de Tercer Lugar en Automatización y Robótica — FLIA UGB 2025',
        meta: 'Diciembre 2025 — FLIA UGB',
        title: 'Tercer Lugar en Automatización y Robótica — FLIA UGB 2025',
      },
    ],
    form: {
      sendingBtn: 'Enviando…',
      sendingStatus: 'Enviando mensaje…',
      successStatus: 'Mensaje enviado. Te responderé pronto.',
      errorStatus: 'No se pudo enviar el mensaje. Inténtalo nuevamente o escribe a jasonadonayv@gmail.com.',
      offlineStatus: 'Sin conexión al servidor de correo. Escribe directamente a jasonadonayv@gmail.com.',
    },
  };

  function readRuntimeI18n() {
    const node = document.getElementById('i18n-runtime');
    if (!node || !node.textContent) return DEFAULT_I18N;
    try {
      const parsed = JSON.parse(node.textContent);
      return {
        locale: parsed.locale || DEFAULT_I18N.locale,
        clockLocale: parsed.clockLocale || DEFAULT_I18N.clockLocale,
        projects: { ...DEFAULT_I18N.projects, ...(parsed.projects || {}) },
        capabilities: {
          shortNames: Array.isArray(parsed.capabilities?.shortNames)
            ? parsed.capabilities.shortNames
            : DEFAULT_I18N.capabilities.shortNames,
          announcements: Array.isArray(parsed.capabilities?.announcements)
            ? parsed.capabilities.announcements
            : DEFAULT_I18N.capabilities.announcements,
        },
        awards: { ...DEFAULT_I18N.awards, ...(parsed.awards || {}) },
        diplomas: Array.isArray(parsed.diplomas) && parsed.diplomas.length
          ? parsed.diplomas
          : DEFAULT_I18N.diplomas,
        form: { ...DEFAULT_I18N.form, ...(parsed.form || {}) },
      };
    } catch {
      return DEFAULT_I18N;
    }
  }

  let I18N = DEFAULT_I18N;

  /* ── 1. Top-Layer Exit Support Detection (Modern Web Guidance) ────────── */
  let cachedDisplayTransition;
  function canTransitionDisplay() {
    if (cachedDisplayTransition !== undefined) return cachedDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    cachedDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return cachedDisplayTransition;
  }

  function supportsTopLayerExit() {
    return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay());
  }

  async function closeAnimatedDialog(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((resolve) => setTimeout(resolve, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  /* ── 2. Mobile Navigation Drawer (<dialog> + CSS Scroll Snap) ─────────── */
  function initMobileDrawer() {
    const drawer = document.getElementById('mobile-drawer');
    const openBtn = document.getElementById('drawer-open');
    const closeBtn = document.getElementById('drawer-close');
    if (!drawer || !openBtn || !closeBtn) return;

    const scroller = drawer.querySelector('.nav-drawer-scroller');
    const sheet = drawer.querySelector('.nav-drawer-sheet');
    if (!scroller || !sheet) return;

    async function openDrawer() {
      if (drawer.open) return;
      drawer.showModal();
      if (!CSS.supports('scroll-initial-target', 'nearest')) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      scroller.scrollTo({ left: 0, behavior: 'auto' });
    }

    function closeDrawer() {
      if (!drawer.open) return;
      scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
    }

    if (!CSS.supports('animation-timeline: scroll()')) {
      scroller.addEventListener('scroll', () => {
        const w = sheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / w));
        drawer.style.setProperty('--drawer-backdrop', String(ratio));
      }, { passive: true });
    }

    const visibleThreshold = 1 / Math.max(window.innerWidth, 320);
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && drawer.open) {
          drawer.close();
          openBtn.setAttribute('aria-expanded', 'false');
        } else if (entry.intersectionRatio >= 0.99 && drawer.open) {
          openBtn.setAttribute('aria-expanded', 'true');
        }
      },
      { root: drawer, threshold: [visibleThreshold, 0.99] }
    );
    observer.observe(sheet);

    openBtn.addEventListener('click', openDrawer);
    closeBtn.addEventListener('click', closeDrawer);

    drawer.addEventListener('click', (event) => {
      if (!sheet.contains(event.target)) closeDrawer();
    });

    drawer.addEventListener('cancel', (event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    });

    drawer.addEventListener('close', () => {
      openBtn.setAttribute('aria-expanded', 'false');
    });

    drawer.querySelectorAll('.drawer-link').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.close();
      });
    });
  }

  /* ── 2b. Floating Header Scroll State (IntersectionObserver, 0 scroll polling) */
  function initFloatingHeader() {
    const header = document.getElementById('site-header');
    const sentinel = document.getElementById('header-sentinel');
    if (!header || !sentinel) return;

    const io = new IntersectionObserver(
      (entries) => {
        const atTop = Boolean(entries[0]?.isIntersecting);
        header.classList.toggle('is-scrolled', !atTop);
      },
      { threshold: 0 }
    );
    io.observe(sentinel);
  }

  /* ── 3. Desktop Nav Active Section via IntersectionObserver ───────────── */
  function initScrollSpy() {
    const navLinks = Array.from(document.querySelectorAll('header nav a[data-nav]'));
    if (!navLinks.length) return;

    const map = new Map(navLinks.map((a) => [a.dataset.nav, a]));
    const sections = Array.from(map.keys())
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    function setActive(id) {
      navLinks.forEach((a) => {
        if (a.dataset.nav === id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    const visibleSet = new Set();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) visibleSet.add(e.target);
          else visibleSet.delete(e.target);
        });
        if (!visibleSet.size) return;
        const ranked = Array.from(visibleSet).sort(
          (a, b) => Math.abs(a.getBoundingClientRect().top) - Math.abs(b.getBoundingClientRect().top)
        );
        setActive(ranked[0].id);
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.01, 0.1, 0.35] }
    );

    sections.forEach((sec) => io.observe(sec));
  }

  /* ── 4. Editorial Scroll-Linked Text Reveal (Spade inspired) ──────────── */
  function initScrollManifesto() {
    const el = document.getElementById('scroll-manifesto');
    if (!el) return;

    const accentSet = new Set(
      (el.dataset.accentWords || '')
        .split(',')
        .map((w) => w.trim().toLowerCase())
        .filter(Boolean)
    );

    const rawText = (el.textContent || '').trim().replace(/\s+/g, ' ');
    if (!rawText) return;

    const tokens = rawText.split(' ');
    const frag = document.createDocumentFragment();
    const wordSpans = [];

    tokens.forEach((word, index) => {
      const span = document.createElement('span');
      span.className = 'reveal-word';
      span.textContent = word;
      const clean = word.toLowerCase().replace(/[^a-záéíóúñ0-9]/gi, '');
      if (accentSet.has(clean)) {
        span.dataset.accent = 'true';
      }
      frag.appendChild(span);
      wordSpans.push(span);
      if (index < tokens.length - 1) {
        frag.appendChild(document.createTextNode(' '));
      }
    });

    el.textContent = '';
    el.appendChild(frag);

    let isObserving = false;
    let scheduled = false;

    function renderStatic() {
      wordSpans.forEach((span) => {
        span.style.opacity = '1';
        if (span.dataset.accent) span.classList.add('is-accent-active');
      });
    }

    function updateReveal() {
      scheduled = false;
      if (reducedMotionQuery.matches) {
        renderStatic();
        return;
      }

      // Single DOM read before batched writes
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startY = vh * 0.88;
      const endY = vh * 0.30;
      const progress = Math.max(0, Math.min(1, (startY - rect.top) / Math.max(1, startY - endY)));

      const count = wordSpans.length;
      for (let i = 0; i < count; i++) {
        const wordStart = (i / count) * 0.78;
        const wordEnd = wordStart + 0.22;
        const local = Math.max(0, Math.min(1, (progress - wordStart) / (wordEnd - wordStart)));
        const opacity = 0.22 + local * 0.78;
        const span = wordSpans[i];
        span.style.opacity = opacity.toFixed(3);
        if (span.dataset.accent) {
          span.classList.toggle('is-accent-active', local > 0.72);
        }
      }
    }

    function scheduleUpdate() {
      if (scheduled || !isObserving) return;
      scheduled = true;
      requestAnimationFrame(updateReveal);
    }

    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        if (visible && !isObserving) {
          isObserving = true;
          window.addEventListener('scroll', scheduleUpdate, { passive: true });
          window.addEventListener('resize', scheduleUpdate, { passive: true });
          scheduleUpdate();
        } else if (!visible && isObserving) {
          isObserving = false;
          window.removeEventListener('scroll', scheduleUpdate);
          window.removeEventListener('resize', scheduleUpdate);
        }
      },
      { rootMargin: '120px 0px 120px 0px' }
    );
    io.observe(el);

    reducedMotionQuery.addEventListener('change', () => {
      if (reducedMotionQuery.matches) renderStatic();
      else updateReveal();
    });

    if (reducedMotionQuery.matches) renderStatic();
    else updateReveal();
  }

  /* ── 5. Project Category Filter (WAAPI FLIP + Keyboard + Scroll Fades) ── */
  function initProjectFilters() {
    const rail = document.getElementById('projects-filter-rail');
    const scroller = document.getElementById('projects-filter-scroller');
    const grid = document.getElementById('projects-grid');
    const buttons = Array.from(document.querySelectorAll('.project-filter-btn'));
    const cards = Array.from(document.querySelectorAll('.project-card'));
    const status = document.getElementById('projects-live-status');
    const visibleCountEl = document.getElementById('projects-visible-count');
    if (!buttons.length || !cards.length) return;

    const cardAnimations = new WeakMap();
    let currentCategory = buttons.find((btn) => btn.getAttribute('aria-pressed') === 'true')?.dataset.filter || 'all';
    if (grid) {
      grid.dataset.activeFilter = currentCategory;
    }

    function applyFilter(category, { instant = false } = {}) {
      const nextBtn = buttons.find((btn) => btn.dataset.filter === category) || buttons[0];
      if (!nextBtn) return;

      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn === nextBtn));
      });

      if (typeof nextBtn.scrollIntoView === 'function') {
        try {
          nextBtn.scrollIntoView({
            behavior: instant || reducedMotionQuery.matches ? 'instant' : 'smooth',
            block: 'nearest',
            inline: 'nearest',
            container: 'nearest',
          });
        } catch {
          nextBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }

      if (category === currentCategory) return;
      currentCategory = category;

      const canFlip = !instant && !reducedMotionQuery.matches && typeof Element.prototype.animate === 'function';
      const beforeRects = new Map();

      if (canFlip) {
        cards.forEach((card) => {
          const running = cardAnimations.get(card);
          if (running) {
            running.cancel();
            cardAnimations.delete(card);
          }
          if (!card.hidden) {
            beforeRects.set(card, card.getBoundingClientRect());
          }
        });
      }

      if (grid) {
        grid.dataset.activeFilter = category;
      }

      let visibleCount = 0;
      cards.forEach((card) => {
        const cats = (card.dataset.categories || '').split(/\s+/);
        const match = category === 'all' || cats.includes(category);
        card.hidden = !match;
        if (match) visibleCount += 1;
      });

      if (visibleCountEl) {
        visibleCountEl.textContent = String(visibleCount);
      }

      if (canFlip) {
        const afterRects = new Map();
        cards.forEach((card) => {
          if (!card.hidden) {
            afterRects.set(card, card.getBoundingClientRect());
          }
        });

        let enterIndex = 0;
        afterRects.forEach((after, card) => {
          const before = beforeRects.get(card);
          if (before) {
            const dx = before.left - after.left;
            const dy = before.top - after.top;
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
              const anim = card.animate(
                [
                  { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)` },
                  { transform: 'translate3d(0, 0, 0)' },
                ],
                { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
              );
              cardAnimations.set(card, anim);
            }
          } else {
            const delay = Math.min(enterIndex * 30, 90);
            enterIndex += 1;
            const anim = card.animate(
              [
                { opacity: 0, transform: 'translate3d(0, 10px, 0) scale(0.98)' },
                { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
              ],
              { duration: 220, delay, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' }
            );
            cardAnimations.set(card, anim);
          }
        });
      }

      if (status) {
        const noun = visibleCount === 1 ? I18N.projects.singular : I18N.projects.plural;
        status.textContent = `${I18N.projects.showing} ${visibleCount} ${I18N.projects.of} ${cards.length} ${noun}.`;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
    });

    if (rail) {
      rail.addEventListener('keydown', (event) => {
        const currentIndex = buttons.indexOf(document.activeElement);
        if (currentIndex === -1) return;

        let targetIndex = -1;
        if (event.key === 'ArrowRight') targetIndex = (currentIndex + 1) % buttons.length;
        else if (event.key === 'ArrowLeft') targetIndex = (currentIndex - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home') targetIndex = 0;
        else if (event.key === 'End') targetIndex = buttons.length - 1;

        if (targetIndex !== -1) {
          event.preventDefault();
          const target = buttons[targetIndex];
          if (typeof target.focus === 'function') target.focus();
          applyFilter(target.dataset.filter || 'all', { instant: true });
        }
      });
    }

    // Fallback scrollability edge fades when CSS scroll-driven animation-timeline is unavailable
    if (
      scroller &&
      typeof IntersectionObserver !== 'undefined' &&
      !window.CSS?.supports?.('animation-timeline', 'scroll(self inline)')
    ) {
      const firstBtn = buttons[0];
      const lastBtn = buttons[buttons.length - 1];
      if (firstBtn && lastBtn) {
        const fadeObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const cls = entry.target === firstBtn ? 'more-start' : 'more-end';
              scroller.classList.toggle(cls, entry.intersectionRatio < 1);
            }
          },
          { root: scroller, threshold: 1, rootMargin: '1px' }
        );
        fadeObserver.observe(firstBtn);
        fadeObserver.observe(lastBtn);
      }
    }
  }

  /* ── 5b. Projects Live Canvas PCB Network (Exact main PCB engine, scoped to #proyectos) */
  function initProjectsPCB() {
    const section = document.getElementById('proyectos');
    const canvas = document.getElementById('projects-pcb-canvas');
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const RED = 'rgba(220,38,38,';
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let isVisible = false;
    let rafId = 0;

    function randRange(a, b) {
      return a + Math.random() * (b - a);
    }

    function initPCB() {
      nodes = [];
      const count = Math.floor((width * height) / 18000);
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: randRange(0, width),
          y: randRange(0, height),
          r: randRange(0.5, 2.2),
          vx: randRange(-0.15, 0.15),
          vy: randRange(-0.15, 0.15),
          pulse: Math.random() * Math.PI * 2,
          pulseSpeed: randRange(0.005, 0.015),
        });
      }
    }

    function resize() {
      const nextW = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
      const nextH = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const widthChanged = Math.abs(nextW - width) > 2;
      if (!widthChanged && Math.abs(nextH - height) <= 2 && nextDpr === dpr) return;

      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (widthChanged || !nodes.length) initPCB();
      drawPCB(false);
    }

    function drawPCB(advance) {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      // Respect prefers-reduced-motion with gentle slowed drift instead of freezing (matching globe.js)
      const motionScale = reducedMotionQuery.matches ? 0.5 : 1;

      if (advance) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx * motionScale;
          n.y += n.vy * motionScale;
          n.pulse += n.pulseSpeed * motionScale;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;
        }
      }

      const maxPx = Math.min(width, height) * 0.18;
      const maxPxSq = maxPx * maxPx;

      // Circuit traces (dynamic L-shaped PCB routing identical to main)
      ctx.lineWidth = 0.6;
      for (let a = 0; a < nodes.length; a++) {
        const na = nodes[a];
        for (let b = a + 1; b < nodes.length; b++) {
          const nb = nodes[b];
          const dx = na.x - nb.x;
          const dy = na.y - nb.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < maxPxSq) {
            const alpha = (1 - d2 / maxPxSq) * 0.22;
            ctx.beginPath();
            ctx.moveTo(na.x, na.y);
            if (Math.random() > 0.5) {
              ctx.lineTo(na.x, nb.y);
            } else {
              ctx.lineTo(nb.x, na.y);
            }
            ctx.lineTo(nb.x, nb.y);
            ctx.strokeStyle = `${RED}${alpha})`;
            ctx.stroke();
          }
        }
      }

      // Nodes (pulsing solder points + outer ring pulse)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const glow = 0.5 + 0.5 * Math.sin(n.pulse);
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * (1 + 0.3 * glow), 0, Math.PI * 2);
        ctx.fillStyle = `${RED}${0.3 + 0.5 * glow})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 3 * glow, 0, Math.PI * 2);
        ctx.strokeStyle = `${RED}${0.08 * glow})`;
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }

    function loop() {
      if (!isVisible || document.hidden) {
        rafId = 0;
        return;
      }
      drawPCB(true);
      rafId = requestAnimationFrame(loop);
    }

    function syncRunState() {
      if (isVisible && !document.hidden) {
        if (!rafId) rafId = requestAnimationFrame(loop);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        syncRunState();
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0.01 }
    );
    io.observe(section);

    document.addEventListener('visibilitychange', syncRunState);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    const initialRect = section.getBoundingClientRect();
    isVisible = initialRect.bottom > -120 && initialRect.top < (window.innerHeight || 900) + 120;
    resize();
    syncRunState();
  }

  /* ── 6. Capabilities Slide-Timeline & Isometric 3D Stack (Griffin) ─────── */
  function initCapabilitiesTimeline() {
    const timeline = document.getElementById('stack-timeline');
    const stage = document.getElementById('stack-stage');
    if (!timeline || !stage) return;

    const steps = Array.from(timeline.querySelectorAll('[data-stack-step]'));
    const triggers = Array.from(timeline.querySelectorAll('.stack-jump-btn'));
    const plates = Array.from(stage.querySelectorAll('[data-stack-plate]'));
    const railFill = document.getElementById('cap-rail-fill');
    const mobileProgressFill = document.getElementById('cap-mobile-progress');
    const mobileStepCode = document.getElementById('cap-mobile-step-code');
    const mobileStepLabel = document.getElementById('cap-mobile-step-label');
    const stackCounter = document.getElementById('stack-counter');
    const liveStatus = document.getElementById('capabilities-live-status');
    const isoCanvas = document.getElementById('cap-iso-canvas');

    if (steps.length !== 5 || plates.length !== 5) return;

    const supportsScrollTimeline = Boolean(
      window.CSS?.supports?.('(animation-timeline: view()) and (animation-range: contain 0% contain 100%) and (view-timeline: --t block)')
    );
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    const STEP_LABELS = [
      '00 / 05',
      '01 / 05',
      '02 / 05',
      '03 / 05',
      '04 / 05',
      '05 / 05',
    ];

    const STEP_SHORT_NAMES = I18N.capabilities.shortNames;
    const STEP_ANNOUNCEMENTS = I18N.capabilities.announcements;

    // Exact midpoint of each calm reading plateau + smooth mid-transition handoff thresholds
    const JUMP_PROGRESS = [0.02, 0.24, 0.43, 0.62, 0.81, 0.96];
    const STEP_THRESHOLDS = [0.145, 0.335, 0.525, 0.715, 0.895];

    // Curves with smoothstep easing (y%, scale, opacity) mirroring @keyframes iso-plate-0..4
    const RAIL_CURVE = [
      [0.0, 0.0],
      [0.1, 0.08],
      [0.24, 0.36],
      [0.43, 0.5],
      [0.62, 0.64],
      [0.81, 0.78],
      [0.95, 0.92],
      [1.0, 1.0],
    ];

    const MOBILE_PROGRESS_CURVE = [
      [0.0, 0.0],
      [0.1, 0.06],
      [0.24, 0.2],
      [0.43, 0.4],
      [0.62, 0.6],
      [0.81, 0.8],
      [0.95, 0.96],
      [1.0, 1.0],
    ];

    const PLATE_CURVES = [
      [
        [0.0, -16, 0.97, 0.8], [0.1, -20, 0.98, 0.88], [0.19, -14, 1, 1], [0.29, -14, 1, 1],
        [0.38, -26, 0.955, 0.22], [0.48, -26, 0.955, 0.22], [0.57, -28, 0.95, 0.18], [0.67, -28, 0.95, 0.18],
        [0.76, -29, 0.945, 0.16], [0.86, -29, 0.945, 0.16], [0.93, -30, 0.94, 0.15], [1.0, -30, 0.94, 0.15],
      ],
      [
        [0.0, -8, 0.97, 0.74], [0.1, -10, 0.975, 0.8], [0.19, 6, 0.955, 0.3], [0.29, 6, 0.955, 0.3],
        [0.38, -4, 1, 1], [0.48, -4, 1, 1], [0.57, -21.5, 0.955, 0.26], [0.67, -21.5, 0.955, 0.26],
        [0.76, -23, 0.95, 0.22], [0.86, -23, 0.95, 0.22], [0.93, -24.5, 0.945, 0.2], [1.0, -24.5, 0.945, 0.2],
      ],
      [
        [0.0, 0, 0.97, 0.68], [0.1, 0, 0.975, 0.74], [0.19, 12.5, 0.95, 0.26], [0.29, 12.5, 0.95, 0.26],
        [0.38, 12, 0.955, 0.3], [0.48, 12, 0.955, 0.3], [0.57, 0, 1, 1], [0.67, 0, 1, 1],
        [0.76, -17, 0.955, 0.28], [0.86, -17, 0.955, 0.28], [0.93, -19, 0.95, 0.24], [1.0, -19, 0.95, 0.24],
      ],
      [
        [0.0, 8, 0.97, 0.64], [0.1, 10, 0.975, 0.68], [0.19, 19, 0.945, 0.22], [0.29, 19, 0.945, 0.22],
        [0.38, 18.5, 0.95, 0.24], [0.48, 18.5, 0.95, 0.24], [0.57, 17.5, 0.955, 0.28], [0.67, 17.5, 0.955, 0.28],
        [0.76, 5, 1, 1], [0.86, 5, 1, 1], [0.93, -13.5, 0.955, 0.3], [1.0, -13.5, 0.955, 0.3],
      ],
      [
        [0.0, 16, 0.97, 0.6], [0.1, 20, 0.975, 0.64], [0.19, 25.5, 0.94, 0.18], [0.29, 25.5, 0.94, 0.18],
        [0.38, 25, 0.945, 0.18], [0.48, 25, 0.945, 0.18], [0.57, 24, 0.95, 0.2], [0.67, 24, 0.95, 0.2],
        [0.76, 23.5, 0.955, 0.26], [0.86, 23.5, 0.955, 0.26], [0.93, 12, 1, 1], [1.0, 12, 1, 1],
      ],
    ];

    let activeStep = -1;
    let isVisible = false;
    let rafId = 0;
    let targetProgress = 0;
    let smoothProgress = 0;
    const activeFlips = new Array(triggers.length).fill(null);

    function isDesktopStage() {
      return desktopStackQuery.matches;
    }

    function usesNativeTimeline() {
      return supportsScrollTimeline && !reducedMotionQuery.matches;
    }

    function smoothstep(k) {
      return k * k * (3 - 2 * k);
    }

    function sampleScalar(knots, t) {
      if (t <= knots[0][0]) return knots[0][1];
      const last = knots[knots.length - 1];
      if (t >= last[0]) return last[1];
      for (let i = 0; i < knots.length - 1; i++) {
        const [t0, v0] = knots[i];
        const [t1, v1] = knots[i + 1];
        if (t >= t0 && t <= t1) {
          const span = t1 - t0 || 1;
          return v0 + smoothstep((t - t0) / span) * (v1 - v0);
        }
      }
      return last[1];
    }

    function samplePlate(knots, t) {
      if (t <= knots[0][0]) return [knots[0][1], knots[0][2], knots[0][3]];
      const last = knots[knots.length - 1];
      if (t >= last[0]) return [last[1], last[2], last[3]];
      for (let i = 0; i < knots.length - 1; i++) {
        const [t0, y0, s0, o0] = knots[i];
        const [t1, y1, s1, o1] = knots[i + 1];
        if (t >= t0 && t <= t1) {
          const span = t1 - t0 || 1;
          const e = smoothstep((t - t0) / span);
          return [y0 + e * (y1 - y0), s0 + e * (s1 - s0), o0 + e * (o1 - o0)];
        }
      }
      return [last[1], last[2], last[3]];
    }

    function progressToStep(t) {
      for (let i = 0; i < STEP_THRESHOLDS.length; i++) {
        if (t < STEP_THRESHOLDS[i]) return i;
      }
      return 5;
    }

    function clearInlineTransforms() {
      plates.forEach((plate) => {
        plate.style.transform = '';
        plate.style.opacity = '';
      });
      if (railFill) railFill.style.transform = '';
      if (mobileProgressFill) mobileProgressFill.style.transform = '';
    }

    function applyFallbackProgress(t) {
      if (usesNativeTimeline()) return;
      const clamped = Math.max(0, Math.min(1, t));
      if (!reducedMotionQuery.matches) {
        plates.forEach((plate, i) => {
          const [yPct, scale, opacity] = samplePlate(PLATE_CURVES[i], clamped);
          plate.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
          plate.style.opacity = opacity.toFixed(3);
        });
        if (railFill) {
          railFill.style.transform = `scaleY(${sampleScalar(RAIL_CURVE, clamped).toFixed(4)})`;
        }
        if (mobileProgressFill) {
          mobileProgressFill.style.transform = `scaleX(${sampleScalar(MOBILE_PROGRESS_CURVE, clamped).toFixed(4)})`;
        }
      }
    }

    function readTrackProgress() {
      const rect = timeline.getBoundingClientRect();
      const scrollSpan = Math.max(1, rect.height - (window.innerHeight || 800));
      return {
        top: rect.top,
        progress: Math.max(0, Math.min(1, -rect.top / scrollSpan)),
      };
    }

    function setActiveStep(nextStep, { animateFlip = false, announce = false } = {}) {
      const normalized = Math.max(0, Math.min(5, nextStep));

      if (normalized === activeStep) return;

      const shouldFlip =
        animateFlip &&
        activeStep !== -1 &&
        isDesktopStage() &&
        !reducedMotionQuery.matches &&
        typeof Element.prototype.animate === 'function';

      // Batch DOM read before state mutation (FLIP step 1)
      let firstTops = null;
      if (shouldFlip) {
        activeFlips.forEach((anim, i) => {
          if (anim) {
            anim.cancel();
            activeFlips[i] = null;
          }
        });
        firstTops = triggers.map((btn) => btn.getBoundingClientRect().top);
      }

      activeStep = normalized;
      timeline.dataset.activeStep = String(normalized);

      const stepLabel = STEP_LABELS[normalized] || STEP_LABELS[0];
      if (stackCounter) {
        stackCounter.textContent = stepLabel;
      }
      if (mobileStepCode) {
        mobileStepCode.textContent = stepLabel;
      }
      if (mobileStepLabel) {
        mobileStepLabel.textContent = STEP_SHORT_NAMES[normalized] || STEP_SHORT_NAMES[0];
      }

      steps.forEach((item, i) => {
        const layerNum = i + 1;
        const isCurrent = normalized === layerNum;
        const isDone = normalized > layerNum;
        item.dataset.active = String(isCurrent);
        item.dataset.completed = String(isDone);
      });

      triggers.forEach((btn, i) => {
        const layerNum = i + 1;
        const isCurrent = normalized === layerNum;
        btn.setAttribute('aria-expanded', String(isCurrent));
        if (isCurrent) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });

      plates.forEach((plate, i) => {
        const isCurrent = normalized === i + 1;
        plate.dataset.plateActive = String(isCurrent);
      });

      // Reduced motion discrete progress fill (vertical on desktop, horizontal on mobile/tablet)
      if (reducedMotionQuery.matches) {
        const ratio = (normalized / 5).toFixed(2);
        if (railFill) railFill.style.transform = `scaleY(${ratio})`;
        if (mobileProgressFill) mobileProgressFill.style.transform = `scaleX(${ratio})`;
      }

      // Batch DOM read after state mutation + GPU WAAPI FLIP (steps 3 & 4 — desktop only)
      if (shouldFlip && firstTops) {
        const lastTops = triggers.map((btn) => btn.getBoundingClientRect().top);
        triggers.forEach((btn, i) => {
          const dy = firstTops[i] - lastTops[i];
          if (Math.abs(dy) > 1.5) {
            const anim = btn.animate(
              [
                { transform: `translate3d(0, ${dy.toFixed(1)}px, 0)` },
                { transform: 'translate3d(0, 0, 0)' },
              ],
              { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
            );
            activeFlips[i] = anim;
            anim.onfinish = () => {
              if (activeFlips[i] === anim) activeFlips[i] = null;
            };
          }
        });
      }

      if (announce && liveStatus) {
        liveStatus.textContent = STEP_ANNOUNCEMENTS[normalized] || '';
      }
    }

    function jumpToLayer(layerNumber, { fromKeyboard = false } = {}) {
      const rect = timeline.getBoundingClientRect();
      const scrollSpan = Math.max(1, rect.height - (window.innerHeight || 800));
      const target = JUMP_PROGRESS[layerNumber] ?? 0.24;
      const targetY = window.scrollY + rect.top + target * scrollSpan;

      if (fromKeyboard || reducedMotionQuery.matches) {
        setActiveStep(layerNumber, { animateFlip: false, announce: true });
        window.scrollTo({ top: targetY, behavior: 'instant' });
        targetProgress = target;
        smoothProgress = target;
        applyFallbackProgress(target);
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
    }

    // Bounded damped scroll sync (eliminates discrete wheel jitter in Gecko/fallback, auto-stops when settled)
    function tickScrollFrame() {
      rafId = 0;

      const { progress } = readTrackProgress();
      targetProgress = progress;

      if (usesNativeTimeline() || reducedMotionQuery.matches) {
        smoothProgress = targetProgress;
        applyFallbackProgress(smoothProgress);
        setActiveStep(progressToStep(smoothProgress), { animateFlip: isDesktopStage() && !reducedMotionQuery.matches });
        return;
      }

      const diff = targetProgress - smoothProgress;
      if (Math.abs(diff) < 0.0005) {
        smoothProgress = targetProgress;
      } else {
        smoothProgress += diff * 0.16;
      }

      applyFallbackProgress(smoothProgress);
      setActiveStep(progressToStep(smoothProgress), { animateFlip: isDesktopStage() });

      if (isVisible && Math.abs(targetProgress - smoothProgress) >= 0.0005) {
        rafId = requestAnimationFrame(tickScrollFrame);
      }
    }

    function scheduleScrollSync() {
      if (rafId || !isVisible) return;
      rafId = requestAnimationFrame(tickScrollFrame);
    }

    // Visibility observer: activates scroll sync, will-change, and active SVG pulse ONLY while visible
    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        isVisible = visible;
        stage.classList.toggle('is-observing', visible);

        if (visible) {
          window.addEventListener('scroll', scheduleScrollSync, { passive: true });
          window.addEventListener('resize', scheduleScrollSync, { passive: true });
          scheduleScrollSync();
        } else {
          window.removeEventListener('scroll', scheduleScrollSync);
          window.removeEventListener('resize', scheduleScrollSync);
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          const { progress } = readTrackProgress();
          targetProgress = progress;
          smoothProgress = progress;
          applyFallbackProgress(progress);
          setActiveStep(progressToStep(progress), { animateFlip: false });
        }
      },
      { rootMargin: '300px 0px 300px 0px' }
    );
    visibilityObserver.observe(timeline);

    // Desktop rail triggers (click + roving ArrowUp/ArrowDown/Home/End)
    triggers.forEach((btn, idx) => {
      btn.addEventListener('click', (e) => {
        const fromKeyboard = e.detail === 0;
        jumpToLayer(idx + 1, { fromKeyboard });
      });

      btn.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIdx = (idx + 1) % triggers.length;
        else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIdx = (idx - 1 + triggers.length) % triggers.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = triggers.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          triggers[nextIdx].focus();
          jumpToLayer(nextIdx + 1, { fromKeyboard: true });
        }
      });
    });

    // Subtle decorative cursor parallax on right isometric canvas (desktop fine pointers only)
    if (isoCanvas) {
      isoCanvas.addEventListener(
        'pointermove',
        (e) => {
          if (!isVisible || !isDesktopStage() || reducedMotionQuery.matches || !finePointerQuery.matches) return;
          const r = isoCanvas.getBoundingClientRect();
          if (r.width <= 0 || r.height <= 0) return;
          const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
          const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
          stage.style.transform = `translate3d(${(nx * -5).toFixed(1)}px, ${(ny * -4).toFixed(1)}px, 0)`;
        },
        { passive: true }
      );

      isoCanvas.addEventListener('pointerleave', () => {
        stage.style.transform = '';
      });
    }

    function syncLayoutMode() {
      stage.style.transform = '';
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }

      if (usesNativeTimeline() || reducedMotionQuery.matches) {
        clearInlineTransforms();
      }
      if (isVisible) {
        window.addEventListener('scroll', scheduleScrollSync, { passive: true });
        window.addEventListener('resize', scheduleScrollSync, { passive: true });
      }

      const { progress } = readTrackProgress();
      targetProgress = progress;
      smoothProgress = progress;
      applyFallbackProgress(progress);
      const nextStep = progressToStep(progress);
      setActiveStep(nextStep, { animateFlip: false });
      if (reducedMotionQuery.matches) {
        const ratio = (nextStep / 5).toFixed(2);
        if (railFill) railFill.style.transform = `scaleY(${ratio})`;
        if (mobileProgressFill) mobileProgressFill.style.transform = `scaleX(${ratio})`;
      }
    }

    desktopStackQuery.addEventListener('change', syncLayoutMode);
    reducedMotionQuery.addEventListener('change', syncLayoutMode);
    syncLayoutMode();
  }

  /* ── 6b. Kinetic Infinite Tools Ribbon (GPU Marquee + Offscreen Pause) ── */
  function initToolsMarquee() {
    const band = document.getElementById('tools-marquee');
    if (!band) return;

    const lanes = Array.from(band.querySelectorAll('.tools-lane'));
    if (!lanes.length) return;

    let isInView = false;

    function measureShift() {
      // Batch DOM reads before style writes (zero layout thrash)
      const measurements = lanes.map((lane) => {
        const track = lane.querySelector('.tools-lane-track');
        const primaryGroup = lane.querySelector('.tools-lane-group:not([data-marquee-clone])');
        const width = primaryGroup ? primaryGroup.getBoundingClientRect().width : 0;
        return { track, width };
      });

      measurements.forEach(({ track, width }) => {
        if (track && width > 0) {
          track.style.setProperty('--marquee-shift', `-${width.toFixed(2)}px`);
        }
      });
    }

    function syncPlayback() {
      const paused = !isInView || document.hidden;
      band.classList.toggle('is-marquee-paused', paused);
    }

    const io = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
        syncPlayback();
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0.01 }
    );
    io.observe(band);

    document.addEventListener('visibilitychange', syncPlayback);

    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(() => measureShift());
      ro.observe(band);
    } else {
      window.addEventListener('resize', measureShift, { passive: true });
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(measureShift);
    }

    measureShift();
    syncPlayback();
  }

  /* ── 6c. Local Clock (Usulután, El Salvador UTC−6) ─────────────────────── */
  function initLocalClock() {
    const el = document.getElementById('profile-local-time');
    if (!el) return;

    let fmt;
    try {
      fmt = new Intl.DateTimeFormat(I18N.clockLocale || 'es-SV', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'America/El_Salvador',
      });
    } catch {
      return;
    }

    let timer = null;

    function tick() {
      const now = new Date();
      el.textContent = fmt.format(now);
      el.setAttribute('datetime', now.toISOString());
    }

    function stop() {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    }

    function start() {
      stop();
      tick();
      timer = window.setInterval(tick, 15000);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else start();
    });

    if (!document.hidden) start();
    else tick();
  }

  /* ── 6d. Secondary Scroll Reveals Fallback (when view-timeline missing) ─ */
  function initViewReveals() {
    const hasViewTimeline = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
    const targets = document.querySelectorAll('[data-reveal], .xp-timeline-wrap');
    const paperSheet = document.querySelector('.cred-paper-sheet');
    const credSection = document.getElementById('credenciales');
    if (
      (!targets.length && !paperSheet) ||
      hasViewTimeline ||
      reducedMotionQuery.matches ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    targets.forEach((el) => el.classList.add('reveal-pending'));

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          target.classList.remove('reveal-pending');
          target.classList.add('is-revealed');
          io.unobserve(target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.15 }
    );

    targets.forEach((el) => io.observe(el));

    if (paperSheet && credSection) {
      paperSheet.classList.add('cred-sheet-pending');
      credSection.classList?.add('cred-sheet-pending');
      const sheetIo = new IntersectionObserver(
        (entries) => {
          if (!entries[0]?.isIntersecting) return;
          paperSheet.classList.add('cred-sheet-ready');
          paperSheet.classList.remove('cred-sheet-pending');
          credSection.classList?.add('cred-sheet-ready');
          credSection.classList?.remove('cred-sheet-pending');
          sheetIo.disconnect();
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.02 }
      );
      sheetIo.observe(credSection);
    }
  }

  /* ── 6d-bis. Credentials Architectural Blueprint Substrate (Light Paper) ── */
  function initCredentialsBlueprint() {
    const section = document.getElementById('credenciales');
    const canvas = document.getElementById('credentials-blueprint-canvas');
    if (!section || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const forcedColorsQuery = window.matchMedia('(forced-colors: active)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const GRAPHITE = 'rgba(74, 71, 66,';
    const CHARCOAL = 'rgba(42, 42, 48,';
    const CRIMSON = 'rgba(200, 50, 40,';

    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    let frames = [];
    let chips = [];
    let isVisible = false;
    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;

    function randRange(a, b) {
      return a + Math.random() * (b - a);
    }

    function signedSpeed(min, max) {
      const mag = randRange(min, max);
      return Math.random() > 0.5 ? mag : -mag;
    }

    function seedScene() {
      nodes = [];
      frames = [];
      chips = [];

      // 1. Crimson & graphite circuit nodes (rich, visible editorial density)
      const nodeCount = Math.min(54, Math.max(24, Math.floor((width * height) / 24000)));
      const cols = Math.max(4, Math.round(Math.sqrt(nodeCount * (width / Math.max(height, 1)))));
      const rows = Math.max(3, Math.ceil(nodeCount / cols));
      const cellW = width / cols;
      const cellH = height / rows;

      for (let i = 0; i < nodeCount; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols) % rows;
        nodes.push({
          x: Math.min(width - 16, Math.max(16, (col + randRange(0.14, 0.86)) * cellW)),
          y: Math.min(height - 16, Math.max(16, (row + randRange(0.14, 0.86)) * cellH)),
          r: randRange(1.7, 3.1),
          vx: signedSpeed(0.24, 0.46),
          vy: signedSpeed(0.24, 0.46),
          pulse: randRange(0, Math.PI * 2),
          pulseSpeed: randRange(0.012, 0.024),
          accent: i % 2 === 0 || i % 5 === 1,
        });
      }

      // 2. Medium architectural drafting frames (cuadros técnicos en movimiento)
      const frameCount = Math.min(18, Math.max(10, Math.floor((width * height) / 76000)));
      for (let i = 0; i < frameCount; i++) {
        const fw = randRange(30, 72);
        const fh = randRange(24, 58);
        const laneX = ((i + 0.5) / frameCount) * width + randRange(-cellW * 0.35, cellW * 0.35);
        const laneY = randRange(height * 0.05, height * 0.92);
        frames.push({
          x: ((laneX % width) + width) % width,
          y: laneY,
          w: fw,
          h: fh,
          vx: signedSpeed(0.20, 0.38),
          vy: signedSpeed(0.16, 0.32),
          tick: randRange(6, 9),
          accent: i % 2 === 0,
        });
      }

      // 3. Crisp floating micro-squares ("cuadritos" de señal carmesí y grafito)
      const chipCount = Math.min(32, Math.max(16, Math.floor((width * height) / 42000)));
      for (let i = 0; i < chipCount; i++) {
        chips.push({
          x: randRange(12, Math.max(13, width - 12)),
          y: randRange(12, Math.max(13, height - 12)),
          size: randRange(5, 11.5),
          vx: signedSpeed(0.28, 0.56),
          vy: signedSpeed(0.22, 0.48),
          pulse: randRange(0, Math.PI * 2),
          pulseSpeed: randRange(0.014, 0.028),
          filled: i % 3 !== 2,
          accent: i % 3 !== 0,
        });
      }
    }

    function drawBlueprint(advance, now) {
      if (!width || !height || forcedColorsQuery.matches) return;
      ctx.clearRect(0, 0, width, height);

      // Gentle slowed drift under prefers-reduced-motion (matching globe.js & initProjectsPCB)
      const motionScale = reducedMotionQuery.matches ? 0.45 : 1;

      // 1. Crisp architectural calibration micro-grid (+)
      const step = width >= 768 ? 56 : 48;
      const offsetX = (width % step) * 0.5;
      const offsetY = (height % step) * 0.5;
      ctx.beginPath();
      for (let gx = offsetX; gx <= width; gx += step) {
        for (let gy = offsetY; gy <= height; gy += step) {
          ctx.moveTo(gx - 3, gy);
          ctx.lineTo(gx + 3, gy);
          ctx.moveTo(gx, gy - 3);
          ctx.lineTo(gx, gy + 3);
        }
      }
      ctx.strokeStyle = `${GRAPHITE}0.145)`;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // 2. Drifting technical drafting frames (cuadros arquitectónicos)
      const margin = 28;
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        if (advance) {
          f.x += f.vx * motionScale;
          f.y += f.vy * motionScale;
          if (f.x < -f.w - margin) f.x = width + margin;
          else if (f.x > width + margin) f.x = -f.w - margin;
          if (f.y < -f.h - margin) f.y = height + margin;
          else if (f.y > height + margin) f.y = -f.h - margin;
        }

        const cx = f.x + f.w * 0.5;
        const cy = f.y + f.h * 0.5;
        const edgeX = Math.min(1, Math.max(0, Math.min(cx + 16, width - cx + 16) / 64));
        const edgeY = Math.min(1, Math.max(0, Math.min(cy + 16, height - cy + 16) / 64));
        const fade = edgeX * edgeY;
        if (fade <= 0.02) continue;

        const pdx = cx - pointerX;
        const pdy = cy - pointerY;
        const nearBoost = pdx * pdx + pdy * pdy < 28900 ? 0.16 : 0;

        if (f.accent) {
          ctx.fillStyle = `${CRIMSON}${((0.055 + nearBoost * 0.25) * fade).toFixed(4)})`;
          ctx.fillRect(f.x, f.y, f.w, f.h);
        }

        ctx.strokeStyle = f.accent
          ? `${CRIMSON}${((0.26 + nearBoost) * fade).toFixed(4)})`
          : `${GRAPHITE}${((0.23 + nearBoost) * fade).toFixed(4)})`;
        ctx.lineWidth = 0.95;
        ctx.strokeRect(f.x, f.y, f.w, f.h);

        // Crisp corner registration brackets
        const t = f.tick;
        ctx.beginPath();
        ctx.moveTo(f.x, f.y + t);
        ctx.lineTo(f.x, f.y);
        ctx.lineTo(f.x + t, f.y);
        ctx.moveTo(f.x + f.w - t, f.y);
        ctx.lineTo(f.x + f.w, f.y);
        ctx.lineTo(f.x + f.w, f.y + t);
        ctx.moveTo(f.x + f.w, f.y + f.h - t);
        ctx.lineTo(f.x + f.w, f.y + f.h);
        ctx.lineTo(f.x + f.w - t, f.y + f.h);
        ctx.moveTo(f.x + t, f.y + f.h);
        ctx.lineTo(f.x, f.y + f.h);
        ctx.lineTo(f.x, f.y + f.h - t);
        ctx.strokeStyle = f.accent
          ? `${CRIMSON}${((0.48 + nearBoost) * fade).toFixed(4)})`
          : `${CHARCOAL}${((0.40 + nearBoost) * fade).toFixed(4)})`;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        if (f.accent) {
          ctx.fillStyle = `${CRIMSON}${((0.68 + nearBoost) * fade).toFixed(4)})`;
          ctx.fillRect(f.x + 4, f.y + 4, 4, 4);
        }
      }

      // 3. Crisp floating micro-squares ("cuadritos" carmesí y grafito)
      for (let i = 0; i < chips.length; i++) {
        const c = chips[i];
        if (advance) {
          c.x += c.vx * motionScale;
          c.y += c.vy * motionScale;
          c.pulse += c.pulseSpeed * motionScale;
          if (c.x < -16) c.x = width + 16;
          else if (c.x > width + 16) c.x = -16;
          if (c.y < -16) c.y = height + 16;
          else if (c.y > height + 16) c.y = -16;
        }
        const glow = advance ? 0.5 + 0.5 * Math.sin(c.pulse) : 0.7;
        const half = c.size * 0.5;
        if (c.filled) {
          ctx.fillStyle = c.accent
            ? `${CRIMSON}${(0.22 + 0.30 * glow).toFixed(4)})`
            : `${CHARCOAL}${(0.16 + 0.18 * glow).toFixed(4)})`;
          ctx.fillRect(c.x - half, c.y - half, c.size, c.size);
        } else {
          ctx.strokeStyle = c.accent
            ? `${CRIMSON}${(0.34 + 0.32 * glow).toFixed(4)})`
            : `${CHARCOAL}${(0.24 + 0.22 * glow).toFixed(4)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(c.x - half, c.y - half, c.size, c.size);
        }
      }

      // 4. Deterministic orthogonal L-traces + crisp square crimson signal packets
      if (advance) {
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          n.x += n.vx * motionScale;
          n.y += n.vy * motionScale;
          n.pulse += n.pulseSpeed * motionScale;
          if (n.x < 14) {
            n.x = 14;
            n.vx = Math.abs(n.vx);
          } else if (n.x > width - 14) {
            n.x = width - 14;
            n.vx = -Math.abs(n.vx);
          }
          if (n.y < 14) {
            n.y = 14;
            n.vy = Math.abs(n.vy);
          } else if (n.y > height - 14) {
            n.y = height - 14;
            n.vy = -Math.abs(n.vy);
          }
        }
      }

      const maxPx = Math.min(205, Math.min(width, height) * 0.23);
      const maxPxSq = maxPx * maxPx;
      ctx.lineWidth = 0.95;

      for (let a = 0; a < nodes.length; a++) {
        const na = nodes[a];
        for (let b = a + 1; b < nodes.length; b++) {
          const nb = nodes[b];
          const dx = na.x - nb.x;
          const dy = na.y - nb.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= maxPxSq) continue;

          const strength = 1 - d2 / maxPxSq;
          const vertFirst = ((a + b) & 1) === 0;
          const ex = vertFirst ? na.x : nb.x;
          const ey = vertFirst ? nb.y : na.y;
          const isCrimsonLink = na.accent || nb.accent;

          ctx.beginPath();
          ctx.moveTo(na.x, na.y);
          ctx.lineTo(ex, ey);
          ctx.lineTo(nb.x, nb.y);
          ctx.strokeStyle = isCrimsonLink
            ? `${CRIMSON}${(strength * 0.34).toFixed(4)})`
            : `${GRAPHITE}${(strength * 0.24).toFixed(4)})`;
          ctx.stroke();

          if (advance && isCrimsonLink && ((a * 5 + b) % 2 === 0) && strength > 0.18) {
            const len1 = Math.hypot(ex - na.x, ey - na.y);
            const len2 = Math.hypot(nb.x - ex, nb.y - ey);
            const total = len1 + len2 || 1;
            const phase = ((now * 0.00046 * motionScale) + a * 0.17 + b * 0.31) % 1;
            const dist = phase * total;
            let px;
            let py;
            if (dist <= len1 && len1 > 0) {
              const u = dist / len1;
              px = na.x + (ex - na.x) * u;
              py = na.y + (ey - na.y) * u;
            } else {
              const u = len2 > 0 ? (dist - len1) / len2 : 1;
              px = ex + (nb.x - ex) * u;
              py = ey + (nb.y - ey) * u;
            }
            ctx.fillStyle = `${CRIMSON}${(strength * 0.78).toFixed(4)})`;
            ctx.fillRect(px - 2, py - 2, 4, 4);
          }
        }
      }

      // 5. Calibration nodes (vivid crimson oxide & graphite particles)
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const glow = advance ? 0.5 + 0.5 * Math.sin(n.pulse) : 0.7;
        const pdx = n.x - pointerX;
        const pdy = n.y - pointerY;
        const nearBoost = pdx * pdx + pdy * pdy < 25600 ? 0.18 : 0;

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * (1 + 0.26 * glow), 0, Math.PI * 2);
        ctx.fillStyle = n.accent
          ? `${CRIMSON}${Math.min(0.92, 0.42 + 0.34 * glow + nearBoost).toFixed(4)})`
          : `${CHARCOAL}${Math.min(0.75, 0.28 + 0.22 * glow + nearBoost).toFixed(4)})`;
        ctx.fill();

        if (n.accent) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r * (2.6 + 1.4 * glow), 0, Math.PI * 2);
          ctx.strokeStyle = `${CRIMSON}${Math.min(0.45, 0.24 * glow + nearBoost * 0.5).toFixed(4)})`;
          ctx.lineWidth = 0.85;
          ctx.stroke();
        }
      }
    }

    function resize() {
      const nextW = Math.max(1, Math.round(canvas.clientWidth || window.innerWidth));
      const nextH = Math.max(1, Math.round(canvas.clientHeight || window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      const widthChanged = Math.abs(nextW - width) > 2;
      if (!widthChanged && Math.abs(nextH - height) <= 2 && nextDpr === dpr) return;

      width = nextW;
      height = nextH;
      dpr = nextDpr;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (widthChanged || !nodes.length) seedScene();
      drawBlueprint(false, 0);
    }

    function loop(now) {
      if (!isVisible || document.hidden || forcedColorsQuery.matches) {
        rafId = 0;
        return;
      }
      drawBlueprint(true, now);
      rafId = requestAnimationFrame(loop);
    }

    function syncRunState() {
      if (forcedColorsQuery.matches) {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        ctx.clearRect(0, 0, width, height);
        return;
      }

      if (isVisible && !document.hidden) {
        if (!rafId) rafId = requestAnimationFrame(loop);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    if (typeof section.addEventListener === 'function') {
      section.addEventListener(
        'pointermove',
        (e) => {
          if (!isVisible || reducedMotionQuery.matches || !finePointerQuery.matches) return;
          pointerX = e.clientX;
          pointerY = e.clientY;
        },
        { passive: true }
      );
      section.addEventListener('pointerleave', () => {
        pointerX = -9999;
        pointerY = -9999;
      });
    }

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        syncRunState();
      },
      { rootMargin: '120px 0px 120px 0px', threshold: 0.01 }
    );
    io.observe(section);

    document.addEventListener('visibilitychange', syncRunState);
    reducedMotionQuery.addEventListener('change', syncRunState);
    forcedColorsQuery.addEventListener('change', syncRunState);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
    } else {
      window.addEventListener('resize', resize, { passive: true });
    }

    const initialRect = section.getBoundingClientRect();
    isVisible = initialRect.bottom > -120 && initialRect.top < (window.innerHeight || 900) + 120;
    resize();
    syncRunState();
  }

  /* ── 6e. Indexed Awards Live Preview ──────────────────────────────────── */
  function initAwardsPreview() {
    const rows = Array.from(document.querySelectorAll('.awards-list .award-row'));
    const imgs = Array.from(document.querySelectorAll('.awards-frame-img'));
    const caption = document.getElementById('awards-preview-caption');
    const open = document.getElementById('awards-preview-open');
    if (!rows.length || !imgs.length) return;

    function setActive(i) {
      const idx = Math.max(0, Math.min(rows.length - 1, i));
      rows.forEach((row, k) => {
        if (k === idx) row.setAttribute('data-active', '');
        else row.removeAttribute('data-active');
      });
      imgs.forEach((img, k) => {
        if (k === idx) img.setAttribute('data-active', '');
        else img.removeAttribute('data-active');
      });
      const activeRow = rows[idx];
      if (caption && activeRow.dataset.awardCaption) {
        caption.textContent = activeRow.dataset.awardCaption;
      }
      if (open) {
        open.dataset.diplomaIndex = String(idx);
        const title = (activeRow.querySelector('.award-title')?.textContent || '').trim();
        if (title) open.setAttribute('aria-label', `${I18N.awards.hiResPrefix} ${title}`);
      }
    }

    rows.forEach((row, i) => {
      row.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'touch') setActive(i);
      });
      const btn = row.querySelector('.award-open');
      if (btn) {
        btn.addEventListener('focus', () => setActive(i));
      }
    });

    setActive(0);
  }

  /* ── 7. Native Modal <dialog> for Diploma HD Viewer ───────────────────── */
  function initDiplomaDialog() {
    const dialog = document.getElementById('certificate-dialog');
    const titleEl = document.getElementById('dialog-title');
    const metaEl = document.getElementById('dialog-meta');
    const imgEl = document.getElementById('dialog-image');
    const counterEl = document.getElementById('dialog-counter');
    const closeBtn = document.getElementById('dialog-close');
    const prevBtn = document.getElementById('dialog-prev');
    const nextBtn = document.getElementById('dialog-next');
    const triggers = document.querySelectorAll('.open-diploma-btn');

    if (!dialog || !titleEl || !metaEl || !imgEl || !triggers.length) return;

    const diplomas = I18N.diplomas;

    let currentIndex = 0;

    function renderDiploma(idx) {
      currentIndex = (idx + diplomas.length) % diplomas.length;
      const item = diplomas[currentIndex];
      titleEl.textContent = item.title;
      metaEl.textContent = item.meta;
      imgEl.width = item.width;
      imgEl.height = item.height;
      imgEl.src = item.src;
      imgEl.alt = item.alt;
      if (counterEl) {
        counterEl.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(diplomas.length).padStart(2, '0')}`;
      }
    }

    triggers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number.parseInt(btn.dataset.diplomaIndex || '0', 10);
        renderDiploma(Number.isNaN(idx) ? 0 : idx);
        dialog.removeAttribute('data-closing');
        dialog.showModal();
      });
    });

    closeBtn?.addEventListener('click', () => closeAnimatedDialog(dialog));
    prevBtn?.addEventListener('click', () => renderDiploma(currentIndex - 1));
    nextBtn?.addEventListener('click', () => renderDiploma(currentIndex + 1));

    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        renderDiploma(currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        renderDiploma(currentIndex + 1);
      }
    });

    dialog.addEventListener('cancel', (event) => {
      if (!supportsTopLayerExit() && event.cancelable) {
        event.preventDefault();
        closeAnimatedDialog(dialog);
      }
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) closeAnimatedDialog(dialog);
      });
    }
  }

  /* ── 8. Accessible Form Validation (:user-invalid) + Formspree Submit ─── */
  function initContactForm() {
    const form = document.getElementById('contact-form');
    const statusEl = document.getElementById('form-status');
    const submitBtn = document.getElementById('contact-submit');
    if (!form || !statusEl || !submitBtn) return;

    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.appendChild(announcer);
    let announceTimer;
    let announcedField;

    function linkError(field, shown) {
      const errorId = field.dataset.error;
      if (!errorId) return;
      const ids = (field.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
      else field.removeAttribute('aria-describedby');
    }

    function announceError(field) {
      const errorNode = document.getElementById(field.dataset.error || '');
      if (!errorNode) return;
      const labelText = field.labels?.[0]?.textContent?.trim();
      const prefix = labelText ? `${labelText}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = field;
      announceTimer = setTimeout(() => {
        announcer.textContent = prefix + errorNode.textContent.replace(/\s+/g, ' ').trim();
      }, 450);
    }

    function syncFieldAria(field, announce = false) {
      if (!field.matches?.('input, select, textarea')) return;
      const invalid = supportsUserInvalid
        ? field.matches(':user-invalid')
        : field.classList.contains('user-invalid-fallback');

      if (invalid) {
        if (announce && !announced.has(field)) {
          announceError(field);
          announced.add(field);
        }
        field.setAttribute('aria-invalid', 'true');
        linkError(field, true);
        flagged.add(field);
      } else if (flagged.has(field) || field.getAttribute('aria-invalid') !== 'true') {
        field.setAttribute('aria-invalid', 'false');
        linkError(field, false);
        flagged.delete(field);
        announced.delete(field);
        if (announcedField === field) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    }

    function updateFallbackClasses(field) {
      const valid = field.validity.valid;
      field.classList.toggle('user-invalid-fallback', !valid);
      field.classList.toggle('user-valid-fallback', valid);
    }

    form.querySelectorAll('input, textarea').forEach((el) => syncFieldAria(el));

    form.addEventListener('blur', (e) => {
      const field = e.target;
      if (!supportsUserInvalid && field.checkValidity) {
        const state = dirtyState.get(field) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(field, state);
        if (state.hasInteracted) updateFallbackClasses(field);
      }
      syncFieldAria(field, true);
    }, true);

    form.addEventListener('input', (e) => {
      const field = e.target;
      if (!supportsUserInvalid && field.checkValidity) {
        const state = dirtyState.get(field) || { hasInteracted: false, hasBlurred: false };
        state.hasInteracted = true;
        dirtyState.set(field, state);
        if (state.hasBlurred) updateFallbackClasses(field);
      }
      if (field.hasAttribute('aria-invalid')) syncFieldAria(field);
    });

    form.addEventListener('invalid', (e) => {
      const field = e.target;
      if (!supportsUserInvalid) {
        dirtyState.set(field, { hasInteracted: true, hasBlurred: true });
        updateFallbackClasses(field);
      }
      announced.add(field);
      syncFieldAria(field);
    }, true);

    form.addEventListener('reset', () => {
      setTimeout(() => {
        form.querySelectorAll('input, textarea').forEach((field) => {
          dirtyState.delete(field);
          field.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncFieldAria(field);
        });
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const originalLabel = submitBtn.textContent;
      submitBtn.textContent = I18N.form.sendingBtn;
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
      statusEl.textContent = I18N.form.sendingStatus;
      statusEl.className = 'text-sm text-stone-ink';

      try {
        const response = await fetch(form.action, {
          method: form.method,
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });
        if (response.ok) {
          form.reset();
          statusEl.textContent = I18N.form.successStatus;
          statusEl.className = 'text-sm text-bone-ink';
        } else {
          statusEl.textContent = I18N.form.errorStatus;
          statusEl.className = 'text-sm text-crimson-text';
        }
      } catch {
        statusEl.textContent = I18N.form.offlineStatus;
        statusEl.className = 'text-sm text-crimson-text';
      } finally {
        submitBtn.textContent = originalLabel;
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
      }
    });
  }

  /* ── 9. Language Switcher Hash Preservation (ES <-> EN) ───────────────── */
  function initLanguageSwitcher() {
    const links = Array.from(document.querySelectorAll('a[data-lang-switch]'));
    if (!links.length) return;

    function resolveSectionHash() {
      const currentHash = window.location?.hash || '';
      if (currentHash && currentHash !== '#inicio') return currentHash;
      if ((window.scrollY || 0) <= 120) return '';
      const activeNav = document.querySelector('header nav a[aria-current="location"]');
      const activeHref = activeNav?.getAttribute?.('href') || '';
      return activeHref.startsWith('#') && activeHref !== '#inicio' ? activeHref : '';
    }

    links.forEach((link) => {
      const baseHref = link.getAttribute('href') || '/';
      link.dataset.baseHref = baseHref;

      link.addEventListener('click', (event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const hash = resolveSectionHash();
        link.setAttribute('href', `${baseHref}${hash}`);
      });
    });
  }

  /* ── Boot ─────────────────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    I18N = readRuntimeI18n();
    initFloatingHeader();
    initMobileDrawer();
    initLanguageSwitcher();
    initScrollSpy();
    initScrollManifesto();
    initProjectFilters();
    initProjectsPCB();
    initCapabilitiesTimeline();
    initToolsMarquee();
    initLocalClock();
    initViewReveals();
    initCredentialsBlueprint();
    initAwardsPreview();
    initDiplomaDialog();
    initContactForm();
  });
})();
