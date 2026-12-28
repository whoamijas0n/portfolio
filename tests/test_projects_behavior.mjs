#!/usr/bin/env node
/**
 * Pruebas unitarias y de comportamiento real para initProjectFilters() en js/main.js
 * Valida filtrado, sincronización de contador y data-active-filter, navegación por
 * teclado (flechas/Home/End), scrollIntoView y fallback IntersectionObserver de fades.
 * (Node.js stdlib puro: node:test, node:assert, node:vm).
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
  constructor(tag, { id = '', className = '', dataset = {}, attrs = {} } = {}) {
    super();
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.className = className;
    this.dataset = { ...dataset };
    this._attrs = { ...attrs };
    this.hidden = false;
    this.textContent = '';
    this.scrollIntoViewCalls = [];
    this.animateCalls = [];
    this._focused = false;
    this.classList = {
      toggle: (cls, force) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean));
        const next = force === undefined ? !set.has(cls) : Boolean(force);
        if (next) set.add(cls);
        else set.delete(cls);
        this.className = [...set].join(' ');
        return next;
      },
      contains: (cls) => this.className.split(/\s+/).includes(cls),
    };
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this._attrs, name) ? this._attrs[name] : null;
  }

  setAttribute(name, val) {
    this._attrs[name] = String(val);
  }

  scrollIntoView(opts) {
    this.scrollIntoViewCalls.push(opts);
  }

  getBoundingClientRect() {
    return { left: 0, top: 0, width: 400, height: 320 };
  }

  animate(keyframes, options) {
    this.animateCalls.push({ keyframes, options });
    return { cancel() {} };
  }
}

const PROJECT_FIXTURES = [
  { name: 'DragonFly', categories: 'security', featured: 'true' },
  { name: 'LazyScale', categories: 'infra dev' },
  { name: 'Blockpass', categories: 'security dev' },
  { name: 'REI Hub', categories: 'hardware infra' },
  { name: 'Soranin', categories: 'security' },
  { name: 'konnet', categories: 'infra dev' },
  { name: 'ServoPipe', categories: 'hardware dev' },
  { name: 'FiExpress', categories: 'hardware dev' },
  { name: 'HandTalk', categories: 'dev' },
];

function createProjectsHarness({ supportsScrollTimeline = true, reducedMotion = false } = {}) {
  const doc = new FakeEventTarget();
  doc.hidden = false;
  doc.body = new FakeElement('body');
  doc.activeElement = null;

  const rail = new FakeElement('div', { id: 'projects-filter-rail' });
  const scroller = new FakeElement('div', { id: 'projects-filter-scroller' });
  const grid = new FakeElement('div', { id: 'projects-grid', dataset: { activeFilter: 'all' } });
  const status = new FakeElement('p', { id: 'projects-live-status' });
  const visibleCountEl = new FakeElement('strong', { id: 'projects-visible-count' });
  visibleCountEl.textContent = '9';

  const filters = ['all', 'security', 'infra', 'hardware', 'dev'];
  const buttons = filters.map((f, idx) => {
    const btn = new FakeElement('button', {
      className: 'project-filter-btn',
      dataset: { filter: f },
      attrs: { 'aria-pressed': String(idx === 0) },
    });
    btn.focus = () => {
      doc.activeElement = btn;
    };
    return btn;
  });

  const cards = PROJECT_FIXTURES.map((item) => new FakeElement('article', {
    className: 'project-card',
    dataset: { categories: item.categories, ...(item.featured ? { featured: item.featured } : {}) },
  }));

  const byId = {
    'projects-filter-rail': rail,
    'projects-filter-scroller': scroller,
    'projects-grid': grid,
    'projects-live-status': status,
    'projects-visible-count': visibleCountEl,
  };

  doc.getElementById = (id) => byId[id] || null;
  doc.querySelectorAll = (sel) => {
    if (sel === '.project-filter-btn') return buttons;
    if (sel === '.project-card') return cards;
    return [];
  };
  doc.querySelector = () => null;

  const ioInstances = [];
  class MockIntersectionObserver {
    constructor(cb, opts) {
      this._cb = cb;
      this._opts = opts;
      this._targets = [];
      ioInstances.push(this);
    }
    observe(target) {
      this._targets.push(target);
    }
    trigger(entries) {
      this._cb(entries);
    }
  }

  const mqlReduced = { matches: reducedMotion, addEventListener() {} };
  const mqlDesktop = { matches: true, addEventListener() {} };

  function FakeElementCtor() {}
  FakeElementCtor.prototype.animate = () => ({ cancel() {} });

  const windowObj = new FakeEventTarget();
  Object.assign(windowObj, {
    document: doc,
    CSS: {
      supports: (prop, val) => {
        if (prop === 'animation-timeline' && val === 'scroll(self inline)') {
          return supportsScrollTimeline;
        }
        return true;
      },
    },
    HTMLDialogElement: function HTMLDialogElement() {},
    Element: FakeElementCtor,
    matchMedia: (q) => (q.includes('prefers-reduced-motion') ? mqlReduced : mqlDesktop),
    IntersectionObserver: MockIntersectionObserver,
    requestAnimationFrame: (fn) => fn(0),
    cancelAnimationFrame() {},
    setTimeout,
    clearTimeout,
  });
  windowObj.HTMLDialogElement.prototype = { closedBy: 'any' };

  const sandbox = {
    window: windowObj,
    document: doc,
    CSS: windowObj.CSS,
    HTMLDialogElement: windowObj.HTMLDialogElement,
    Element: FakeElementCtor,
    IntersectionObserver: MockIntersectionObserver,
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

  return { doc, rail, scroller, grid, status, visibleCountEl, buttons, cards, ioInstances };
}

test('Filtra proyectos correctamente, sincroniza data-active-filter, contador visible y aria-live', () => {
  const h = createProjectsHarness();

  // Seguridad -> 3 proyectos (DragonFly, Blockpass, Soranin)
  h.buttons[1].dispatchEvent({ type: 'click' });
  assert.equal(h.grid.dataset.activeFilter, 'security');
  assert.equal(h.buttons[1].getAttribute('aria-pressed'), 'true');
  assert.equal(h.buttons[0].getAttribute('aria-pressed'), 'false');
  assert.equal(h.cards.filter((c) => !c.hidden).length, 3);
  assert.equal(h.visibleCountEl.textContent, '3');
  assert.match(h.status.textContent, /Mostrando 3 de 9 proyectos/);
  assert.equal(h.buttons[1].scrollIntoViewCalls.length, 1);

  // Dev e IA -> 6 proyectos
  h.buttons[4].dispatchEvent({ type: 'click' });
  assert.equal(h.grid.dataset.activeFilter, 'dev');
  assert.equal(h.cards.filter((c) => !c.hidden).length, 6);
  assert.equal(h.visibleCountEl.textContent, '6');

  // Todos -> 9 proyectos
  h.buttons[0].dispatchEvent({ type: 'click' });
  assert.equal(h.grid.dataset.activeFilter, 'all');
  assert.equal(h.cards.filter((c) => !c.hidden).length, 9);
  assert.equal(h.visibleCountEl.textContent, '9');
});

test('Navegación por teclado (ArrowRight, ArrowLeft, End, Home) mueve foco y aplica filtro al instante', () => {
  const h = createProjectsHarness();
  h.buttons[0].focus();

  let prevented = false;
  h.rail.dispatchEvent({
    type: 'keydown',
    key: 'ArrowRight',
    preventDefault() { prevented = true; },
  });
  assert.equal(prevented, true);
  assert.equal(h.doc.activeElement, h.buttons[1]);
  assert.equal(h.grid.dataset.activeFilter, 'security');
  // Keyboard-initiated filter change skips FLIP animation (instant feedback)
  assert.equal(h.cards.every((c) => c.animateCalls.length === 0), true);

  h.rail.dispatchEvent({ type: 'keydown', key: 'End', preventDefault() {} });
  assert.equal(h.doc.activeElement, h.buttons[4]);
  assert.equal(h.grid.dataset.activeFilter, 'dev');

  h.rail.dispatchEvent({ type: 'keydown', key: 'Home', preventDefault() {} });
  assert.equal(h.doc.activeElement, h.buttons[0]);
  assert.equal(h.grid.dataset.activeFilter, 'all');
});

test('Fallback IntersectionObserver activa .more-start y .more-end sin animation-timeline: scroll()', () => {
  const h = createProjectsHarness({ supportsScrollTimeline: false });
  const fadeIO = h.ioInstances.find((io) => io._opts?.root === h.scroller);
  assert.ok(fadeIO, 'Debe instanciarse IntersectionObserver para fades laterales cuando falta scroll(self inline)');

  fadeIO.trigger([
    { target: h.buttons[0], intersectionRatio: 1 },
    { target: h.buttons[4], intersectionRatio: 0.4 },
  ]);
  assert.equal(h.scroller.classList.contains('more-start'), false);
  assert.equal(h.scroller.classList.contains('more-end'), true);

  fadeIO.trigger([
    { target: h.buttons[0], intersectionRatio: 0.2 },
    { target: h.buttons[4], intersectionRatio: 1 },
  ]);
  assert.equal(h.scroller.classList.contains('more-start'), true);
  assert.equal(h.scroller.classList.contains('more-end'), false);
});
