#!/usr/bin/env node
/**
 * Pruebas unitarias y de comportamiento real para initCapabilitiesTimeline() en js/main.js
 * Valida la experiencia sticky al scroll en móvil/tablet (< 1024px) y no-regresión en desktop (>= 1024px)
 * usando únicamente Node.js stdlib (node:test, node:assert, node:vm).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const MAIN_JS = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');

class FakeEventTarget {
  constructor() {
    this._listeners = new Map();
  }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, new Set());
    this._listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) {
    this._listeners.get(type)?.delete(fn);
  }
  dispatchEvent(event) {
    const set = this._listeners.get(event.type);
    if (set) {
      for (const fn of [...set]) fn.call(this, event);
    }
  }
}

class FakeElement extends FakeEventTarget {
  constructor(tag, { id = '', className = '', attrs = {} } = {}) {
    super();
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.className = className;
    this.dataset = {};
    this._attrs = new Map();
    for (const [k, v] of Object.entries(attrs)) {
      this._attrs.set(k, String(v));
      if (k.startsWith('data-')) {
        const camel = k.slice(5).replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
        this.dataset[camel] = String(v);
      }
    }
    this.textContent = '';
    this.children = [];
    this.parentNode = null;
    this.style = { transform: '', opacity: '' };
    this._rect = { top: 0, left: 0, width: 390, height: 3714 };
    this.classList = {
      add: (...cls) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cls.forEach((c) => set.add(c));
        this.className = [...set].join(' ');
      },
      remove: (...cls) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        cls.forEach((c) => set.delete(c));
        this.className = [...set].join(' ');
      },
      toggle: (c, force) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        const next = force === undefined ? !set.has(c) : Boolean(force);
        if (next) set.add(c);
        else set.delete(c);
        this.className = [...set].join(' ');
        return next;
      },
      contains: (c) => this.className.split(/\s+/).includes(c),
    };
  }

  appendChild(child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  setAttribute(k, v) {
    this._attrs.set(k, String(v));
  }

  getAttribute(k) {
    return this._attrs.has(k) ? this._attrs.get(k) : null;
  }

  removeAttribute(k) {
    this._attrs.delete(k);
  }

  focus() {}

  getBoundingClientRect() {
    return this._rect;
  }

  matches(selector) {
    if (selector === '[data-stack-step]') return 'stackStep' in this.dataset;
    if (selector === '.stack-jump-btn') return this.classList.contains('stack-jump-btn');
    if (selector === '[data-stack-plate]') return 'stackPlate' in this.dataset;
    return false;
  }

  querySelectorAll(selector) {
    const out = [];
    const walk = (node) => {
      for (const child of node.children) {
        if (child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

function createCapabilitiesHarness({
  isDesktop = false,
  supportsScrollTimeline = false,
  reducedMotion = false,
  viewportHeight = 844,
  trackHeight = 3714,
} = {}) {
  const doc = new FakeEventTarget();
  doc.hidden = false;
  doc.body = new FakeElement('body');

  const timeline = new FakeElement('div', { id: 'stack-timeline', className: 'capabilities-track', attrs: { 'data-active-step': '0' } });
  timeline._rect = { top: 0, left: 0, width: isDesktop ? 1440 : 390, height: trackHeight };

  const stage = new FakeElement('div', { id: 'stack-stage', className: 'iso-stack-stage' });
  const isoCanvas = new FakeElement('div', { id: 'cap-iso-canvas', className: 'cap-iso-canvas' });
  const railFill = new FakeElement('div', { id: 'cap-rail-fill', className: 'cap-rail-fill' });
  const mobileProgress = new FakeElement('div', { id: 'cap-mobile-progress', className: 'cap-mobile-progress-fill' });
  const mobileStepCode = new FakeElement('span', { id: 'cap-mobile-step-code' });
  const mobileStepLabel = new FakeElement('span', { id: 'cap-mobile-step-label' });
  const stackCounter = new FakeElement('span', { id: 'stack-counter' });
  const liveStatus = new FakeElement('p', { id: 'capabilities-live-status' });

  const steps = [];
  const triggers = [];
  const plates = [];

  for (let i = 0; i < 5; i++) {
    const step = new FakeElement('div', { className: 'cap-step-item', attrs: { 'data-stack-step': String(i), 'data-active': 'false' } });
    const trigger = new FakeElement('button', { className: 'stack-jump-btn cap-step-trigger', attrs: { 'data-stack-jump': String(i), 'aria-expanded': 'false' } });
    trigger._rect = { top: 100 + i * 36, left: 40, width: 200, height: 32 };
    step.appendChild(trigger);
    timeline.appendChild(step);
    steps.push(step);
    triggers.push(trigger);

    const plate = new FakeElement('div', { className: 'stack-plate iso-plate', attrs: { 'data-stack-plate': String(i), 'data-plate-active': 'false' } });
    stage.appendChild(plate);
    plates.push(plate);
  }

  const byId = new Map([
    ['stack-timeline', timeline],
    ['stack-stage', stage],
    ['cap-iso-canvas', isoCanvas],
    ['cap-rail-fill', railFill],
    ['cap-mobile-progress', mobileProgress],
    ['cap-mobile-step-code', mobileStepCode],
    ['cap-mobile-step-label', mobileStepLabel],
    ['stack-counter', stackCounter],
    ['capabilities-live-status', liveStatus],
  ]);

  doc.getElementById = (id) => byId.get(id) || null;
  doc.querySelectorAll = () => [];
  doc.querySelector = () => null;

  const ioObservers = [];
  class MockIntersectionObserver {
    constructor(cb) {
      this._cb = cb;
      this._targets = [];
      ioObservers.push(this);
    }
    observe(target) {
      this._targets.push(target);
    }
    trigger(isIntersecting) {
      this._cb([{ target: this._targets[0], isIntersecting }]);
    }
  }

  const mqlReduced = {
    matches: reducedMotion,
    _listeners: [],
    addEventListener(_t, fn) {
      this._listeners.push(fn);
    },
    setMatches(val) {
      this.matches = val;
      for (const fn of this._listeners) fn({ matches: val });
    },
  };

  const mqlDesktop = {
    matches: isDesktop,
    _listeners: [],
    addEventListener(_t, fn) {
      this._listeners.push(fn);
    },
    setMatches(val) {
      this.matches = val;
      for (const fn of this._listeners) fn({ matches: val });
    },
  };

  const mqlFine = { matches: isDesktop, addEventListener() {} };

  let nextRafId = 1;
  let rafQueue = new Map();
  const scrollCalls = [];

  const windowObj = new FakeEventTarget();
  Object.assign(windowObj, {
    document: doc,
    innerHeight: viewportHeight,
    scrollY: 0,
    CSS: {
      supports: (q) => (String(q).includes('animation-timeline') ? supportsScrollTimeline : true),
    },
    HTMLDialogElement: function HTMLDialogElement() {},
    Element: function Element() {},
    matchMedia: (q) => {
      if (q.includes('prefers-reduced-motion')) return mqlReduced;
      if (q.includes('min-width: 1024px')) return mqlDesktop;
      return mqlFine;
    },
    IntersectionObserver: MockIntersectionObserver,
    requestAnimationFrame: (fn) => {
      const id = nextRafId++;
      rafQueue.set(id, fn);
      return id;
    },
    cancelAnimationFrame: (id) => {
      rafQueue.delete(id);
    },
    scrollTo: (opts) => {
      scrollCalls.push(opts);
    },
    setTimeout,
    clearTimeout,
  });
  windowObj.HTMLDialogElement.prototype = { closedBy: 'any' };

  const sandbox = {
    window: windowObj,
    document: doc,
    CSS: windowObj.CSS,
    HTMLDialogElement: windowObj.HTMLDialogElement,
    Element: windowObj.Element,
    IntersectionObserver: MockIntersectionObserver,
    requestAnimationFrame: windowObj.requestAnimationFrame,
    cancelAnimationFrame: windowObj.cancelAnimationFrame,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Number,
    Math,
    String,
    Array,
    Boolean,
    Promise,
    console,
  };
  sandbox.globalThis = sandbox;

  vm.runInNewContext(MAIN_JS, sandbox, { filename: 'js/main.js' });
  doc.dispatchEvent({ type: 'DOMContentLoaded' });

  const timelineIO = ioObservers.find((o) => o._targets.includes(timeline));

  function flushRaf(maxFrames = 120) {
    let frames = 0;
    while (rafQueue.size > 0 && frames < maxFrames) {
      const batch = [...rafQueue.values()];
      rafQueue.clear();
      for (const fn of batch) fn(frames * 16);
      frames += 1;
    }
    return frames;
  }

  function scrollToProgress(progress) {
    const span = trackHeight - viewportHeight;
    timeline._rect.top = -(progress * span);
    windowObj.scrollY = progress * span;
    windowObj.dispatchEvent({ type: 'scroll' });
    flushRaf();
  }

  return {
    timeline,
    stage,
    steps,
    triggers,
    plates,
    railFill,
    mobileProgress,
    mobileStepCode,
    mobileStepLabel,
    stackCounter,
    liveStatus,
    mqlReduced,
    mqlDesktop,
    scrollCalls,
    setVisible(v) {
      timelineIO.trigger(v);
      flushRaf();
    },
    scrollToProgress,
    flushRaf,
  };
}

test('Móvil (< 1024px) sin view-timeline nativo sincroniza los 6 estados (00..05), placas 3D y barra carmesí al hacer scroll', () => {
  const h = createCapabilitiesHarness({ isDesktop: false, supportsScrollTimeline: false });
  assert.equal(h.timeline.dataset.activeStep, '0');
  assert.equal(h.mobileStepCode.textContent, '00 / 05');
  assert.equal(h.mobileStepLabel.textContent, 'Vista general');

  h.setVisible(true);
  assert.equal(h.stage.classList.contains('is-observing'), true);

  const expectations = [
    { progress: 0.24, step: '1', code: '01 / 05', label: 'Seguridad', plateIdx: 0 },
    { progress: 0.43, step: '2', code: '02 / 05', label: 'Persistencia', plateIdx: 1 },
    { progress: 0.62, step: '3', code: '03 / 05', label: 'Cómputo', plateIdx: 2 },
    { progress: 0.81, step: '4', code: '04 / 05', label: 'Conectividad', plateIdx: 3 },
    { progress: 0.96, step: '5', code: '05 / 05', label: 'Embebidos', plateIdx: 4 },
  ];

  for (const exp of expectations) {
    h.scrollToProgress(exp.progress);
    assert.equal(h.timeline.dataset.activeStep, exp.step);
    assert.equal(h.mobileStepCode.textContent, exp.code);
    assert.equal(h.mobileStepLabel.textContent, exp.label);
    assert.equal(h.steps[exp.plateIdx].dataset.active, 'true');
    assert.equal(h.plates[exp.plateIdx].dataset.plateActive, 'true');
    assert.match(h.plates[exp.plateIdx].style.transform, /^translate3d\(/, 'Fallback JS debe mover las placas');
    assert.match(h.mobileProgress.style.transform, /^scaleX\(/, 'Fallback JS debe escalar la barra carmesí');
  }

  // Al salir del viewport, detiene la observación y la animación activa
  h.setVisible(false);
  assert.equal(h.stage.classList.contains('is-observing'), false);
});

test('Móvil/Tablet con CSS view-timeline nativo no escribe estilos inline en placas ni barra de progreso', () => {
  const h = createCapabilitiesHarness({ isDesktop: false, supportsScrollTimeline: true });
  h.setVisible(true);
  h.scrollToProgress(0.62);

  assert.equal(h.timeline.dataset.activeStep, '3');
  assert.equal(h.mobileStepCode.textContent, '03 / 05');
  assert.equal(h.mobileStepLabel.textContent, 'Cómputo');
  assert.equal(h.plates[2].dataset.plateActive, 'true');
  assert.equal(h.plates[2].style.transform, '', 'No debe interferir con animation-timeline CSS nativo');
  assert.equal(h.mobileProgress.style.transform, '', 'La barra carmesí corre en compositor GPU nativo');
});

test('prefers-reduced-motion en móvil mantiene sincronización de capítulos y escala discreta en barra sin mover placas', () => {
  const h = createCapabilitiesHarness({ isDesktop: false, supportsScrollTimeline: true, reducedMotion: true });
  h.setVisible(true);
  h.scrollToProgress(0.81);

  assert.equal(h.timeline.dataset.activeStep, '4');
  assert.equal(h.mobileStepCode.textContent, '04 / 05');
  assert.equal(h.mobileStepLabel.textContent, 'Conectividad');
  assert.equal(h.mobileProgress.style.transform, 'scaleX(0.80)');
  assert.equal(h.plates[3].style.transform, '', 'Reduced motion no debe aplicar traslaciones inline a las placas');
});

test('No-regresión Desktop (>= 1024px): riel vertical, contador y triggers mantienen su comportamiento exacto', () => {
  const h = createCapabilitiesHarness({ isDesktop: true, supportsScrollTimeline: false, viewportHeight: 900, trackHeight: 5040 });
  h.setVisible(true);
  h.scrollToProgress(0.43);

  assert.equal(h.timeline.dataset.activeStep, '2');
  assert.equal(h.stackCounter.textContent, '02 / 05');
  assert.equal(h.steps[0].dataset.completed, 'true');
  assert.equal(h.steps[1].dataset.active, 'true');
  assert.equal(h.triggers[1].getAttribute('aria-current'), 'step');
  assert.match(h.railFill.style.transform, /^scaleY\(/);

  // Al cambiar dinámicamente a móvil y volver a desktop, sigue sincronizado sin romper estado
  h.mqlDesktop.setMatches(false);
  h.scrollToProgress(0.62);
  assert.equal(h.timeline.dataset.activeStep, '3');
  assert.equal(h.mobileStepLabel.textContent, 'Cómputo');

  h.mqlDesktop.setMatches(true);
  assert.equal(h.timeline.dataset.activeStep, '3');
  assert.equal(h.stackCounter.textContent, '03 / 05');
});
