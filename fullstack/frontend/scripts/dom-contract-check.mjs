#!/usr/bin/env node
/**
 * dom-contract-check.mjs
 * Reproducible DOM Preservation Contract Checker for Toko Rina 2 (F-POS26).
 *
 * Distinguishes static template DOM contracts from dynamically generated elements
 * in legacyLogic.js / dynamicReports.js / reportExporter.js and compares current
 * state against the verified feature-freeze baseline (main @ 60c2a0d).
 *
 * Usage:
 *   node scripts/dom-contract-check.mjs --snapshot   (capture baseline JSON)
 *   node scripts/dom-contract-check.mjs --verify     (verify against baseline JSON)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(frontendRoot, '../..');
const baselinePath = path.join(repoRoot, 'docs/ui-redesign/phase-2a/dom-contract-baseline.json');

const STATIC_TEMPLATE_FILES = [
  'index.html',
  'src/components/layout/HeaderBar.js',
  'src/components/layout/RibbonNav.js',
  'src/components/layout/Modals.js',
  'src/views/tabs/LoginModalView.js',
  'src/views/tabs/MasterTab.js',
  'src/views/tabs/PembelianTab.js',
  'src/views/tabs/PenjualanTab.js',
  'src/views/tabs/PersediaanTab.js',
  'src/views/tabs/DashboardTab.js',
  'src/views/tabs/LaporanTab.js',
  'src/views/tabs/PengaturanTab.js',
  'src/views/tabs/KasirStandaloneView.js',
];

const DYNAMIC_SERVICE_FILES = [
  'src/app.js',
  'src/router.js',
  'src/services/legacyLogic.js',
  'src/services/dynamicReports.js',
  'src/services/reportExporter.js',
  'src/services/qrGenerator.js',
];

const CSS_FILES = [
  'src/styles/app.css',
  'src/styles/tokens.css',
  'src/styles/workspace.css',
];

function readRel(relPath) {
  const full = path.join(frontendRoot, relPath);
  if (!fs.existsSync(full)) return '';
  return fs.readFileSync(full, 'utf8');
}

function scanFrontend() {
  const staticIds = new Set();
  const staticIdsByFile = {};
  const dynamicIds = new Set();
  const dynamicIdPatterns = new Set();
  const getByIdRefs = new Set();
  const querySelectors = new Set();
  const windowGlobals = new Set();
  const inlineHandlersStatic = new Set();
  const inlineHandlersDynamic = new Set();
  const dataAttrsStatic = new Set();
  const dataAttrsDynamic = new Set();
  const staticClasses = new Set();

  // 1. Scan static templates
  for (const rel of STATIC_TEMPLATE_FILES) {
    const txt = readRel(rel);
    const fileIds = new Set();
    for (const m of txt.matchAll(/\bid=["']([^"'$]+)["']/g)) {
      staticIds.add(m[1]);
      fileIds.add(m[1]);
    }
    staticIdsByFile[rel] = [...fileIds].sort();

    for (const m of txt.matchAll(/\bon(click|change|input|submit|keyup|keydown|focus|blur)=["']([^"']+)["']/gi)) {
      const fnCalls = [...m[2].matchAll(/([a-zA-Z0-9_$.]+)\s*\(/g)].map(x => x[1]);
      for (const fn of fnCalls) {
        if (!['if', 'for', 'try', 'catch', 'event.stopPropagation', 'document.getElementById'].includes(fn)) {
          inlineHandlersStatic.add(`${m[1].toLowerCase()}:${fn}`);
        }
      }
    }

    for (const m of txt.matchAll(/\b(data-[a-zA-Z0-9_-]+)(?:=|\s|>)/g)) {
      dataAttrsStatic.add(m[1]);
    }

    for (const m of txt.matchAll(/\bclass=["']([^"']+)["']/g)) {
      for (const cls of m[1].split(/\s+/)) {
        if (cls) staticClasses.add(cls);
      }
    }
  }

  // 2. Scan dynamic service JS files
  for (const rel of DYNAMIC_SERVICE_FILES) {
    const txt = readRel(rel);

    for (const m of txt.matchAll(/\bid=["']([^"']+)["']/g)) {
      if (m[1].includes('${')) dynamicIdPatterns.add(m[1]);
      else dynamicIds.add(m[1]);
    }

    for (const m of txt.matchAll(/getElementById\(\s*["']([^"']+)["']\s*\)/g)) {
      getByIdRefs.add(m[1]);
    }

    for (const m of txt.matchAll(/querySelector(?:All)?\(\s*["']([^"']+)["']\s*\)/g)) {
      querySelectors.add(m[1]);
    }

    for (const m of txt.matchAll(/window\.([a-zA-Z0-9_]+)\s*=/g)) {
      windowGlobals.add(m[1]);
    }

    for (const m of txt.matchAll(/\bon(click|change|input|submit|keyup|keydown|focus|blur)=["']([^"']+)["']/gi)) {
      const fnCalls = [...m[2].matchAll(/([a-zA-Z0-9_$.]+)\s*\(/g)].map(x => x[1]);
      for (const fn of fnCalls) {
        if (!['if', 'for', 'try', 'catch', 'event.stopPropagation', 'document.getElementById'].includes(fn)) {
          inlineHandlersDynamic.add(`${m[1].toLowerCase()}:${fn}`);
        }
      }
    }

    for (const m of txt.matchAll(/\b(data-[a-zA-Z0-9_-]+)\b/g)) {
      dataAttrsDynamic.add(m[1]);
    }
  }

  // 3. Also scan CSS for data-* attributes
  for (const rel of CSS_FILES) {
    const txt = readRel(rel);
    for (const m of txt.matchAll(/\[(data-[a-zA-Z0-9_-]+)/g)) {
      dataAttrsStatic.add(m[1]);
    }
  }

  // Cross-reference getElementById calls against static & dynamic IDs
  const resolvedStatic = [];
  const resolvedDynamic = [];
  const unresolvedInSource = [];
  for (const ref of [...getByIdRefs].sort()) {
    if (staticIds.has(ref)) resolvedStatic.push(ref);
    else if (dynamicIds.has(ref)) resolvedDynamic.push(ref);
    else unresolvedInSource.push(ref);
  }

  return {
    capturedAt: new Date().toISOString(),
    staticTemplateFiles: STATIC_TEMPLATE_FILES,
    dynamicServiceFiles: DYNAMIC_SERVICE_FILES,
    counts: {
      staticIds: staticIds.size,
      dynamicIds: dynamicIds.size,
      dynamicIdPatterns: dynamicIdPatterns.size,
      getElementByIdRefs: getByIdRefs.size,
      getElementByIdResolvedStatic: resolvedStatic.length,
      getElementByIdResolvedDynamic: resolvedDynamic.length,
      getElementByIdUnresolvedBaseline: unresolvedInSource.length,
      querySelectors: querySelectors.size,
      windowGlobals: windowGlobals.size,
      inlineHandlersStatic: inlineHandlersStatic.size,
      inlineHandlersDynamic: inlineHandlersDynamic.size,
      dataAttrsStatic: dataAttrsStatic.size,
      dataAttrsDynamic: dataAttrsDynamic.size,
    },
    staticIds: [...staticIds].sort(),
    staticIdsByFile,
    dynamicIds: [...dynamicIds].sort(),
    dynamicIdPatterns: [...dynamicIdPatterns].sort(),
    getElementByIdRefs: [...getByIdRefs].sort(),
    getElementByIdResolvedStatic: resolvedStatic,
    getElementByIdResolvedDynamic: resolvedDynamic,
    getElementByIdUnresolvedBaseline: unresolvedInSource,
    querySelectors: [...querySelectors].sort(),
    windowGlobals: [...windowGlobals].sort(),
    inlineHandlersStatic: [...inlineHandlersStatic].sort(),
    inlineHandlersDynamic: [...inlineHandlersDynamic].sort(),
    dataAttrsStatic: [...dataAttrsStatic].sort(),
    dataAttrsDynamic: [...dataAttrsDynamic].sort(),
  };
}

function diffSets(baselineArr, currentArr) {
  const curSet = new Set(currentArr);
  const baseSet = new Set(baselineArr);
  return {
    missing: baselineArr.filter(x => !curSet.has(x)),
    added: currentArr.filter(x => !baseSet.has(x)),
  };
}

const mode = process.argv.includes('--snapshot') ? 'snapshot' : 'verify';

if (mode === 'snapshot') {
  const data = scanFrontend();
  fs.mkdirSync(path.dirname(baselinePath), { recursive: true });
  fs.writeFileSync(baselinePath, JSON.stringify(data, null, 2));
  console.log('✅ DOM Preservation Contract baseline written to:', baselinePath);
  console.log(JSON.stringify(data.counts, null, 2));
  process.exit(0);
}

if (!fs.existsSync(baselinePath)) {
  console.error('❌ Baseline file not found:', baselinePath);
  console.error('Run with --snapshot first on unmodified baseline code.');
  process.exit(1);
}

const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
const current = scanFrontend();

const checks = {
  staticIds: diffSets(baseline.staticIds, current.staticIds),
  dynamicIds: diffSets(baseline.dynamicIds, current.dynamicIds),
  getElementByIdResolvedStatic: diffSets(baseline.getElementByIdResolvedStatic, current.getElementByIdResolvedStatic),
  querySelectors: diffSets(baseline.querySelectors, current.querySelectors),
  windowGlobals: diffSets(baseline.windowGlobals, current.windowGlobals),
  inlineHandlersStatic: diffSets(baseline.inlineHandlersStatic, current.inlineHandlersStatic),
  inlineHandlersDynamic: diffSets(baseline.inlineHandlersDynamic, current.inlineHandlersDynamic),
  dataAttrsStatic: diffSets(baseline.dataAttrsStatic, current.dataAttrsStatic),
  dataAttrsDynamic: diffSets(baseline.dataAttrsDynamic, current.dataAttrsDynamic),
};

let hasFailures = false;
console.log('=== DOM PRESERVATION CONTRACT VERIFICATION ===');
for (const [key, res] of Object.entries(checks)) {
  const ok = res.missing.length === 0;
  if (!ok) hasFailures = true;
  console.log(`${ok ? 'PASS' : 'FAIL'} | ${key}: missing=${res.missing.length}, added=${res.added.length}`);
  if (!ok) console.log('   Missing:', res.missing.join(', '));
}

console.log('\nCurrent counts:', JSON.stringify(current.counts, null, 2));
if (hasFailures) {
  console.error('\n❌ DOM CONTRACT REGRESSION DETECTED! Restore missing baseline elements/handlers before continuing.');
  process.exit(1);
}
console.log('\n✅ ALL DOM PRESERVATION CONTRACT CHECKS PASSED (0 baseline regressions).');
console.log('Note: Static DOM preservation verifies structural contract parity only; live browser E2E regression is still required.');
process.exit(0);
