#!/usr/bin/env node
/**
 * Zero-dependency static i18n builder for Jason Caballero Portfolio.
 * Single Source of Truth: src/index.template.html + i18n/{es,en}.json
 * Outputs: index.html (ES) and en/index.html (EN)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEMPLATE_PATH = path.join(ROOT, 'src', 'index.template.html');
const I18N_DIR = path.join(ROOT, 'i18n');
const LOCALE_FILES = ['es', 'en'];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeInlineJson(value, indent = 2) {
  return JSON.stringify(value, null, indent).replaceAll('</', '<\\/');
}

function getByPath(obj, keyPath) {
  const parts = keyPath.split('.');
  let current = obj;
  for (const part of parts) {
    if (current == null || !Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    current = current[part];
  }
  return current;
}

function collectShape(value, prefix = '', out = new Map()) {
  if (Array.isArray(value)) {
    out.set(prefix, `array:${value.length}`);
    value.forEach((item, idx) => collectShape(item, `${prefix}[${idx}]`, out));
    return out;
  }
  if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      const next = prefix ? `${prefix}.${k}` : k;
      collectShape(v, next, out);
    }
    return out;
  }
  out.set(prefix, typeof value);
  return out;
}

export function validateLocaleParity(dicts) {
  const baseCode = LOCALE_FILES[0];
  const baseShape = collectShape(dicts[baseCode]);
  const errors = [];

  for (const code of LOCALE_FILES) {
    const shape = collectShape(dicts[code]);

    for (const [key, baseType] of baseShape.entries()) {
      if (!shape.has(key)) {
        errors.push(`Missing key "${key}" in i18n/${code}.json`);
      } else if (shape.get(key) !== baseType) {
        errors.push(`Type/length mismatch for "${key}" in i18n/${code}.json (expected ${baseType}, got ${shape.get(key)})`);
      }
    }

    for (const key of shape.keys()) {
      if (!baseShape.has(key)) {
        errors.push(`Extra key "${key}" in i18n/${code}.json (missing in i18n/${baseCode}.json)`);
      }
    }

    // Check non-empty strings (allow assetPrefix to be "")
    for (const [key, type] of shape.entries()) {
      if (type === 'string' && key !== 'locale.assetPrefix') {
        const val = key.includes('[')
          ? undefined
          : getByPath(dicts[code], key);
        if (typeof val === 'string' && val.trim() === '') {
          errors.push(`Empty string for "${key}" in i18n/${code}.json`);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`i18n parity check failed:\n  - ${errors.join('\n  - ')}`);
  }
}

function buildLangSwitchHeaderHtml(dict) {
  const { code, switcherGroupLabel, switchToEsLabel, switchToEnLabel } = dict.locale;
  const esSegment = code === 'es'
    ? '<span class="lang-switch-item is-active" aria-current="true" lang="es">ES</span>'
    : `<a href="/" hreflang="es" lang="es" class="lang-switch-item lang-switch-link" data-lang-switch="es" aria-label="${escapeHtml(switchToEsLabel)}">ES</a>`;
  const enSegment = code === 'en'
    ? '<span class="lang-switch-item is-active" aria-current="true" lang="en">EN</span>'
    : `<a href="/en" hreflang="en" lang="en" class="lang-switch-item lang-switch-link" data-lang-switch="en" aria-label="${escapeHtml(switchToEnLabel)}">EN</a>`;

  return [
    `<div class="lang-switch" role="group" aria-label="${escapeHtml(switcherGroupLabel)}">`,
    `  ${esSegment}`,
    '  <span class="lang-switch-divider" aria-hidden="true"></span>',
    `  ${enSegment}`,
    '</div>',
  ].join('\n        ');
}

function buildLangSwitchDrawerHtml(dict) {
  const { code, switcherGroupLabel, switchToEsLabel, switchToEnLabel, drawerEsName, drawerEnName } = dict.locale;
  const esSegment = code === 'es'
    ? `<span class="lang-switch-drawer-item is-active" aria-current="true" lang="es"><span class="type-mono-meta">ES</span><span>${escapeHtml(drawerEsName)}</span></span>`
    : `<a href="/" hreflang="es" lang="es" class="lang-switch-drawer-item lang-switch-link" data-lang-switch="es" aria-label="${escapeHtml(switchToEsLabel)}"><span class="type-mono-meta">ES</span><span>${escapeHtml(drawerEsName)}</span></a>`;
  const enSegment = code === 'en'
    ? `<span class="lang-switch-drawer-item is-active" aria-current="true" lang="en"><span class="type-mono-meta">EN</span><span>${escapeHtml(drawerEnName)}</span></span>`
    : `<a href="/en" hreflang="en" lang="en" class="lang-switch-drawer-item lang-switch-link" data-lang-switch="en" aria-label="${escapeHtml(switchToEnLabel)}"><span class="type-mono-meta">EN</span><span>${escapeHtml(drawerEnName)}</span></a>`;

  return [
    `<div class="lang-switch-drawer" role="group" aria-label="${escapeHtml(switcherGroupLabel)}">`,
    `  ${esSegment}`,
    `  ${enSegment}`,
    '</div>',
  ].join('\n          ');
}

function buildComputedContext(dict) {
  const prefix = dict.locale.assetPrefix;

  const jsonLdObj = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: 'Jason Caballero',
    url: dict.locale.canonical,
    image: 'https://whoamijason.com/img/jason.webp',
    jobTitle: dict.jsonLd.jobTitle,
    description: dict.jsonLd.description,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Usulután',
      addressCountry: 'SV',
    },
    affiliation: {
      '@type': 'CollegeOrUniversity',
      name: 'Universidad Gerardo Barrios',
    },
    sameAs: [
      'https://github.com/whoamijason',
      dict.links.linkedinUrl,
    ],
    knowsAbout: dict.jsonLd.knowsAbout,
  };

  const speculationObj = {
    tag: 'locale-switch',
    prefetch: [
      {
        urls: [dict.locale.alternatePath],
        eagerness: 'moderate',
      },
    ],
  };

  const runtimeObj = {
    locale: dict.locale.code,
    clockLocale: dict.runtime.clockLocale,
    projects: dict.runtime.projects,
    capabilities: dict.runtime.capabilities,
    awards: dict.runtime.awards,
    diplomas: dict.runtime.diplomas.map((d) => ({
      src: `${prefix}${d.file}`,
      width: d.width,
      height: d.height,
      alt: d.alt,
      meta: d.meta,
      title: d.title,
    })),
    form: dict.runtime.form,
  };

  return {
    ...dict,
    computed: {
      cvHref: `${prefix}${dict.links.cvFile}`,
      jsonLd: safeInlineJson(jsonLdObj, 2),
      speculationRules: safeInlineJson(speculationObj, 2),
      runtimeI18n: safeInlineJson(runtimeObj, 0),
      langSwitchHeader: buildLangSwitchHeaderHtml(dict),
      langSwitchDrawer: buildLangSwitchDrawerHtml(dict),
    },
  };
}

function renderTemplate(template, context, localeCode) {
  const missing = new Set();

  // First replace raw triple-brace tokens {{{path}}}
  let output = template.replace(/\{\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}\}/g, (_match, keyPath) => {
    const val = getByPath(context, keyPath);
    if (val === undefined || val === null) {
      missing.add(keyPath);
      return '';
    }
    return String(val);
  });

  // Then replace HTML-escaped double-brace tokens {{path}}
  output = output.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_match, keyPath) => {
    const val = getByPath(context, keyPath);
    if (val === undefined || val === null) {
      missing.add(keyPath);
      return '';
    }
    return escapeHtml(val);
  });

  if (missing.size > 0) {
    throw new Error(`Unresolved template keys for locale "${localeCode}": ${[...missing].join(', ')}`);
  }

  const residual = output.match(/\{\{[^}\n]{0,80}\}\}/);
  if (residual) {
    throw new Error(`Residual template braces detected in "${localeCode}" output near: ${residual[0]}`);
  }

  return output;
}

export function buildAll({ checkOnly = false } = {}) {
  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const dicts = {};
  for (const code of LOCALE_FILES) {
    const filePath = path.join(I18N_DIR, `${code}.json`);
    dicts[code] = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }

  validateLocaleParity(dicts);

  const results = [];
  for (const code of LOCALE_FILES) {
    const dict = dicts[code];
    const context = buildComputedContext(dict);
    const rendered = renderTemplate(template, context, code);
    const outPath = path.join(ROOT, dict.locale.outputPath);

    if (checkOnly) {
      const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
      if (existing !== rendered) {
        throw new Error(`Stale generated file: ${dict.locale.outputPath}. Run "npm run build:i18n".`);
      }
    } else {
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, rendered, 'utf8');
    }

    results.push({ code, outputPath: dict.locale.outputPath, bytes: Buffer.byteLength(rendered, 'utf8') });
  }

  return results;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const checkOnly = process.argv.includes('--check');
  const results = buildAll({ checkOnly });
  for (const r of results) {
    const verb = checkOnly ? 'OK (in sync)' : 'Generated';
    console.log(`[i18n] ${verb} ${r.outputPath} (${r.code}, ${(r.bytes / 1024).toFixed(1)} KB)`);
  }
}
