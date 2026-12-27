#!/usr/bin/env node
/**
 * Pruebas unitarias y de comportamiento real para initToolsMarquee() en js/main.js
 * Ejecuta el código real de producción sobre un entorno DOM simulado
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
const INDEX_HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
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
  constructor(tag, { id = '', className = '', attrs = {}, rectWidth = 0 } = {}) {
    super();
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.className = className;
    this._attrs = { ...attrs };
    this._rectWidth = rectWidth;
    this.children = [];
    this.parentNode = null;
    this._props = new Map();
    this.style = {
      setProperty: (k, v) => this._props.set(k, String(v)),
      getPropertyValue: (k) => this._props.get(k) || '',
      removeProperty: (k) => this._props.delete(k),
    };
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

  getBoundingClientRect() {
    return { width: this._rectWidth, height: 76, top: 0, left: 0 };
  }

  matches(selector) {
    if (selector === '.tools-lane') return this.classList.contains('tools-lane');
    if (selector === '.tools-lane-track') return this.classList.contains('tools-lane-track');
    if (selector === '.tools-lane-group:not([data-marquee-clone])') {
      return this.classList.contains('tools-lane-group') && !('data-marquee-clone' in this._attrs);
    }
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

function createMarqueeHarness({ reducedMotion = false, leftWidth = 2140.5, rightWidth = 1984.25 } = {}) {
  const doc = new FakeEventTarget();
  doc.hidden = false;
  doc.body = new FakeElement('body');

  let resolveFonts;
  doc.fonts = {
    ready: new Promise((resolve) => {
      resolveFonts = resolve;
    }),
  };

  const band = new FakeElement('div', { id: 'tools-marquee', className: 'tools-ribbon-band' });

  const laneLeft = new FakeElement('div', { className: 'tools-lane tools-lane--left', attrs: { 'data-marquee-lane': 'left' } });
  const trackLeft = new FakeElement('div', { className: 'tools-lane-track' });
  const groupLeft = new FakeElement('ul', { className: 'tools-lane-group', rectWidth: leftWidth });
  const cloneLeft1 = new FakeElement('ul', { className: 'tools-lane-group', attrs: { 'data-marquee-clone': 'true', 'aria-hidden': 'true' }, rectWidth: leftWidth });
  trackLeft.appendChild(groupLeft);
  trackLeft.appendChild(cloneLeft1);
  laneLeft.appendChild(trackLeft);

  const laneRight = new FakeElement('div', { className: 'tools-lane tools-lane--right', attrs: { 'data-marquee-lane': 'right' } });
  const trackRight = new FakeElement('div', { className: 'tools-lane-track' });
  const groupRight = new FakeElement('ul', { className: 'tools-lane-group', rectWidth: rightWidth });
  const cloneRight1 = new FakeElement('ul', { className: 'tools-lane-group', attrs: { 'data-marquee-clone': 'true', 'aria-hidden': 'true' }, rectWidth: rightWidth });
  trackRight.appendChild(groupRight);
  trackRight.appendChild(cloneRight1);
  laneRight.appendChild(trackRight);

  band.appendChild(laneLeft);
  band.appendChild(laneRight);

  doc.getElementById = (id) => (id === 'tools-marquee' ? band : null);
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

  const roObservers = [];
  class MockResizeObserver {
    constructor(cb) {
      this._cb = cb;
      this._targets = [];
      roObservers.push(this);
    }
    observe(target) {
      this._targets.push(target);
    }
    trigger() {
      this._cb([{ target: this._targets[0] }]);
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

  const mqlDesktop = { matches: true, addEventListener() {} };

  const windowObj = new FakeEventTarget();
  Object.assign(windowObj, {
    document: doc,
    CSS: { supports: () => true },
    HTMLDialogElement: function HTMLDialogElement() {},
    Element: function Element() {},
    matchMedia: (q) => (q.includes('prefers-reduced-motion') ? mqlReduced : mqlDesktop),
    IntersectionObserver: MockIntersectionObserver,
    ResizeObserver: MockResizeObserver,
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
    Element: windowObj.Element,
    IntersectionObserver: MockIntersectionObserver,
    ResizeObserver: MockResizeObserver,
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

  const marqueeIO = ioObservers.find((o) => o._targets.includes(band));
  const marqueeRO = roObservers.find((o) => o._targets.includes(band));

  return {
    band,
    trackLeft,
    trackRight,
    groupLeft,
    groupRight,
    doc,
    mqlReduced,
    resolveFonts,
    setInView(visible) {
      marqueeIO.trigger(visible);
    },
    triggerResize(newLeftW, newRightW) {
      groupLeft._rectWidth = newLeftW;
      groupRight._rectWidth = newRightW;
      marqueeRO.trigger();
    },
  };
}

test('Arranca pausado fuera de pantalla y activa el movimiento automático al entrar en viewport', () => {
  const h = createMarqueeHarness();
  assert.equal(h.band.classList.contains('is-marquee-paused'), true, 'No debe animar fuera de pantalla');

  h.setInView(true);
  assert.equal(h.band.classList.contains('is-marquee-paused'), false, 'Debe arrancar automáticamente al ser visible');

  h.setInView(false);
  assert.equal(h.band.classList.contains('is-marquee-paused'), true, 'Debe pausarse al salir de pantalla');
});

test('Calcula desplazamientos subpíxel exactos (--marquee-shift) para bucle infinito sin salto', async () => {
  const h = createMarqueeHarness({ leftWidth: 2140.5, rightWidth: 1984.25 });
  assert.equal(h.trackLeft.style.getPropertyValue('--marquee-shift'), '-2140.50px');
  assert.equal(h.trackRight.style.getPropertyValue('--marquee-shift'), '-1984.25px');

  // Redimensionar recalcula ambos carriles con precisión
  h.triggerResize(1620.4, 1510.8);
  assert.equal(h.trackLeft.style.getPropertyValue('--marquee-shift'), '-1620.40px');
  assert.equal(h.trackRight.style.getPropertyValue('--marquee-shift'), '-1510.80px');

  // Tras cargar fuentes web (Saira), recalcula el ancho real
  h.groupLeft._rectWidth = 1712.0;
  h.groupRight._rectWidth = 1598.5;
  h.resolveFonts();
  await h.doc.fonts.ready;
  assert.equal(h.trackLeft.style.getPropertyValue('--marquee-shift'), '-1712.00px');
  assert.equal(h.trackRight.style.getPropertyValue('--marquee-shift'), '-1598.50px');
});

test('Se pausa automáticamente cuando la pestaña pasa a segundo plano (visibilitychange)', () => {
  const h = createMarqueeHarness();
  h.setInView(true);
  assert.equal(h.band.classList.contains('is-marquee-paused'), false);

  h.doc.hidden = true;
  h.doc.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.band.classList.contains('is-marquee-paused'), true);

  h.doc.hidden = false;
  h.doc.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.band.classList.contains('is-marquee-paused'), false);
});

test('Con prefers-reduced-motion mantiene el desplazamiento suave y exacto (desacelerado por CSS)', () => {
  const h = createMarqueeHarness({ reducedMotion: true });
  h.setInView(true);
  assert.equal(h.band.classList.contains('is-marquee-paused'), false);
  assert.equal(h.trackLeft.style.getPropertyValue('--marquee-shift'), '-2140.50px');
  assert.equal(h.trackRight.style.getPropertyValue('--marquee-shift'), '-1984.25px');
});

test('Integridad de index.html: 20 <symbol> SVG válidos (incl. Cloudflare y UFW), solo icono+nombre y cero botones', () => {
  const start = INDEX_HTML.indexOf('id="tools-marquee"');
  const end = INDEX_HTML.indexOf('id="experiencia"');
  assert.ok(start !== -1 && end > start, 'Debe existir la sección #tools-marquee antes de #experiencia');
  const section = INDEX_HTML.slice(start, end);

  assert.doesNotMatch(section, /<button\b/i, 'No debe existir ningún botón de movimiento ni pausa');
  assert.doesNotMatch(section, /tool-card-role|tools-carousel-markers|tools-carousel-counter/, 'No debe existir chrome genérico ni subtítulos');

  const symbols = [...section.matchAll(/<symbol id="(icon-tool-[a-z0-9-]+)" viewBox="([^"]+)">\s*<path\s+d="([^"]+)"\s*\/>\s*<\/symbol>/g)];
  assert.equal(symbols.length, 20, 'Deben definirse exactamente 20 iconos en el sprite SVG');
  const ids = new Set(symbols.map(([, id]) => id));
  assert.ok(ids.has('icon-tool-cloudflare'), 'Debe incluir el icono SVG de Cloudflare');
  assert.ok(ids.has('icon-tool-ufw'), 'Debe incluir el icono SVG de UFW');
  for (const [, id, viewBox, d] of symbols) {
    assert.equal(viewBox, '0 0 24 24', `viewBox inválido en ${id}`);
    assert.ok(d.length > 80, `Path demasiado corto en ${id}`);
    assert.match(d, /^[Mm]/, `Path debe iniciar con M/m en ${id}`);
    assert.doesNotMatch(d, /NaN|undefined|null/, `Coordenadas inválidas en ${id}`);
  }
});
