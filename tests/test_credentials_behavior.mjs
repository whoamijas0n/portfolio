#!/usr/bin/env node
/**
 * Pruebas unitarias y de comportamiento real para initCredentialsBlueprint()
 * y el fallback de .cred-paper-sheet en js/main.js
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

function createClassList(initial = '') {
  let cls = initial;
  return {
    add: (...names) => {
      const set = new Set(cls.split(/\s+/).filter(Boolean));
      names.forEach((n) => set.add(n));
      cls = [...set].join(' ');
    },
    remove: (...names) => {
      const set = new Set(cls.split(/\s+/).filter(Boolean));
      names.forEach((n) => set.delete(n));
      cls = [...set].join(' ');
    },
    toggle: (n, force) => {
      const set = new Set(cls.split(/\s+/).filter(Boolean));
      const next = force === undefined ? !set.has(n) : Boolean(force);
      if (next) set.add(n);
      else set.delete(n);
      cls = [...set].join(' ');
      return next;
    },
    contains: (n) => cls.split(/\s+/).includes(n),
    toString: () => cls,
  };
}

function createMockCtx() {
  const stats = {
    clearRect: 0,
    stroke: 0,
    strokeRect: 0,
    fill: 0,
    fillRect: 0,
    arc: 0,
    lineTo: 0,
    moveTo: 0,
    invalidCoords: 0,
    strokeStyles: new Set(),
    fillStyles: new Set(),
  };

  function checkNums(...vals) {
    for (const v of vals) {
      if (!Number.isFinite(v)) stats.invalidCoords += 1;
    }
  }

  let _strokeStyle = '';
  let _fillStyle = '';

  const ctx = {
    lineWidth: 1,
    get strokeStyle() {
      return _strokeStyle;
    },
    set strokeStyle(v) {
      _strokeStyle = String(v);
      stats.strokeStyles.add(_strokeStyle);
    },
    get fillStyle() {
      return _fillStyle;
    },
    set fillStyle(v) {
      _fillStyle = String(v);
      stats.fillStyles.add(_fillStyle);
    },
    setTransform(...args) {
      checkNums(...args);
    },
    clearRect(x, y, w, h) {
      checkNums(x, y, w, h);
      stats.clearRect += 1;
    },
    beginPath() {},
    moveTo(x, y) {
      checkNums(x, y);
      stats.moveTo += 1;
    },
    lineTo(x, y) {
      checkNums(x, y);
      stats.lineTo += 1;
    },
    stroke() {
      stats.stroke += 1;
    },
    strokeRect(x, y, w, h) {
      checkNums(x, y, w, h);
      stats.strokeRect += 1;
    },
    fill() {
      stats.fill += 1;
    },
    fillRect(x, y, w, h) {
      checkNums(x, y, w, h);
      stats.fillRect += 1;
    },
    arc(x, y, r, s, e) {
      checkNums(x, y, r, s, e);
      stats.arc += 1;
    },
  };

  return { ctx, stats };
}

function createCredentialsHarness({
  reducedMotion = false,
  forcedColors = false,
  supportsViewTimeline = true,
  initialInView = false,
  viewportW = 1440,
  viewportH = 900,
} = {}) {
  const doc = new FakeEventTarget();
  doc.hidden = false;
  doc.body = { appendChild() {}, removeChild() {} };

  const { ctx, stats } = createMockCtx();

  const section = {
    id: 'credenciales',
    getBoundingClientRect: () => ({
      top: initialInView ? 0 : 2500,
      bottom: initialInView ? 1800 : 4300,
      width: viewportW,
      height: 1800,
    }),
  };

  const canvas = {
    id: 'credentials-blueprint-canvas',
    clientWidth: viewportW,
    clientHeight: viewportH,
    width: 0,
    height: 0,
    getContext: (type) => (type === '2d' ? ctx : null),
  };

  const paperSheet = {
    classList: createClassList('cred-paper-sheet'),
  };

  doc.getElementById = (id) => {
    if (id === 'credenciales') return section;
    if (id === 'credentials-blueprint-canvas') return canvas;
    return null;
  };
  doc.querySelector = (sel) => (sel === '.cred-paper-sheet' ? paperSheet : null);
  doc.querySelectorAll = () => [];

  const ioObservers = [];
  class MockIntersectionObserver {
    constructor(cb) {
      this._cb = cb;
      this._targets = [];
      this.disconnected = false;
      ioObservers.push(this);
    }
    observe(target) {
      this._targets.push(target);
    }
    unobserve(target) {
      this._targets = this._targets.filter((t) => t !== target);
    }
    disconnect() {
      this.disconnected = true;
    }
    trigger(isIntersecting) {
      if (this.disconnected) return;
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

  function makeMql(initial) {
    return {
      matches: initial,
      _listeners: [],
      addEventListener(_t, fn) {
        this._listeners.push(fn);
      },
      setMatches(val) {
        this.matches = val;
        for (const fn of this._listeners) fn({ matches: val });
      },
    };
  }

  const mqlReduced = makeMql(reducedMotion);
  const mqlForced = makeMql(forcedColors);
  const mqlDesktop = makeMql(true);

  let nextRafId = 1;
  const pendingRafs = new Map();
  let rafScheduledCount = 0;
  let rafCancelledCount = 0;

  function requestAnimationFrame(fn) {
    const id = nextRafId++;
    rafScheduledCount += 1;
    pendingRafs.set(id, fn);
    return id;
  }

  function cancelAnimationFrame(id) {
    if (pendingRafs.delete(id)) {
      rafCancelledCount += 1;
    }
  }

  function stepFrame(now = 16.67) {
    const entries = [...pendingRafs.entries()];
    pendingRafs.clear();
    for (const [, fn] of entries) fn(now);
  }

  const windowObj = new FakeEventTarget();
  Object.assign(windowObj, {
    document: doc,
    innerWidth: viewportW,
    innerHeight: viewportH,
    devicePixelRatio: 2,
    CSS: {
      supports: (expr) => {
        if (typeof expr === 'string' && expr.includes('animation-timeline')) {
          return supportsViewTimeline;
        }
        return true;
      },
    },
    HTMLDialogElement: function HTMLDialogElement() {},
    Element: function Element() {},
    matchMedia: (q) => {
      if (q.includes('prefers-reduced-motion')) return mqlReduced;
      if (q.includes('forced-colors')) return mqlForced;
      return mqlDesktop;
    },
    IntersectionObserver: MockIntersectionObserver,
    ResizeObserver: MockResizeObserver,
    requestAnimationFrame,
    cancelAnimationFrame,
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
    requestAnimationFrame,
    cancelAnimationFrame,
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

  // Blueprint observer is registered after reveal fallback observer (when present)
  const credIOs = ioObservers.filter((o) => o._targets.includes(section));
  const blueprintIO = credIOs.at(-1);
  const sheetIO = supportsViewTimeline || reducedMotion ? null : credIOs[0];

  return {
    doc,
    canvas,
    paperSheet,
    stats,
    mqlReduced,
    mqlForced,
    blueprintIO,
    sheetIO,
    stepFrame,
    get pendingRafCount() {
      return pendingRafs.size;
    },
    get rafScheduledCount() {
      return rafScheduledCount;
    },
    get rafCancelledCount() {
      return rafCancelledCount;
    },
  };
}

test('Blueprint arranca pausado fuera de pantalla, anima al entrar y pausa al salir o en pestaña oculta', () => {
  const h = createCredentialsHarness({ initialInView: false });

  // Snapshot inicial dibujado al resize, pero 0 rAF corriendo fuera de pantalla
  assert.equal(h.pendingRafCount, 0, 'No debe mantener rAF activo fuera de pantalla');
  assert.ok(h.stats.stroke > 0 && h.stats.strokeRect > 0 && h.stats.arc > 0, 'Debe renderizar retícula, cuadros y nodos');
  assert.equal(h.stats.invalidCoords, 0, 'Cero coordenadas NaN o infinitas');

  // Entra en viewport -> arranca loop
  h.blueprintIO.trigger(true);
  assert.equal(h.pendingRafCount, 1, 'Debe agendar rAF al ser visible');
  h.stepFrame(1000);
  h.stepFrame(1016);
  assert.equal(h.pendingRafCount, 1, 'Debe continuar agendando mientras sea visible');
  assert.equal(h.stats.invalidCoords, 0, 'Cero coordenadas inválidas tras avanzar frames');

  // Pestaña oculta -> pausa inmediata
  h.doc.hidden = true;
  h.doc.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.pendingRafCount, 0, 'Debe cancelar rAF al ocultarse la pestaña');

  // Pestaña visible -> reanuda
  h.doc.hidden = false;
  h.doc.dispatchEvent({ type: 'visibilitychange' });
  assert.equal(h.pendingRafCount, 1, 'Debe reanudar rAF al volver a la pestaña');

  // Sale de viewport -> pausa
  h.blueprintIO.trigger(false);
  assert.equal(h.pendingRafCount, 0, 'Debe pausar rAF al salir de pantalla');
});

test('Con prefers-reduced-motion: reduce mantiene deriva suave desacelerada (0.45×) y pausa fuera de pantalla', () => {
  const h = createCredentialsHarness({ reducedMotion: true, initialInView: true });

  assert.equal(h.pendingRafCount, 1, 'Debe mantener deriva calma coherente con globe.js e initProjectsPCB');
  h.stepFrame(1000);
  assert.ok(h.stats.stroke > 0 && h.stats.strokeRect > 0 && h.stats.arc > 0, 'Debe renderizar retícula, cuadros y nodos');
  assert.equal(h.stats.invalidCoords, 0);

  // Al salir de pantalla pausa completamente
  h.blueprintIO.trigger(false);
  assert.equal(h.pendingRafCount, 0, 'Debe pausar rAF al salir de pantalla incluso en reduced-motion');
});

test('Con forced-colors: active limpia el canvas y detiene cualquier animación', () => {
  const h = createCredentialsHarness({ forcedColors: true, initialInView: true });
  assert.equal(h.pendingRafCount, 0, 'No debe animar en modo forced-colors');
  assert.equal(h.stats.stroke, 0, 'No debe pintar trazas decorativas en forced-colors');

  const live = createCredentialsHarness({ forcedColors: false, initialInView: true });
  assert.equal(live.pendingRafCount, 1);
  const clearsBefore = live.stats.clearRect;
  live.mqlForced.setMatches(true);
  assert.equal(live.pendingRafCount, 0);
  assert.ok(live.stats.clearRect > clearsBefore, 'Debe limpiar el lienzo al activar forced-colors');
});

test('Usa paleta editorial sutil (grafito cálido + carmesí óxido) sin rojo neón', () => {
  const h = createCredentialsHarness({ initialInView: true });
  h.stepFrame(500);
  const allColors = [...h.stats.strokeStyles, ...h.stats.fillStyles];
  assert.ok(allColors.some((c) => c.startsWith('rgba(74, 71, 66,')), 'Debe usar trazas grafito editorial');
  assert.ok(allColors.some((c) => c.startsWith('rgba(200, 50, 40,')), 'Debe usar acentos carmesí óxido');
  assert.ok(!allColors.some((c) => c.includes('255, 42, 42') || c.includes('220,38,38')), 'No debe usar rojo neón en papel claro');
});

test('Fallback de .cred-paper-sheet actúa solo cuando falta animation-timeline: view()', () => {
  // Con soporte nativo: no toca clases fallback
  const nativeH = createCredentialsHarness({ supportsViewTimeline: true, reducedMotion: false });
  assert.equal(nativeH.paperSheet.classList.contains('cred-sheet-pending'), false);
  assert.equal(nativeH.paperSheet.classList.contains('cred-sheet-ready'), false);

  // Sin soporte nativo: añade pending y abre al intersectar
  const fallbackH = createCredentialsHarness({ supportsViewTimeline: false, reducedMotion: false });
  assert.equal(fallbackH.paperSheet.classList.contains('cred-sheet-pending'), true);
  assert.ok(fallbackH.sheetIO, 'Debe registrar observer de fallback para .cred-paper-sheet');
  fallbackH.sheetIO.trigger(true);
  assert.equal(fallbackH.paperSheet.classList.contains('cred-sheet-pending'), false);
  assert.equal(fallbackH.paperSheet.classList.contains('cred-sheet-ready'), true);
  assert.equal(fallbackH.sheetIO.disconnected, true, 'Observer de una sola apertura debe desconectarse');

  // En reduced-motion sin soporte nativo: permanece estático completo sin pending
  const rmH = createCredentialsHarness({ supportsViewTimeline: false, reducedMotion: true });
  assert.equal(rmH.paperSheet.classList.contains('cred-sheet-pending'), false);
});
