#!/usr/bin/env node
/**
 * Pruebas automatizadas de internacionalización (ES / EN), paridad de diccionarios,
 * metadatos multilingües (hreflang, canonical, OG, JSON-LD), LinkedIn localizado,
 * CV por idioma y comportamiento runtime en inglés de js/main.js.
 * (Node.js stdlib puro: node:test, node:assert, node:vm).
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildAll, validateLocaleParity } from '../scripts/build-i18n.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ES_JSON = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/es.json'), 'utf8'));
const EN_JSON = JSON.parse(fs.readFileSync(path.join(ROOT, 'i18n/en.json'), 'utf8'));
const ES_HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const EN_HTML = fs.readFileSync(path.join(ROOT, 'en/index.html'), 'utf8');
const MAIN_JS = fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8');

test('Los diccionarios i18n/es.json e i18n/en.json mantienen paridad exacta de claves y tipos', () => {
  assert.doesNotThrow(() => validateLocaleParity({ es: ES_JSON, en: EN_JSON }));
});

test('index.html y en/index.html están sincronizados con src/index.template.html (--check)', () => {
  const results = buildAll({ checkOnly: true });
  assert.equal(results.length, 2);
  assert.deepEqual(
    results.map((r) => r.outputPath),
    ['index.html', 'en/index.html']
  );
});

test('LinkedIn redirige a ?locale=es-ES en español y ?locale=en-US en inglés (Hero, Footer y JSON-LD)', () => {
  const esLinkedin = 'https://www.linkedin.com/in/whoamijason/?locale=es-ES';
  const enLinkedin = 'https://www.linkedin.com/in/whoamijason/?locale=en-US';

  const esMatches = ES_HTML.match(new RegExp(esLinkedin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || [];
  const enMatches = EN_HTML.match(new RegExp(enLinkedin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || [];

  assert.equal(esMatches.length, 3, 'index.html debe tener LinkedIn es-ES en JSON-LD, Hero y Footer');
  assert.equal(enMatches.length, 3, 'en/index.html debe tener LinkedIn en-US en JSON-LD, Hero y Footer');
  assert.equal(ES_HTML.includes(enLinkedin), false, 'index.html no debe contener enlaces en-US');
  assert.equal(EN_HTML.includes(esLinkedin), false, 'en/index.html no debe contener enlaces es-ES');
  assert.equal(ES_HTML.includes('https://linkedin.com/in/whoamijason'), false, 'Sin URLs legacy sin locale en ES');
  assert.equal(EN_HTML.includes('https://linkedin.com/in/whoamijason'), false, 'Sin URLs legacy sin locale en EN');
});

test('Metadatos SEO multilingües, canonical, hreflang recíprocos, OG locales y CV por idioma', () => {
  // Canonical & lang
  assert.match(ES_HTML, /<html lang="es">/);
  assert.match(ES_HTML, /<link rel="canonical" href="https:\/\/whoamijason\.com\/">/);
  assert.match(ES_HTML, /<meta property="og:locale" content="es_SV">/);
  assert.match(ES_HTML, /<meta property="og:locale:alternate" content="en_US">/);
  assert.match(ES_HTML, /<meta property="og:url" content="https:\/\/whoamijason\.com\/">/);

  assert.match(EN_HTML, /<html lang="en">/);
  assert.match(EN_HTML, /<link rel="canonical" href="https:\/\/whoamijason\.com\/en">/);
  assert.match(EN_HTML, /<meta property="og:locale" content="en_US">/);
  assert.match(EN_HTML, /<meta property="og:locale:alternate" content="es_SV">/);
  assert.match(EN_HTML, /<meta property="og:url" content="https:\/\/whoamijason\.com\/en">/);

  // Reciprocal hreflang on both pages
  for (const html of [ES_HTML, EN_HTML]) {
    assert.match(html, /<link rel="alternate" hreflang="es" href="https:\/\/whoamijason\.com\/">/);
    assert.match(html, /<link rel="alternate" hreflang="en" href="https:\/\/whoamijason\.com\/en">/);
    assert.match(html, /<link rel="alternate" hreflang="x-default" href="https:\/\/whoamijason\.com\/">/);
  }

  // Localized CV downloads exist on disk and match locale
  assert.equal(fs.existsSync(path.join(ROOT, 'files/cv-jason-caballero.pdf')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'files/cv-jason-caballero-en.pdf')), true);
  assert.equal(fs.existsSync(path.join(ROOT, 'files/main-en.tex')), true);
  assert.equal((ES_HTML.match(/href="files\/cv-jason-caballero\.pdf"/g) || []).length, 4);
  assert.equal((EN_HTML.match(/href="\.\.\/files\/cv-jason-caballero-en\.pdf"/g) || []).length, 4);
});

test('Cápsula segmentada ES | EN marca el idioma activo y enlaza al idioma alterno con hreflang', () => {
  // ES page: ES active, EN link to /en
  assert.match(ES_HTML, /<span class="lang-switch-item is-active" aria-current="true" lang="es">ES<\/span>/);
  assert.match(ES_HTML, /<a href="\/en" hreflang="en" lang="en" class="lang-switch-item lang-switch-link" data-lang-switch="en"/);

  // EN page: EN active, ES link to /
  assert.match(EN_HTML, /<span class="lang-switch-item is-active" aria-current="true" lang="en">EN<\/span>/);
  assert.match(EN_HTML, /<a href="\/" hreflang="es" lang="es" class="lang-switch-item lang-switch-link" data-lang-switch="es"/);
});

test('Todas las rutas relativas en en/index.html resuelven a archivos reales en disco', () => {
  const refs = [...EN_HTML.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((m) => m[1])
    .filter((u) => !u.startsWith('http') && !u.startsWith('#') && !u.startsWith('mailto:') && !u.startsWith('tel:') && u !== '/');

  assert.ok(refs.length > 30, 'Se esperaban >30 referencias locales en en/index.html');
  for (const ref of refs) {
    const clean = ref.split('?', 1)[0];
    assert.ok(clean.startsWith('../'), `Ruta relativa sin prefijo ../ en en/index.html: ${ref}`);
    const fullPath = path.resolve(ROOT, 'en', clean);
    assert.equal(fs.existsSync(fullPath), true, `Recurso inexistente referenciado desde en/index.html: ${ref}`);
  }
});

test('Runtime de js/main.js usa #i18n-runtime en inglés y preserva el #hash al cambiar idioma', () => {
  const runtimeMatch = EN_HTML.match(/<script id="i18n-runtime" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(runtimeMatch, 'Falta #i18n-runtime en en/index.html');
  const runtimeJson = runtimeMatch[1];
  const parsedRuntime = JSON.parse(runtimeJson);
  assert.equal(parsedRuntime.locale, 'en');
  assert.ok(parsedRuntime.diplomas.every((d) => d.src.startsWith('../img/')), 'Diplomas en EN deben llevar prefijo ../img/');

  // Minimal DOM harness to test English project filter announcement + switcher hash preservation
  class FakeTarget {
    constructor() { this._l = new Map(); }
    addEventListener(t, fn) { if (!this._l.has(t)) this._l.set(t, new Set()); this._l.get(t).add(fn); }
    removeEventListener(t, fn) { this._l.get(t)?.delete(fn); }
    dispatchEvent(e) { for (const fn of [...(this._l.get(e.type) || [])]) fn.call(this, e); }
  }
  class FakeEl extends FakeTarget {
    constructor(tag, { id = '', className = '', dataset = {}, attrs = {}, textContent = '' } = {}) {
      super();
      this.tagName = tag.toUpperCase();
      this.id = id;
      this.className = className;
      this.dataset = { ...dataset };
      this._attrs = { ...attrs };
      this.textContent = textContent;
      this.hidden = false;
      this.classList = { toggle() {}, add() {}, remove() {}, contains: () => false };
    }
    getAttribute(k) { return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null; }
    setAttribute(k, v) { this._attrs[k] = String(v); }
    removeAttribute(k) { delete this._attrs[k]; }
    getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100 }; }
    scrollIntoView() {}
  }

  const doc = new FakeTarget();
  doc.hidden = false;
  doc.body = new FakeEl('body');

  const runtimeNode = new FakeEl('script', { id: 'i18n-runtime', textContent: runtimeJson });
  const status = new FakeEl('p', { id: 'projects-live-status' });
  const visibleCount = new FakeEl('strong', { id: 'projects-visible-count', textContent: '9' });
  const grid = new FakeEl('div', { id: 'projects-grid', dataset: { activeFilter: 'all' } });
  const btnAll = new FakeEl('button', { className: 'project-filter-btn', dataset: { filter: 'all' }, attrs: { 'aria-pressed': 'true' } });
  const btnSec = new FakeEl('button', { className: 'project-filter-btn', dataset: { filter: 'security' }, attrs: { 'aria-pressed': 'false' } });
  const cards = [
    new FakeEl('article', { className: 'project-card', dataset: { categories: 'security' } }),
    new FakeEl('article', { className: 'project-card', dataset: { categories: 'dev' } }),
  ];

  const langLink = new FakeEl('a', { attrs: { href: '/', 'data-lang-switch': 'es' }, dataset: { langSwitch: 'es' } });
  const activeNav = new FakeEl('a', { attrs: { href: '#credenciales', 'aria-current': 'location' } });

  const byId = {
    'i18n-runtime': runtimeNode,
    'projects-live-status': status,
    'projects-visible-count': visibleCount,
    'projects-grid': grid,
  };
  doc.getElementById = (id) => byId[id] || null;
  doc.querySelectorAll = (sel) => {
    if (sel === '.project-filter-btn') return [btnAll, btnSec];
    if (sel === '.project-card') return cards;
    if (sel === 'a[data-lang-switch]') return [langLink];
    return [];
  };
  doc.querySelector = (sel) => (sel === 'header nav a[aria-current="location"]' ? activeNav : null);

  const windowObj = new FakeTarget();
  Object.assign(windowObj, {
    document: doc,
    scrollY: 1200,
    location: { hash: '' },
    CSS: { supports: () => true },
    HTMLDialogElement: function HTMLDialogElement() {},
    Element: function Element() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    IntersectionObserver: class { observe() {} },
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
    IntersectionObserver: windowObj.IntersectionObserver,
    JSON,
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

  // English singular filter status ("Showing 1 of 2 project.")
  btnSec.dispatchEvent({ type: 'click' });
  assert.equal(status.textContent, 'Showing 1 of 2 project.');

  // Clicking language switcher while scrolled to #credenciales appends #credenciales
  langLink.dispatchEvent({ type: 'click', metaKey: false, ctrlKey: false, shiftKey: false, altKey: false });
  assert.equal(langLink.getAttribute('href'), '/#credenciales');
});
