/**
 * Portfolio Jason Caballero — Obsidian Dossier (Dirección 1: Arquitectura Viva)
 * Vanilla JavaScript modular, accesible y optimizado a 60 FPS para Firefox, Chrome y Safari.
 */
(() => {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopStackQuery = window.matchMedia('(min-width: 1024px)');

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

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] }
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

  /* ── 5. Project Category Filter ───────────────────────────────────────── */
  function initProjectFilters() {
    const buttons = Array.from(document.querySelectorAll('.project-filter-btn'));
    const cards = Array.from(document.querySelectorAll('.project-card'));
    const status = document.getElementById('projects-live-status');
    const secondaryGrid = document.getElementById('projects-secondary-grid');
    if (!buttons.length || !cards.length) return;

    const ACTIVE_CLASSES = ['bg-oxblood-wash', 'border-oxblood-border', 'text-bone-ink', 'font-medium'];
    const INACTIVE_CLASSES = ['bg-charcoal-surface', 'hover:bg-graphite-elevated', 'border-slate-hairline', 'text-stone-ink', 'hover:text-bone-ink'];

    function applyFilter(category) {
      let visibleCount = 0;
      const visibleSecondary = [];

      buttons.forEach((btn) => {
        const isActive = btn.dataset.filter === category;
        btn.setAttribute('aria-pressed', String(isActive));
        ACTIVE_CLASSES.forEach((c) => btn.classList.toggle(c, isActive));
        INACTIVE_CLASSES.forEach((c) => btn.classList.toggle(c, !isActive));
        const countBadge = btn.querySelector('span');
        if (countBadge) {
          countBadge.classList.toggle('text-crimson-text', isActive);
          countBadge.classList.toggle('text-ash-muted', !isActive);
        }
      });

      cards.forEach((card) => {
        const cats = (card.dataset.categories || '').split(/\s+/);
        const match = category === 'all' || cats.includes(category);
        card.hidden = !match;
        if (match) {
          visibleCount += 1;
          if (secondaryGrid && secondaryGrid.contains(card)) {
            visibleSecondary.push(card);
          }
        }
      });

      const wideCard = secondaryGrid?.querySelector('[data-span="wide"]');
      if (wideCard && !wideCard.hidden) {
        const shouldSpanFull = visibleSecondary.length % 2 === 1;
        wideCard.classList.toggle('md:col-span-2', shouldSpanFull);
      }

      if (status) {
        status.textContent = `Mostrando ${visibleCount} ${visibleCount === 1 ? 'proyecto' : 'proyectos'}.`;
      }
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
    });
  }

  /* ── 6. Capabilities Slide-Timeline & Isometric 3D Stack (Griffin) ─────── */
  function initCapabilitiesTimeline() {
    const timeline = document.getElementById('stack-timeline');
    const stage = document.getElementById('stack-stage');
    if (!timeline || !stage) return;

    const steps = Array.from(timeline.querySelectorAll('[data-stack-step]'));
    const triggers = Array.from(timeline.querySelectorAll('.stack-jump-btn'));
    const mobileBtns = Array.from(timeline.querySelectorAll('[data-mobile-jump]'));
    const plates = Array.from(stage.querySelectorAll('[data-stack-plate]'));
    const railFill = document.getElementById('cap-rail-fill');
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

    const STEP_ANNOUNCEMENTS = [
      'Capacidades técnicas — vista general',
      'Capa 01 de 05: Red Team y defensa',
      'Capa 02 de 05: Bases de datos',
      'Capa 03 de 05: Virtualización Proxmox',
      'Capa 04 de 05: Redes Cisco',
      'Capa 05 de 05: Hardware e IoT',
    ];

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
      return supportsScrollTimeline && isDesktopStage() && !reducedMotionQuery.matches;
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
    }

    function applyFallbackProgress(t) {
      if (!isDesktopStage() || usesNativeTimeline()) return;
      const clamped = Math.max(0, Math.min(1, t));
      if (!reducedMotionQuery.matches) {
        plates.forEach((plate, i) => {
          const [yPct, scale, opacity] = samplePlate(PLATE_CURVES[i], clamped);
          plate.style.transform = `translate3d(0, ${yPct.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
          plate.style.opacity = opacity.toFixed(3);
        });
      }
      if (railFill) {
        railFill.style.transform = `scaleY(${sampleScalar(RAIL_CURVE, clamped).toFixed(4)})`;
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
      const normalized = isDesktopStage()
        ? Math.max(0, Math.min(5, nextStep))
        : Math.max(1, Math.min(5, nextStep || 1));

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

      if (stackCounter) {
        stackCounter.textContent = STEP_LABELS[normalized] || STEP_LABELS[0];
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

      mobileBtns.forEach((btn, i) => {
        const isCurrent = normalized === i + 1;
        btn.setAttribute('aria-pressed', String(isCurrent));
      });

      plates.forEach((plate, i) => {
        const isCurrent = normalized === i + 1;
        plate.dataset.plateActive = String(isCurrent);
      });

      // Reduced motion desktop rail progress (discrete scaleY without scroll-timeline)
      if (reducedMotionQuery.matches && desktopStackQuery.matches && railFill) {
        railFill.style.transform = `scaleY(${(normalized / 5).toFixed(2)})`;
      }

      // Batch DOM read after state mutation + GPU WAAPI FLIP (steps 3 & 4)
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
      if (!isDesktopStage()) {
        setActiveStep(layerNumber, { animateFlip: false, announce: true });
        return;
      }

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
      if (!isDesktopStage()) return;

      const { progress } = readTrackProgress();
      targetProgress = progress;

      if (usesNativeTimeline() || reducedMotionQuery.matches) {
        smoothProgress = targetProgress;
        applyFallbackProgress(smoothProgress);
        setActiveStep(progressToStep(smoothProgress), { animateFlip: !reducedMotionQuery.matches });
        return;
      }

      const diff = targetProgress - smoothProgress;
      if (Math.abs(diff) < 0.0005) {
        smoothProgress = targetProgress;
      } else {
        smoothProgress += diff * 0.16;
      }

      applyFallbackProgress(smoothProgress);
      setActiveStep(progressToStep(smoothProgress), { animateFlip: true });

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

        if (visible && isDesktopStage()) {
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
          if (isDesktopStage()) {
            const { progress } = readTrackProgress();
            targetProgress = progress;
            smoothProgress = progress;
            applyFallbackProgress(progress);
            setActiveStep(progressToStep(progress), { animateFlip: false });
          }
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

    // Mobile/tablet tactile selector pills
    mobileBtns.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        setActiveStep(idx + 1, { animateFlip: false, announce: true });
      });

      btn.addEventListener('keydown', (e) => {
        let nextIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = (idx + 1) % mobileBtns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = (idx - 1 + mobileBtns.length) % mobileBtns.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = mobileBtns.length - 1;

        if (nextIdx !== null) {
          e.preventDefault();
          mobileBtns[nextIdx].focus();
          setActiveStep(nextIdx + 1, { animateFlip: false, announce: true });
        }
      });
    });

    // Subtle decorative cursor parallax on right isometric canvas (fine pointers only)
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
      if (!isDesktopStage()) {
        window.removeEventListener('scroll', scheduleScrollSync);
        window.removeEventListener('resize', scheduleScrollSync);
        clearInlineTransforms();
        setActiveStep(activeStep <= 0 ? 1 : activeStep, { animateFlip: false });
        return;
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
      setActiveStep(progressToStep(progress), { animateFlip: false });
    }

    desktopStackQuery.addEventListener('change', syncLayoutMode);
    reducedMotionQuery.addEventListener('change', syncLayoutMode);
    syncLayoutMode();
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

    const diplomas = [
      {
        src: 'img/primer.webp',
        width: 1600,
        height: 1236,
        alt: 'Diploma oficial de Primer Lugar en Desarrollo de Software — FLIA UGB 2026',
        meta: 'Junio 2026 — FLIA UGB · Usulután, El Salvador',
        title: 'Primer Lugar en Desarrollo de Software — FLIA UGB 2026',
      },
      {
        src: 'img/coninfo.webp',
        width: 1600,
        height: 1236,
        alt: 'Diploma oficial de Tercer Lugar Nacional CONINFO 2026 con proyecto MakeSing (ASPROC)',
        meta: 'Octubre 2026 — Congreso Nacional CONINFO (ASPROC)',
        title: 'Tercer Lugar Nacional — CONINFO 2026 «MakeSing»',
      },
      {
        src: 'img/secon.webp',
        width: 1600,
        height: 1145,
        alt: 'Diploma oficial de Segundo Lugar en Automatización y Robótica — FLIA UGB 2025',
        meta: 'Diciembre 2025 — FLIA UGB · Proyecto ServoPipe',
        title: 'Segundo Lugar en Automatización y Robótica — FLIA UGB 2025',
      },
      {
        src: 'img/tercero.webp',
        width: 1600,
        height: 1117,
        alt: 'Diploma oficial de Tercer Lugar en Automatización y Robótica — FLIA UGB 2025',
        meta: 'Diciembre 2025 — FLIA UGB · Proyecto FiExpress',
        title: 'Tercer Lugar en Automatización y Robótica — FLIA UGB 2025',
      },
    ];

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
      submitBtn.textContent = 'Enviando…';
      submitBtn.disabled = true;
      submitBtn.setAttribute('aria-busy', 'true');
      statusEl.textContent = 'Enviando mensaje…';
      statusEl.className = 'text-sm text-stone-ink';

      try {
        const response = await fetch(form.action, {
          method: form.method,
          body: new FormData(form),
          headers: { Accept: 'application/json' },
        });
        if (response.ok) {
          form.reset();
          statusEl.textContent = 'Mensaje enviado. Te responderé pronto.';
          statusEl.className = 'text-sm text-bone-ink';
        } else {
          statusEl.textContent = 'No se pudo enviar el mensaje. Inténtalo nuevamente o escribe a jasonadonayv@gmail.com.';
          statusEl.className = 'text-sm text-crimson-text';
        }
      } catch {
        statusEl.textContent = 'Sin conexión al servidor de correo. Escribe directamente a jasonadonayv@gmail.com.';
        statusEl.className = 'text-sm text-crimson-text';
      } finally {
        submitBtn.textContent = originalLabel;
        submitBtn.disabled = false;
        submitBtn.removeAttribute('aria-busy');
      }
    });
  }

  /* ── Boot ─────────────────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', () => {
    initFloatingHeader();
    initMobileDrawer();
    initScrollSpy();
    initScrollManifesto();
    initProjectFilters();
    initCapabilitiesTimeline();
    initDiplomaDialog();
    initContactForm();
  });
})();
