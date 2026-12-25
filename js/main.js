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

  /* ── 6. 5-Layer Sticky Sandwich Stack (Griffin + Spade inspired) ──────── */
  function initSandwichStack() {
    const timeline = document.getElementById('stack-timeline');
    const stage = document.getElementById('stack-stage');
    if (!timeline || !stage) return;

    const steps = Array.from(timeline.querySelectorAll('[data-stack-step]'));
    const plates = Array.from(stage.querySelectorAll('[data-stack-plate]'));
    const jumpBtns = Array.from(document.querySelectorAll('.stack-jump-btn'));
    const stackCounter = document.getElementById('stack-counter');
    const stackPips = Array.from(document.querySelectorAll('[data-stack-pip]'));
    if (!steps.length || steps.length !== plates.length) return;

    const ACTIVE_BTN = ['bg-oxblood-wash', 'border-oxblood-border', 'text-bone-ink'];
    const INACTIVE_BTN = ['bg-charcoal-surface', 'hover:bg-graphite-elevated', 'border-slate-hairline', 'text-stone-ink', 'hover:text-bone-ink'];

    let activeIndex = 0;
    let isObserving = false;
    let scheduled = false;

    function syncActiveUI(index) {
      activeIndex = index;

      if (stackCounter) {
        stackCounter.textContent = `Capa ${String(index + 1).padStart(2, '0')} / ${String(plates.length).padStart(2, '0')}`;
      }

      stackPips.forEach((pip, i) => {
        const filled = i <= index;
        const current = i === index;
        pip.classList.toggle('bg-crimson-signal', current);
        pip.classList.toggle('bg-oxblood-border', filled && !current);
        pip.classList.toggle('bg-slate-hairline', !filled);
      });

      jumpBtns.forEach((btn, i) => {
        const active = i === index;
        btn.setAttribute('aria-pressed', String(active));
        ACTIVE_BTN.forEach((c) => btn.classList.toggle(c, active));
        INACTIVE_BTN.forEach((c) => btn.classList.toggle(c, !active));
      });

      steps.forEach((step, i) => {
        const active = i === index;
        step.dataset.active = String(active);
        step.dataset.mobileHidden = String(!active);
      });

      plates.forEach((plate, i) => {
        const active = i === index;
        plate.dataset.plateActive = String(active);
        plate.dataset.mobileHidden = String(!active);
        plate.classList.toggle('border-oxblood-border', active);
        plate.classList.toggle('border-slate-hairline', !active);
      });
    }

    function applyPlateTransforms(progress) {
      const reduced = reducedMotionQuery.matches;
      const isDesktop = desktopStackQuery.matches;
      const clamped = Math.max(0, Math.min(plates.length - 1, progress));
      const nearest = Math.round(clamped);

      if (nearest !== activeIndex) {
        syncActiveUI(nearest);
      }

      if (!isDesktop) {
        plates.forEach((plate) => {
          plate.style.transform = '';
          plate.style.opacity = '';
          plate.style.zIndex = '';
          plate.style.pointerEvents = '';
        });
        return;
      }

      if (reduced) {
        plates.forEach((plate, i) => {
          const isCur = i === nearest;
          plate.style.transform = 'none';
          plate.style.opacity = isCur ? '1' : '0';
          plate.style.zIndex = String(10 + i);
          plate.style.pointerEvents = isCur ? 'auto' : 'none';
        });
        return;
      }

      // Bidirectional sandwich physics:
      // Scrolling down brings next plate up onto the stack and tucks earlier plates backward (-14px each).
      // Scrolling up peels top plates smoothly off to reveal layers underneath.
      plates.forEach((plate, i) => {
        const delta = clamped - i;
        let y = 0;
        let scale = 1;
        let opacity = 1;
        let interactive = false;

        if (delta >= 0) {
          const depth = Math.min(delta, plates.length - 1);
          y = -depth * 14;
          scale = 1 - depth * 0.036;
          opacity = Math.max(0.24, 1 - depth * 0.22);
          interactive = delta < 0.5;
        } else if (delta > -1) {
          const t = 1 + delta; // 0 -> 1 as this layer arrives on top
          const eased = 1 - Math.pow(1 - t, 3);
          y = (1 - eased) * 86;
          scale = 1 + (1 - eased) * 0.025;
          opacity = Math.min(1, t * 1.45);
          interactive = t >= 0.55;
        } else {
          y = 86;
          scale = 1.025;
          opacity = 0;
          interactive = false;
        }

        plate.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
        plate.style.opacity = opacity.toFixed(3);
        plate.style.zIndex = String(10 + i);
        plate.style.pointerEvents = interactive ? 'auto' : 'none';
      });
    }

    function updateFromScroll() {
      scheduled = false;
      if (!desktopStackQuery.matches) {
        applyPlateTransforms(activeIndex);
        return;
      }

      // Batch all DOM reads before any writes
      const vh = window.innerHeight || 800;
      const anchorY = vh * 0.44;
      const centers = steps.map((step) => {
        const r = step.getBoundingClientRect();
        return r.top + r.height * 0.5;
      });

      let progress = 0;
      const lastIdx = centers.length - 1;
      if (anchorY <= centers[0]) {
        progress = 0;
      } else if (anchorY >= centers[lastIdx]) {
        progress = lastIdx;
      } else {
        for (let i = 0; i < lastIdx; i++) {
          if (anchorY >= centers[i] && anchorY <= centers[i + 1]) {
            const span = centers[i + 1] - centers[i] || 1;
            progress = i + (anchorY - centers[i]) / span;
            break;
          }
        }
      }

      applyPlateTransforms(progress);
    }

    function scheduleStackUpdate() {
      if (scheduled || !isObserving) return;
      scheduled = true;
      requestAnimationFrame(updateFromScroll);
    }

    // Activate scroll listener + will-change ONLY while #capacidades is in viewport
    const io = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        stage.classList.toggle('is-observing', visible);
        if (visible && !isObserving) {
          isObserving = true;
          window.addEventListener('scroll', scheduleStackUpdate, { passive: true });
          window.addEventListener('resize', scheduleStackUpdate, { passive: true });
          scheduleStackUpdate();
        } else if (!visible && isObserving) {
          isObserving = false;
          window.removeEventListener('scroll', scheduleStackUpdate);
          window.removeEventListener('resize', scheduleStackUpdate);
        }
      },
      { rootMargin: '160px 0px 160px 0px' }
    );
    io.observe(timeline);

    // Jump buttons: smooth scroll on desktop pointer click, instant jump on keyboard or mobile
    jumpBtns.forEach((btn, idx) => {
      btn.addEventListener('click', (e) => {
        const fromKeyboard = e.detail === 0;
        if (!desktopStackQuery.matches) {
          syncActiveUI(idx);
          applyPlateTransforms(idx);
          return;
        }
        const target = steps[idx];
        if (target) {
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches || fromKeyboard ? 'auto' : 'smooth',
            block: 'center',
          });
        }
      });

      btn.addEventListener('keydown', (e) => {
        let next = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % jumpBtns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + jumpBtns.length) % jumpBtns.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = jumpBtns.length - 1;

        if (next !== null) {
          e.preventDefault();
          jumpBtns[next].focus();
          jumpBtns[next].click();
        }
      });
    });

    desktopStackQuery.addEventListener('change', () => {
      syncActiveUI(activeIndex);
      updateFromScroll();
    });

    reducedMotionQuery.addEventListener('change', () => {
      updateFromScroll();
    });

    syncActiveUI(0);
    updateFromScroll();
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
    initMobileDrawer();
    initScrollSpy();
    initScrollManifesto();
    initProjectFilters();
    initSandwichStack();
    initDiplomaDialog();
    initContactForm();
  });
})();
