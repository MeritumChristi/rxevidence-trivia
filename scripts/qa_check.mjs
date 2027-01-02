#!/usr/bin/env node
/**
 * RxEvidence Trivia — Automated Repository QA Check
 * Zero-dependency Node.js verification suite run on every push / PR to main.
 * Checks:
 *  1. CSS brace balance, JS syntax validity, and inline font self-containment
 *  2. Static DOM ID integrity and removed UI section assertions
 *  3. 210 Core questions (at least 5 per specialty), unique stems/IDs, 22 Live Engines,
 *     and no answer giveaways in the 100 BCPS-level questions
 *  4. Zero True/False questions (Core & Live Engines)
 *  5. Zero blocked topics (PrEP, Women's Health contraception)
 *  6. Hematology/Oncology -mab/-nib pharmacologic mechanism enforcement
 *  7. Balanced option lengths & zero stem/subgroup giveaways across all templates
 *  8. Runtime VM tests: Client-side AI Quality Gate, Auto-Retry/Failover,
 *     Prefetch Queue, High-Yield Pearls (22 specialties), Core->Missed->Live,
 *     Randomization, Keep-to-Core, Strike-Through, Defaults, Masked API Keys, and Top Quiz Nav
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targetPath = process.argv[2] || path.resolve(__dirname, '..', 'index.html');

function assert(cond, msg) {
  if (!cond) throw new Error(`QA FAILED: ${msg}`);
}

const html = fs.readFileSync(targetPath, 'utf8');
console.log(`Running RxEvidence Trivia QA suite on: ${targetPath} (${html.length} bytes)`);

// ---------------------------------------------------------------------------
// 1. CSS & JS syntax validity + self-contained font check
// ---------------------------------------------------------------------------
const styleMatch = html.match(/<style>([\s\S]*?)<\/style>/);
assert(styleMatch, 'Missing <style> block');
const css = styleMatch[1];
const openBraces = (css.match(/\{/g) || []).length;
const closeBraces = (css.match(/\}/g) || []).length;
assert(openBraces === closeBraces, `CSS brace mismatch: ${openBraces} '{' vs ${closeBraces} '}'`);
assert(!html.includes('fonts.googleapis.com'), 'External Google Fonts link found; fonts must be self-contained');
assert(html.includes('data:font/woff2;base64,'), 'Embedded inline woff2 font missing');

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert(scriptMatch, 'Missing main <script> block');
const js = scriptMatch[1];
new Function(js); // Syntax validation
console.log(`  [PASS 1/8] CSS braces (${openBraces}/${closeBraces}), JS syntax, and inline font verified`);

// ---------------------------------------------------------------------------
// 2. DOM ID integrity & removed-section assertions
// ---------------------------------------------------------------------------
assert(!html.includes('home-domain'), 'Removed #home-domain reference still present');
for (const removed of ['set-recycle-rate', 'set-cooldown-days', 'home-exam-note', 'set-advanced-ai', 'tab-audit', 'audit-search', 'rq-search', 'btn-home-google-signin', 'home-specialty-grid', 'home-cum-level-panel', 'quiz-controls-card', 'session-progress-banner', 'filter-mode', 'btn-export-stats-csv', 'btn-reset-progress', 'set-haptics', 'set-auto-advance', 'set-show-hints', 'set-failover-chain', 'fb-signed-out-panel', 'btn-toggle-key', 'bg-dots', 'set-ai-custom-model', 'set-backup-provider', 'set-backup-model', 'set-backup-key', 'btn-save-backup-key', 'set-remember-keys', 'flag-severity', 'flag-role', 'set-level-toasts', 'meta-eligible-count', 'meta-recycled-count', 'meta-excluded-count', 'Unica One', 'set-ai-key-status', 'btn-prefetch-now', 'Refill AI Queue', 'btn-set-try-gen', 'Test Generate', 'set-ai-queue-badge', 'Quality Gate: Active', 'Recent Engine &amp; Gate Log', 'Hidden &amp; local only', 'automatically assigned as Backup', 'Import Backup (JSON)', 'firebaseAutoSync']) {
  assert(!html.includes(removed), `Removed UI token "${removed}" still present in HTML`);
}
assert(html.includes("font-family: 'Bebas Neue'") && html.includes("--font-skill: 'Bebas Neue', sans-serif;"), 'Expected Bebas Neue embedded inline as --font-skill');
assert(html.includes('<details id="ai-rules-box" open class') && html.includes('>AI Rules &amp; Medgemma2</h3>'), 'Expected the open AI Rules & Medgemma2 box in Settings');
assert(html.includes('https://aistudio.google.com/apikey'), 'Expected Google AI Studio API key link in Settings');
assert(html.indexOf('id="set-test-status"') > html.indexOf('id="btn-set-test"'), 'Expected #set-test-status placed beneath #btn-set-test');
assert(html.includes('<option value="Other">Other</option>'), 'Expected Other option in #flag-category');
assert(!html.includes('✦ AI Review'), 'Expected star removed from AI Review button');
assert(html.includes("'Hide AI Review' : 'AI Review'"), 'Expected AI Review in the question menu');
assert(!html.includes("'Mark for Review'"), 'Expected Mark for Review renamed to Review');
assert(html.includes('>Verify answer</button>') && html.includes('>Explain answers</button>') && html.includes('>Check guidelines</button>'), 'Expected updated AI review quick-chip labels');
assert(html.includes('data-ai-quick="Verify whether the keyed answer is clinically accurate per current US guidelines."') &&
  html.includes('data-ai-quick="Explain clearly why each of the 4 options is right or wrong."') &&
  html.includes('data-ai-quick="Check for any guideline nuances, caveats, or ambiguity in the stem."'), 'Expected AI review quick-chip prompts unchanged');
const sumStart = js.indexOf('function renderSessionSummary');
const sumEnd = js.indexOf('function renderQuiz');
const sumFn = js.slice(sumStart, sumEnd);
assert(!sumFn.includes('By Format') && !sumFn.includes('formatRows'), 'Removed Session Summary By Format still present');

const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
const jsIds = [...js.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map(m => m[1]);
const dynamicAllowedIds = new Set([
  'empty-rst',
  'btn-feedback-current',
  'btn-flag-current',
  'btn-discard-quick',
  'btn-edit-flag-banner',
  'btn-keep-core',
  'btn-question-menu',
  'btn-exit-session',
  'exam-focus-note',
  'question-menu',
  'answer-result',
  'question-nav',
  'btn-prev-bottom',
  'btn-next-bottom',
  'btn-ai-review-current',
  'ai-review-panel',
  'ai-review-note',
  'btn-run-ai-review',
  'btn-ai-review-open-settings',
  'btn-ai-apply-fix',
  'btn-ai-flag-note',
  'btn-ai-discard-q',
  'an-trend-value',
  'btn-sum-primary',
  'btn-sum-start20',
  'btn-sum-home',
  'btn-sum-analytics',
  'btn-sum-review-q'
]);
const missingIds = [...new Set(jsIds)].filter(id => !htmlIds.has(id) && !dynamicAllowedIds.has(id));
assert(missingIds.length === 0, `Missing static DOM IDs: ${missingIds.join(', ')}`);
assert(html.includes('<title>Titrate.</title>'), 'Expected <title>Titrate.</title>');
assert(html.includes('>Stats</span>'), 'Expected bottom nav tab renamed to Stats');
assert(html.includes('<th>Date</th>') || html.includes('whitespace-nowrap">Date</th>'), 'Expected Failover Chain column header renamed to Date');
assert(!html.includes('Model (Optional)'), 'Expected Model (Optional) column removed from Failover Chain table');
assert(html.includes('>Failover Chain Engine</div>') && html.includes('id="btn-save-chain"') && !html.includes('Back to Stream') && !html.includes('Saved API Keys<') && html.includes('data-chain-move=') && html.includes('id="btn-modify-ai-chain"') && html.includes('id="ai-chain-modal"'), 'Expected Failover Chain table with arrows and the Modify AI Chain popup');
const rskStart = js.indexOf('function renderSavedApiKeys');
const rskEnd = js.indexOf('function renderSettings');
const rskFn = js.slice(rskStart, rskEnd);
const thIdx = ['#', 'Date', 'API Key', 'Provider', 'Model', 'Actions'].map(h => rskFn.indexOf(`>${h}</th>`));
assert(thIdx.every(i => i !== -1) && thIdx.every((v, i) => i === 0 || v > thIdx[i - 1]), `Expected Failover Chain header order #, Date, API Key, Provider, Model, Actions (got ${thIdx.join(',')})`);
assert(html.includes('>Export Backup</button>') && !html.includes('Export Full Backup (JSON)'), 'Expected Export Full Backup (JSON) renamed to Export Backup');
assert(html.includes('id="export-backup-modal"') && html.includes('id="clinical-disclaimer-modal"'), 'Expected export backup modal and clinical disclaimer modal in HTML');
assert(html.includes('<option value="5">5</option>') && html.includes('<option value="10" selected>10</option>'), 'Expected 5Q option and 10Q selected default in #set-session-len');
assert(html.includes('>Backup/Reset &amp; Account Sync</h3>'), 'Expected Backup/Reset & Account Sync heading');
assert(html.includes('id="btn-settings-google-signin"') && html.includes('id="set-auto-sync" type="checkbox" />'), 'Expected Settings Google sign-in and Auto-Sync toggle (unchecked)');
assert(html.includes('id="set-make-primary" type="checkbox" class'), 'Expected unchecked Make Primary checkbox');
const aiBoxOrder = ['>AI Rules &amp; Medgemma2</h3>', 'id="set-ai-provider"', 'id="set-ai-key"', 'id="set-key-hint"', 'id="set-make-primary"', 'id="btn-save-api-key"', 'id="set-key-guide"', '>Failover Chain Engine</div>', 'id="btn-set-test"', 'id="set-failover-enabled"', 'id="set-ai-timeout"', '>Model Response Log<', 'id="set-engine-log"', 'id="medgemma-card"', '>Set Up (about', 'id="btn-medgemma-import"'].map(t => html.indexOf(t));
assert(aiBoxOrder.every((v, i) => v !== -1 && (i === 0 || v > aiBoxOrder[i - 1])), `Unexpected AI Rules & Medgemma2 layout order: ${aiBoxOrder.join(',')}`);
assert(html.includes('>Feedback &amp; Version Info</h3>') && html.includes('id="btn-check-updates"'), 'Expected Feedback & Version Info heading and #btn-check-updates button');
const statsOrder = ['id="an-accuracy"', 'id="an-trend"', 'id="an-domain-bars"', 'id="an-specialty-levels"'].map(t => html.indexOf(t));
assert(statsOrder.every((v, i) => v !== -1 && (i === 0 || v > statsOrder[i - 1])), 'Expected accuracy before XP on Stats');
console.log(`  [PASS 2/8] DOM ID integrity verified (${htmlIds.size} static IDs, 0 broken refs)`);

// ---------------------------------------------------------------------------
// 3-7. Data Integrity: 22x5 Core, 22 Engines, 0 T/F, 0 Blocked, Hem/Onc Mech
// ---------------------------------------------------------------------------
const coreStart = js.indexOf('const CORE_QUESTIONS = [');
const settingsStart = js.indexOf('const DEFAULT_SETTINGS = {');
assert(coreStart !== -1 && settingsStart > coreStart, 'Could not locate CORE_QUESTIONS / GENERATORS block');

const { CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS } = new Function(
  'const state = {};' + js.slice(coreStart, settingsStart) + '\nreturn { CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS };'
)();

const byDomain = {};
const coreIds = new Set();
const coreStems = new Set();
for (const q of CORE_QUESTIONS) {
  assert(q.id && !coreIds.has(q.id), `Duplicate or missing Core ID: ${q.id}`);
  coreIds.add(q.id);
  const normStem = String(q.stem || '').trim().toLowerCase().replace(/\s+/g, ' ');
  assert(!coreStems.has(normStem), `Duplicate Core stem detected on ${q.id}`);
  coreStems.add(normStem);
  (byDomain[q.domain] = byDomain[q.domain] || []).push(q);
}

const domains = Object.keys(byDomain).sort();
assert(domains.length === 22, `Expected 22 Core specialties, found ${domains.length}`);
assert(CORE_QUESTIONS.length === 210, `Expected 210 Core questions, found ${CORE_QUESTIONS.length}`);
const tooFew = domains.filter(d => byDomain[d].length < 5);
assert(tooFew.length === 0, `Domains with fewer than 5 Core questions: ${tooFew.map(d => `${d}=${byDomain[d].length}`).join(', ')}`);

// BCPS-level set: the right answer must not stand out by length, position or wording
const bcps = CORE_QUESTIONS.filter(q => q.id.startsWith('BCPS-'));
assert(bcps.length === 100, `Expected 100 BCPS-level questions, found ${bcps.length}`);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
let longestCount = 0;
const keyCounts = [0, 0, 0, 0], rightLengths = [], wrongLengths = [];
for (const q of bcps) {
  const right = q.options[q.answer].length;
  const wrong = q.options.filter((_, i) => i !== q.answer).map(o => o.length);
  keyCounts[q.answer] += 1;
  rightLengths.push(right);
  wrongLengths.push(mean(wrong));
  if (right > Math.max(...wrong)) longestCount += 1;
  assert(right - Math.max(...wrong) <= 6, `${q.id}: the right answer is clearly the longest option`);
  assert(!q.options.some(o => /\b(all|none) of the above\b/i.test(o)), `${q.id}: uses "all/none of the above"`);
  assert(!q.options.some((o, i) => i !== q.answer && /\b(always|never|only)\b/i.test(o)), `${q.id}: absolute word gives away a wrong option`);
  q.optionNotes.forEach((n, i) => {
    assert(n.startsWith(i === q.answer ? 'Correct: ' : 'Incorrect: '), `${q.id}: note ${i} does not match the answer key`);
    assert(n.length >= 25, `${q.id}: note ${i} is too short to explain the option`);
  });
  assert(q.subCategory && q.rationale && q.citation && /^https:\/\//.test(q.sourceUrl), `${q.id}: missing subtopic, rationale or source`);
}
assert(Math.min(...keyCounts) >= 20, `BCPS answer key is unbalanced: ${keyCounts}`);
assert(longestCount <= 25, `The right answer is the longest option in ${longestCount} of 100 BCPS questions`);
assert(Math.abs(mean(rightLengths) / mean(wrongLengths) - 1) < 0.1, 'Right and wrong BCPS options differ in average length');
assert(GENERATORS.length === 22, `Expected 22 Live Engines, found ${GENERATORS.length}`);
for (const g of GENERATORS) {
  assert(Array.isArray(g.subtopics) && g.subtopics.length === 15 && new Set(g.subtopics).size === 15, `Engine ${g.code} must have 15 unique subtopics`);
  assert(g.subtopics.every(st => g.getGuideline(st)), `Engine ${g.code} has a subtopic without a guideline`);
  assert(g.sources.length >= 10 && g.sources.every(x => x.citation && /^https:\/\//.test(x.sourceUrl)), `Engine ${g.code} has an incomplete guideline source`);
  assert(Array.isArray(g.items) && g.items.length === 10, `Engine ${g.code} must have 10 subtopic templates`);
  assert(Array.isArray(SPECIALTY_SUBTOPICS[g.domain]) && SPECIALTY_SUBTOPICS[g.domain].length === 15, `SPECIALTY_SUBTOPICS missing 15 subtopics for ${g.domain}`);
}
assert(domains.includes('Evidence-Based Medicine'), 'Missing Evidence-Based Medicine specialty');
assert(!domains.includes('Evidence Based Pharmacotherapy'), 'Old Evidence Based Pharmacotherapy domain still present');
console.log(`  [PASS 3/8] 210 unique Core questions (100 BCPS-level, no giveaways) & 22 Live Engines (${GENERATORS.reduce((s, g) => s + g.subtopics.length, 0)} subtopics, ${GENERATORS.reduce((s, g) => s + g.items.length, 0)} built-in questions)`);

// 4. Zero True/False
const isTfQuestion = (q) => {
  if (!q || !Array.isArray(q.options) || q.options.length !== 4) return true;
  if (/(?:^\s*true\s*(?:or|\/)\s*false\b|\btrue\s+or\s+false\s*[:?])/i.test(String(q.stem || ''))) return true;
  const lc = new Set(q.options.map(o => String(o || '').toLowerCase().replace(/[^a-z]/g, '')));
  return lc.has('true') && lc.has('false');
};
// The right answer must not stand out in the engines by being the longest option
const engineItems = GENERATORS.flatMap(g => g.items.filter(it => !it.build).map(it => ({ id: `${g.code}: ${it.stem.slice(0, 60)}`, right: it.c.length, wrong: Math.max(...it.d.map(o => (o.text || o).length)) })));
const standOut = engineItems.filter(x => x.right > x.wrong * 1.11);
assert(!standOut.length, `Engine answers longer than every wrong option: ${standOut.map(x => x.id).join('; ')}`);
assert(engineItems.filter(x => x.right > x.wrong).length / engineItems.length < 1 / 3, 'The right answer is the longest option in too many engine questions');

// An engine shows all its questions once before one returns
for (const g of GENERATORS) {
  g.usedItems().length = 0;
  const round = () => new Set(g.items.map((_, i) => g.generate(String(i)).subCategory)).size;
  assert(round() === 10 && !g.countUnused() && round() === 10, `Engine ${g.code} repeats a question within a round`);
}

const tfCore = CORE_QUESTIONS.filter(isTfQuestion);
assert(tfCore.length === 0, `Non-4-option or T/F Core questions: ${tfCore.map(q => q.id).join(', ')}`);
for (const g of GENERATORS) {
  for (let i = 0; i < 40; i++) {
    const q = g.generate(String(i));
    assert(q && !isTfQuestion(q), `Generator ${g.code} produced invalid/TF question`);
  }
}
console.log('  [PASS 4/8] Zero True/False questions across Core and all 22 Live Engines');

// 5. Zero blocked topics (PrEP, Women's Health contraception)
const BLOCKED_PREP_RE = /\b(pre-exposure prophylaxis|prep)\b/i;
const BLOCKED_WH_RE = /\b(contracept\w*|birth control|ulipristal|levonorgestrel|plan b|iud\b|intrauterine device|combined (?:oral|hormonal|estrogen)|estrogen-progestin|progestin-only|u\.s\.\s*mec|emergency contraception|wh-01|wh-03|wh-05)\b/i;

function checkNotBlocked(q, label) {
  const hay = `${q.id || ''} ${q.domain || ''} ${q.subCategory || ''} ${q.stem || ''} ${(q.options || []).join(' ')} ${q.citation || ''}`;
  assert(!BLOCKED_PREP_RE.test(hay), `Blocked PrEP topic in ${label}`);
  if (q.domain === "Women's Health") {
    assert(!BLOCKED_WH_RE.test(hay), `Blocked Women's Health contraception topic in ${label}`);
  }
}
CORE_QUESTIONS.forEach(q => checkNotBlocked(q, `CORE ${q.id}`));
GENERATORS.forEach(g => {
  for (let i = 0; i < 30; i++) checkNotBlocked(g.generate(String(i)), `GEN ${g.code}`);
});
console.log('  [PASS 5/8] Zero blocked topics (PrEP & Women\'s Health contraception)');

// 6. Hem/Onc -mab / -nib mechanism check (at least one parenthetical mechanism per unique drug)
const oncChecks = [
  ...CORE_QUESTIONS.filter(q => q.domain === 'Hematology/Oncology').map(q => ({ label: `CORE ${q.id}`, text: `${q.stem} ${q.options.join(' ')}` })),
  ...GENERATORS.find(g => g.code === 'ONC_ENG').items.map((it, idx) => {
    const built = typeof it.build === 'function' ? it.build() : it;
    const opts = Array.isArray(built.options) ? built.options : [built.c, ...(built.d || []).map(x => x.text)];
    return { label: `ONC_ENG#${idx + 1}`, text: `${built.stem} ${opts.join(' ')}` };
  })
];
for (const item of oncChecks) {
  const seenDrugs = new Set();
  const drugRe = /\b([a-z]{4,}(?:mab|nib))\b/gi;
  let dm;
  while ((dm = drugRe.exec(item.text)) !== null) seenDrugs.add(dm[1].toLowerCase());
  for (const drug of seenDrugs) {
    const escDrug = drug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const mechRe = new RegExp(`\\b${escDrug}\\b\\s*\\([^)]{3,}\\)`, 'i');
    assert(mechRe.test(item.text), `Hem/Onc drug "${drug}" missing (pharmacologic mechanism) in ${item.label}`);
  }
}
console.log('  [PASS 6/8] All Hematology/Oncology -mab/-nib drugs include pharmacologic mechanisms');

// ---------------------------------------------------------------------------
// 7 & 8. Runtime VM Behavioral Suite
// ---------------------------------------------------------------------------
const storage = {};
const elCache = {};
const makeEl = (id) => {
  if (!elCache[id]) {
    const classes = new Set();
    elCache[id] = {
      id, value: id.includes('search') ? '' : 'All', checked: false, textContent: '', innerHTML: '', style: {}, dataset: {},
      options: [{ textContent: '' }, { textContent: '' }, { textContent: '' }],
      _listeners: {},
      classList: {
        toggle(c, force) { if (force === undefined) { if (classes.has(c)) classes.delete(c); else classes.add(c); } else if (force) classes.add(c); else classes.delete(c); },
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); }
      },
      addEventListener(type, fn) { (this._listeners[type] = this._listeners[type] || []).push(fn); },
      setAttribute() {}, focus() {}, querySelectorAll: () => []
    };
  }
  return elCache[id];
};

let fetchMockImpl = async () => { throw new Error('No mock fetch configured'); };
let lastTimeoutMs = 0;

const sandbox = {
  console, Math, Date, JSON, Set, Map, Array, Object, Number, String, Boolean, RegExp, Error, Promise, structuredClone,
  setTimeout: (_fn, ms) => { lastTimeoutMs = ms; return 0; }, clearTimeout: () => {},
  fetch: (...args) => fetchMockImpl(...args),
  AbortController: class { abort() {} },
  localStorage: {
    getItem: k => storage[k] ?? null,
    setItem: (k, v) => { storage[k] = String(v); },
    removeItem: k => { delete storage[k]; }
  },
  window: { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {} },
  navigator: { onLine: true },
  document: {
    documentElement: { setAttribute() {}, style: { fontSize: '' }, classList: { toggle() {} } },
    body: { appendChild() {} },
    getElementById: makeEl,
    querySelectorAll: () => [],
    addEventListener() {},
    createElement: () => makeEl('_tmp')
  },
  URL: { createObjectURL: () => '' },
  Blob: class {}
};

vm.createContext(sandbox);
vm.runInContext(
  js + `\nthis.__QA__ = {
    moveToPrimary, refreshMedGemmaStatus, getIncorrectOptionNote, normalizeChain, getUsableChain, getFailoverChain, generateWithFailover, renderSettings, EXAM_FOCUS, isExamTopic, pickExamTopic, CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, AI_PROVIDERS, AI_BATCH_SIZE, AI_PREFETCH_THRESHOLD,
    getState: () => state,
    getSettings: () => settings,
    setQuizMode: (m) => { quizMode = m; },
    setFilters: (f) => { filters = f; },
    callCloudProvider,
    buildOnDevicePrompt,
    medGemma,
    prefetchSettled: () => aiPrefetchRun,
    getEngineLog: () => engineLog,
    getEffectiveModel,
    getSavedApiKeysSummary,
    formatCompactKeyModel,
    getSavedKeysRegistry: () => savedKeysRegistry,
    clearSavedKeysRegistry: () => { savedKeysRegistry = []; },
    upsertSavedKeyEntry,
    syncSettingsFromKeyRegistry,
    formatShortKeyDate,
    buildClinicalPrompt,
    buildClinicalBatchPrompt,
    validateLiveAiQuestion,
    generateWithFailover,
    testEngineConnectivity,
    getQuestionsAwayFromEnd,
    maybePrefetchAiQueue,
    dequeueAiQuestion,
    shuffleQuestionOptions,
    shuffleCoreBankOrder,
    getBankOrder: () => bankOrder,
    buildSessionItems,
    pushNextStreamCard,
    keepLiveQuestionInCore,
    canAutoSaveLiveQuestion,
    removeCustomCoreQuestion,
    getPendingMissedPool,
    handleAnswer,
    hasQuestionBeenAnswered,
    originBadgeHtml,
    requestAiQuestionReview,
    renderCumulativeLevelPanel,
    getSpecialtyProgression,
    isOptionStruck,
    toggleOptionStrike,
    clearStruckForQuestion,
    parseFirebaseConfigInput,
    mergeCloudAndLocalState,
    recordSeen,
    buildCloudSyncPayload,
    MedGemma,
    mergeCloudSettings,
    saveState,
    removeFlag,
    getLiveWriters,
    isExamTopic,
    applyRefinement,
    getOptionKey,
    buildMedGemmaWriterSpec,
    buildRefineSpec,
    writeLiveDrafts,
    fillOnDeviceQueue,
    providerHealth,
    getQuestionLog: () => questionLog,
    getGeneratedEntries,
    keepLiveQuestionInCore,
    removeCustomCoreQuestion,
    isExcludedFromRotation,
    getSyncMeta,
    isDisclaimerAcknowledged,
    acknowledgeClinicalDisclaimer,
    executeBackupExport,
    buildBackupExportJson,
    APP_VERSION,
    APP_LAST_UPDATED,
    APP_VERSION_JSON_URL,
    APP_RELEASE_PAGE_URL,
    compareAppVersions,
    checkForAppUpdates,
    TEST_ENGINE_COOLDOWN_MS,
    getTestEngineCooldownRemainingMs,
    setLastTestEngineAt: (ts) => { lastTestEngineAt = ts; syncTestEngineCooldownUI(); },
    formatGoogleSignInError
  };`,
  sandbox
);
const QA = sandbox.__QA__;

// 7. Validate all 210 Core Qs (preserving user edits) + removed designations + all 220 Live Engine templates
const REMOVED_KEYS = ['difficulty', 'format', 'evidenceTier', 'evidenceLabel', 'auditNote', 'setting'];
for (const q of QA.CORE_QUESTIONS) {
  for (const rk of REMOVED_KEYS) {
    assert(!(rk in q), `Core ${q.id} still contains removed designation "${rk}"`);
  }
  assert(typeof q.stem === 'string' && q.stem.trim().length >= 20, `Core ${q.id} missing/short stem`);
  assert(Array.isArray(q.options) && q.options.length === 4, `Core ${q.id} must have 4 options`);
  const cleanOpts = q.options.map(o => String(o || '').trim());
  assert(cleanOpts.every(o => o.length >= 2), `Core ${q.id} contains empty option`);
  assert(new Set(cleanOpts.map(o => o.toLowerCase())).size === 4, `Core ${q.id} has duplicate options`);
  assert(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `Core ${q.id} has invalid answer index`);
  assert(Array.isArray(q.optionNotes) && q.optionNotes.length === 4, `Core ${q.id} must have 4 optionNotes`);
  checkNotBlocked(q, `CORE ${q.id}`);
}
let totalTemplatesChecked = 0;
for (const g of QA.GENERATORS) {
  for (const subtopic of g.subtopics) {
    const matching = g.items.filter(it => it.subCategory === subtopic);
    if (!matching.length) {
      // Written by a live AI only: the engine must not answer with another subtopic
      assert(g.generate('0', { domain: g.domain, subtopic }) === null, `Generator ${g.code} served another subtopic for "${subtopic}"`);
      const spec = QA.buildClinicalPrompt({ setting: 'All', domain: g.domain, subtopic });
      assert(spec.slots.every(s => s.subtopic === subtopic) && spec.user.includes(`Guideline: ${g.getGuideline(subtopic)}`), `The prompt for "${subtopic}" leaves its subtopic or guideline out`);
      continue;
    }
    const draws = matching.some(it => typeof it.build === 'function') ? 20 : 1;
    for (let i = 0; i < draws; i++) {
      const q = g.generate(String(i), { domain: g.domain, subtopic });
      assert(q && q.subCategory === subtopic, `Generator ${g.code} failed to build subtopic "${subtopic}"`);
      for (const rk of REMOVED_KEYS) {
        assert(!(rk in q), `Generator ${g.code} [${subtopic}] still contains removed designation "${rk}"`);
      }
      const res = QA.validateLiveAiQuestion(q, { checkDuplicate: false });
      assert(res.ok, `Generator ${g.code} [${subtopic}] failed client-side quality gate: ${res.reasons.join('; ')}`);
    }
    totalTemplatesChecked += 1;
  }
}
assert(totalTemplatesChecked === 220, `Expected 220 built-in subtopics checked, got ${totalTemplatesChecked}`);

// Verify buildClinicalPrompt randomly picks among 22 skills and 15 subtopics
const seenPromptSkills = new Set();
const seenNephSubs = new Set();
for (let i = 0; i < 400; i++) {
  const spec = QA.buildClinicalPrompt({ setting: 'All', domain: 'All' });
  assert(QA.SPECIALTY_SUBTOPICS[spec.domain], `Prompt picked unknown skill: ${spec.domain}`);
  assert(QA.SPECIALTY_SUBTOPICS[spec.domain].includes(spec.subtopic), `Prompt picked invalid subtopic "${spec.subtopic}" for ${spec.domain}`);
  assert(spec.user.includes(spec.domain) && spec.user.includes(spec.subtopic), `Prompt text missing assigned skill/subtopic`);
  seenPromptSkills.add(spec.domain);
}
assert(seenPromptSkills.size === 22, `Expected random skill prompt to cover all 22 skills over 400 draws (got ${seenPromptSkills.size})`);
for (let i = 0; i < 240; i++) {
  const spec = QA.buildClinicalPrompt({ setting: 'All', domain: 'Nephrology' });
  assert(spec.domain === 'Nephrology' && QA.SPECIALTY_SUBTOPICS['Nephrology'].includes(spec.subtopic), 'Focused Nephrology prompt picked invalid skill/subtopic');
  seenNephSubs.add(spec.subtopic);
}
assert(seenNephSubs.size === 15, `Expected focused Nephrology prompt to cover all 15 subtopics over 240 draws (got ${seenNephSubs.size})`);
console.log('  [PASS 7/8] All 210 Core + all 220 built-in engine questions & random 22x15 AI prompt routing pass quality gate');

// 8A. AI Quality Gate negative tests (must REJECT every bad pattern!)
const validSample = {
  id: 'AI-TEST-001', domain: 'Cardiology', format: 'case',
  stem: 'A 66-year-old inpatient with symptomatic atrial fibrillation and preserved ejection fraction starts oral amiodarone. Which baseline monitoring set is recommended?',
  options: [
    'Baseline thyroid panel, hepatic transaminases, pulmonary function tests, and eye exam',
    'Baseline serum iron studies, monthly neck ultrasound, and weekly urine sodium levels',
    'Baseline serum amiodarone trough level, annual audiogram, and fasting uric acid panel',
    'Baseline hemoglobin A1c, lipid panel, and routine weekly potassium monitoring alone'
  ],
  answer: 0
};
assert(QA.validateLiveAiQuestion(validSample).ok, 'Valid AI sample should pass gate');

const badCases = [
  ['True/False stem', { ...validSample, stem: 'True or False: Amiodarone requires baseline thyroid monitoring before initiation?' }],
  ['3 options', { ...validSample, options: validSample.options.slice(0, 3) }],
  ['Blocked PrEP', { ...validSample, domain: 'Infectious Diseases', stem: 'Which oral antiretroviral regimen is approved for HIV pre-exposure prophylaxis (PrEP) in adults?' }],
  ['Blocked WH contraception', { ...validSample, domain: "Women's Health", stem: 'Which oral contraceptive pill is preferred in a 29-year-old patient with migraine with aura?' }],
  ['Unbalanced option length', { ...validSample, options: ['Obtain baseline thyroid function tests, liver transaminases, pulmonary function testing, chest radiograph, and ophthalmic evaluation', 'Check lipids only', 'Check iron only', 'Check sodium only'] }],
  ['Hem/Onc missing mechanism', { ...validSample, domain: 'Hematology/Oncology', stem: 'Which cardiac surveillance is recommended before starting trastuzumab for breast cancer?' }],
  ['Subgroup giveaway in option', { ...validSample, options: ['Cardioselective beta-1 blocker such as metoprolol succinate once daily', 'Oral immediate-release propranolol twice daily for heart rate control', 'Oral nadolol once daily for pulmonary airway protection in COPD', 'Avoid all beta-blockers permanently regardless of survival benefit'] }],
  ['Stem exception giveaway', { ...validSample, stem: 'Which antibiotic class causes permanent tooth staining in young children, with the exception of doxycycline?' }]
];
for (const [name, q] of badCases) {
  const r = QA.validateLiveAiQuestion(q);
  assert(!r.ok, `Quality gate MUST reject [${name}]`);
}
// Vaccines and pathogen/disease terms are allowed
const allowedTopicCases = [
  ['Vaccines', { ...validSample, stem: 'Which adult vaccine schedule is recommended for a 65-year-old pharmacist?' }],
  ['Immunizations', { ...validSample, stem: 'Which routine immunization is recommended for healthy adults aged 50 years and older?' }],
  ['Pneumococcal pneumonia', { ...validSample, domain: 'Infectious Diseases', stem: 'Which empiric antibiotic treats outpatient pneumococcal pneumonia in a healthy adult where macrolide resistance is high?' }],
  ['Haemophilus influenzae', { ...validSample, domain: 'Infectious Diseases', stem: 'Which beta-lactam regimen covers beta-lactamase-producing Haemophilus influenzae in acute bacterial sinusitis?' }],
  ['Meningococcal meningitis', { ...validSample, domain: 'Infectious Diseases', stem: 'Which empiric antibiotic regimen treats suspected bacterial meningococcal meningitis in a young adult inpatient?' }]
];
for (const [name, q] of allowedTopicCases) {
  const r = QA.validateLiveAiQuestion(q, { checkDuplicate: false });
  assert(r.ok, `Quality gate MUST allow [${name}], rejected with: ${r.reasons.join('; ')}`);
}

// 8B. Auto-Retry on Quality Gate fail + Auto-Failover + Background Prefetch Queue
const runAsyncTests = async () => {
  const st = QA.getState();
  const cfgSettings = QA.getSettings();
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-4o-mini';
  cfgSettings.aiApiKey = 'sk-test-key';
  cfgSettings.autoFailover = true;

  // Test retry: 1st response fails Hem/Onc mechanism check, 2nd response fixes it and passes!
  // Also verify OpenAI Structured Outputs response_format.type === 'json_schema'
  let callCount = 0;
  let lastOpenAiBody = null;
  fetchMockImpl = async (_url, init) => {
    callCount++;
    try { lastOpenAiBody = JSON.parse(init?.body || '{}'); } catch {}
    const payload = callCount === 1
      ? {
          questions: [{
            domain: 'Hematology/Oncology',
            subCategory: 'Cardiotoxicity',
            stem: 'Which cardiac surveillance is recommended before starting trastuzumab for HER2-positive breast cancer?',
            options: [
              'Baseline and periodic left ventricular ejection fraction monitoring via echocardiogram',
              'Baseline high-frequency audiometry before every infusion cycle to prevent hearing loss',
              'Baseline and weekly absolute neutrophil count uploads into a federal REMS portal',
              'Monthly pulmonary diffusing capacity tests identical to bleomycin toxicity monitoring'
            ],
            answer: 0,
            optionNotes: ['Correct.', 'Wrong.', 'Wrong.', 'Wrong.'],
            rationale: 'Trastuzumab carries a Boxed Warning for cardiomyopathy requiring LVEF monitoring.',
            citation: 'FDA Labeling',
            sourceUrl: 'https://www.accessdata.fda.gov/'
          }]
        }
      : {
          questions: [0, 1, 2, 3, 4].map(idx => ({
            domain: 'Hematology/Oncology',
            subCategory: 'Cardiotoxicity',
            stem: `Which cardiac surveillance step #${idx + 1} is recommended before starting trastuzumab (anti-HER2 monoclonal antibody) for HER2-positive breast cancer?`,
            options: [
              'Baseline and periodic left ventricular ejection fraction monitoring via echocardiogram',
              'Baseline high-frequency audiometry before every infusion cycle to prevent hearing loss',
              'Baseline and weekly absolute neutrophil count uploads into a federal REMS portal',
              'Monthly pulmonary diffusing capacity tests identical to bleomycin toxicity monitoring'
            ],
            answer: 0,
            optionNotes: ['Correct.', 'Wrong.', 'Wrong.', 'Wrong.'],
            rationale: 'Trastuzumab (anti-HER2 monoclonal antibody) carries a Boxed Warning for cardiomyopathy requiring LVEF monitoring.',
            citation: 'FDA Labeling',
            sourceUrl: 'https://www.accessdata.fda.gov/'
          }))
        };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }) };
  };

  const retryRes = await QA.generateWithFailover({ setting: 'All', domain: 'Hematology/Oncology' }, true);
  assert(
    retryRes.q && retryRes.retried && callCount === 2 && retryRes.batch.length === 5 && retryRes.queuedCount === 4,
    `Expected single 5-MCQ batch retry to return 5 & queue 4 (calls=${callCount}, batch=${retryRes.batch?.length}, queued=${retryRes.queuedCount})`
  );
  assert(
    lastOpenAiBody?.response_format?.type === 'json_schema' &&
    lastOpenAiBody?.response_format?.json_schema?.strict === true &&
    lastOpenAiBody?.response_format?.json_schema?.schema?.properties?.questions?.type === 'array',
    'Expected OpenAI request to use Structured Outputs response_format json_schema'
  );
  assert(QA.getEngineLog().some(e => e.status === 'GATE'), 'Expected GATE rejection logged in engineLog');
  st.aiQueue = [];

  // Verify Gemini responseJsonSchema and Anthropic output_config.format Structured Outputs
  const makeValidBatch = (tag) => ({
    questions: [0, 1, 2, 3, 4].map(idx => ({
      domain: 'Cardiology',
      subCategory: 'Stable Angina',
      stem: `A 64-year-old adult with stable angina and hypertension asks about ${tag} counseling pearl #${idx + 1} for oral isosorbide mononitrate extended-release. Which statement is most accurate?`,
      options: [
        'Maintain a daily nitrate-free interval to prevent tachyphylaxis and loss of antianginal efficacy',
        'Take scheduled doses every 6 hours around the clock so blood nitrate levels never dip overnight',
        'Pair daily isosorbide mononitrate with scheduled sildenafil for additive coronary vasodilation',
        'Chew extended-release tablets with breakfast so sublingual absorption prevents daytime headache'
      ],
      answer: 0,
      optionNotes: ['Correct.', 'Wrong.', 'Wrong.', 'Wrong.'],
      rationale: 'A daily nitrate-free interval prevents nitrate tolerance.',
      citation: 'ACC/AHA Chronic Coronary Disease Guideline',
      sourceUrl: 'https://www.ahajournals.org/'
    }))
  });

  cfgSettings.aiProvider = 'google-gemini';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'AIza-test';
  let capturedGeminiBody = null;
  fetchMockImpl = async (_url, init) => {
    capturedGeminiBody = JSON.parse(init?.body || '{}');
    return {
      ok: true, status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(makeValidBatch('Gemini')) }] } }] })
    };
  };
  const gemRes = await QA.generateWithFailover({ setting: 'All', domain: 'Cardiology' }, true);
  assert(
    gemRes.batch.length === 5 &&
    capturedGeminiBody?.generationConfig?.responseJsonSchema?.properties?.questions?.minItems === 5,
    'Expected Gemini request to send responseJsonSchema for 5 questions'
  );
  st.aiQueue = [];

  cfgSettings.aiProvider = 'anthropic';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'sk-ant-test';
  let capturedAnthBody = null;
  fetchMockImpl = async (_url, init) => {
    capturedAnthBody = JSON.parse(init?.body || '{}');
    return {
      ok: true, status: 200,
      json: async () => ({ content: [{ type: 'text', text: JSON.stringify(makeValidBatch('Claude')) }] })
    };
  };
  const anthRes = await QA.generateWithFailover({ setting: 'All', domain: 'Cardiology' }, true);
  assert(
    anthRes.batch.length === 5 &&
    capturedAnthBody?.output_config?.format?.type === 'json_schema' &&
    capturedAnthBody?.output_config?.format?.schema?.properties?.questions?.type === 'array',
    'Expected Anthropic request to send output_config.format json_schema'
  );
  st.aiQueue = [];

  // Switch back to OpenAI for failover + strict 2-from-end prefetch gate checks
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'sk-test-key';

  // Test failover: cloud keeps failing gate -> fails over cleanly to built-in local engine!
  fetchMockImpl = async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ questions: [{ stem: 'True or False: Bad draft?', options: ['True', 'False'], answer: 0 }] }) } }] })
  });
  const failRes = await QA.generateWithFailover({ setting: 'All', domain: 'Cardiology' }, true);
  assert(failRes.q && failRes.failedOver && failRes.provider === 'Built-in Questions', 'Expected a built-in question after gate rejections');

  // Test strict "only fetch another batch when 2 questions away from the end"
  QA.setQuizMode('stream');
  st.aiQueue = [];
  st.streamHistory = [];
  st.streamPos = -1;
  let prefetchCalls = 0;
  fetchMockImpl = async () => {
    prefetchCalls++;
    return {
      ok: true, status: 200,
      json: async () => ({ choices: [{ message: { content: JSON.stringify(makeValidBatch(`PF${prefetchCalls}`)) } }] })
    };
  };

  // Mark 207/210 answered => 3 unanswered Core remaining => MUST NOT prefetch (0 calls)
  QA.CORE_QUESTIONS.slice(0, 207).forEach(q => {
    st.answers[q.id] = { selectedIndex: q.answer, correct: true, domain: q.domain };
    st.itemStats[q.id] = { seenCount: 1, lastSeenAt: Date.now() - 1000, lastCorrect: true, correctCount: 1, wrongCount: 0, origin: 'core', domain: q.domain };
  });
  const addedAt3 = await QA.maybePrefetchAiQueue({ setting: 'All', domain: 'All' });
  assert(addedAt3 === 0 && prefetchCalls === 0 && QA.getQuestionsAwayFromEnd({ domain: 'All' }) === 3, `Must NOT prefetch when 3 away from end (calls=${prefetchCalls}, away=${QA.getQuestionsAwayFromEnd({ domain: 'All' })})`);

  // Mark 208/210 answered => 2 unanswered Core remaining => MUST fetch exactly 1 batch of 5
  const q208 = QA.CORE_QUESTIONS[207];
  st.answers[q208.id] = { selectedIndex: q208.answer, correct: true, domain: q208.domain };
  st.itemStats[q208.id] = { seenCount: 1, lastSeenAt: Date.now() - 1000, lastCorrect: true, correctCount: 1, wrongCount: 0, origin: 'core', domain: q208.domain };
  const addedAt2 = await QA.maybePrefetchAiQueue({ setting: 'All', domain: 'All' });
  assert(addedAt2 === 5 && prefetchCalls === 1 && st.aiQueue.length === 5, `Expected 1 batch call queuing 5 items at 2 away (added=${addedAt2}, calls=${prefetchCalls}, queue=${st.aiQueue.length})`);

  // Calling again now (2 core + 5 queued = 7 away) MUST NOT fetch
  const addedWhileQueued = await QA.maybePrefetchAiQueue({ setting: 'All', domain: 'All' });
  assert(addedWhileQueued === 0 && prefetchCalls === 1, `Must NOT fetch while queue keeps user >2 away (calls=${prefetchCalls})`);

  const dequeued = QA.dequeueAiQuestion({ setting: 'All', domain: 'All' });
  assert(dequeued && dequeued.qualityGatePassed && st.aiQueue.length === 4, 'Expected dequeueAiQuestion to pop 1 pre-vetted AI question without premature refill');

  // 8D. Strike-through, Defaults, Provider Default Model, 5Q/10Q Sessions, Disclaimer, Export Backup, Ring Card, Key Table, Nav, Live Badge, Auto-Save-Once, AI Review & Firebase Sync
  QA.toggleOptionStrike('Q-TEST', 'Option A');
  assert(QA.isOptionStruck('Q-TEST', 'Option A'), 'Strike-through toggle failed');
  QA.clearStruckForQuestion('Q-TEST');
  assert(!QA.isOptionStruck('Q-TEST', 'Option A'), 'Strike-through clear failed');

  assert(
    QA.DEFAULT_SETTINGS.soundEffects === true &&
    QA.DEFAULT_SETTINGS.theme === 'dark' &&
    QA.DEFAULT_SETTINGS.aiTimeoutSec === 45 &&
    QA.DEFAULT_SETTINGS.rememberKeys === true &&
    QA.DEFAULT_SETTINGS.aiModel === 'default' &&
    QA.DEFAULT_SETTINGS.sessionLength === 10 &&
    QA.AI_BATCH_SIZE === 5 &&
    QA.AI_PREFETCH_THRESHOLD === 2,
    `Unexpected defaults: ${JSON.stringify({
      sound: QA.DEFAULT_SETTINGS.soundEffects,
      theme: QA.DEFAULT_SETTINGS.theme,
      timeout: QA.DEFAULT_SETTINGS.aiTimeoutSec,
      remember: QA.DEFAULT_SETTINGS.rememberKeys,
      aiModel: QA.DEFAULT_SETTINGS.aiModel,
      sessionLength: QA.DEFAULT_SETTINGS.sessionLength,
      batch: QA.AI_BATCH_SIZE,
      threshold: QA.AI_PREFETCH_THRESHOLD
    })}`
  );
  for (const [pid, meta] of Object.entries(QA.AI_PROVIDERS)) {
    assert(meta.models[0]?.id === 'default', `Provider "${pid}" must have "default" as first dropdown model option`);
    assert(Boolean(QA.getEffectiveModel(pid, 'default', '')), `getEffectiveModel failed for provider "${pid}" default`);
  }

  // Test 5Q and 10Q session lengths
  cfgSettings.sessionLength = 5;
  assert(QA.buildSessionItems({ domain: 'All' }).length === 5, 'Expected 5-question session build');
  cfgSettings.sessionLength = 10;
  assert(QA.buildSessionItems({ domain: 'All' }).length === 10, 'Expected 10-question session build');
  for (const exam of Object.keys(QA.EXAM_FOCUS)) {
    const items = QA.buildSessionItems({ setting: 'All', domain: 'All', topicsOf: exam });
    assert(items.length === 10 && items.every(x => QA.isExamTopic(x.q, exam)), `Expected 10 questions on ${exam} topics`);
  }
  assert(QA.buildSessionItems({ domain: 'All', missed: true }).length === QA.getPendingMissedPool().slice(0, 10).length, 'A missed-questions session must hold missed questions only');
  assert(['home-exam', 'btn-resume-session', 'btn-start-session', 'btn-practice-missed', 'home-weakest'].every(id => htmlIds.has(id)) && js.includes('data-practice-missed'), 'Expected next steps on Home and in the session summary');

  // Test one-time clinical disclaimer lifecycle
  assert(!QA.isDisclaimerAcknowledged(), 'Disclaimer should start unacknowledged');
  assert(!QA.acknowledgeClinicalDisclaimer(false) && !QA.isDisclaimerAcknowledged(), 'Disclaimer must require checkbox checked');
  assert(QA.acknowledgeClinicalDisclaimer(true) && QA.isDisclaimerAcknowledged(), 'Disclaimer should persist once acknowledged');

  // Test Export Backup picker flow strips API keys
  let savedBackupContent = '';
  let savedBackupOpts = null;
  sandbox.window.showSaveFilePicker = async (opts) => {
    savedBackupOpts = opts;
    return {
      createWritable: async () => ({
        write: async (d) => { savedBackupContent = String(d); },
        close: async () => {}
      })
    };
  };
  const expRes = await QA.executeBackupExport({ filename: 'my_titrate_backup', destination: 'picker' });
  assert(
    expRes.ok && expRes.mode === 'fs-picker' && expRes.filename === 'my_titrate_backup.json' &&
    savedBackupOpts?.suggestedName === 'my_titrate_backup.json' &&
    savedBackupContent.includes('"Titrate."') &&
    !savedBackupContent.includes('sk-test-key'),
    `Export backup picker check failed: ${JSON.stringify(expRes)}`
  );

  const cumHtml = QA.renderCumulativeLevelPanel(QA.getSpecialtyProgression());
  assert(cumHtml.includes('<circle') && cumHtml.includes('LVL') && !cumHtml.includes('h-2 rounded-full'), 'Expected ring-only cumulative level card without bottom XP bar');

  const prevAi = {
    aiProvider: cfgSettings.aiProvider,
    aiModel: cfgSettings.aiModel,
    aiApiKey: cfgSettings.aiApiKey
  };
  QA.clearSavedKeysRegistry();
  cfgSettings.aiApiKey = '';
  cfgSettings.backupApiKey = '';
  const k1 = QA.upsertSavedKeyEntry({ providerId: 'openai', modelId: 'gpt-6.2-sol', apiKey: 'sk-secret-qa-test' });
  QA.moveToPrimary(k1);
  QA.syncSettingsFromKeyRegistry();
  const k2 = QA.upsertSavedKeyEntry({ providerId: 'google-gemini', modelId: 'gemini-3.8-flash', apiKey: 'AIza-secret-backup-2' });
  QA.syncSettingsFromKeyRegistry();
  const k3 = QA.upsertSavedKeyEntry({ providerId: 'anthropic', modelId: 'claude-sonnet-5-6', apiKey: 'sk-ant-secret-3' });
  QA.syncSettingsFromKeyRegistry();
  assert(
    k1.role === 'Primary' && k2.role === 'Backup' && k3.role === 'Saved' &&
    cfgSettings.backupProvider === 'google-gemini' && cfgSettings.backupApiKey === 'AIza-secret-backup-2',
    `Expected 1st=Primary, 2nd=auto Backup, 3rd=Saved; got k1=${k1.role}, k2=${k2.role}, k3=${k3.role}, backupProvider=${cfgSettings.backupProvider}`
  );
  const keySummary = QA.getSavedApiKeysSummary();
  const keySummaryJson = JSON.stringify(keySummary);
  assert(
    keySummary.length === 3 && keySummary.every(k => k.canRemove) && !QA.AI_PROVIDERS['google-free'] &&
    keySummary[0].num === 1 &&
    keySummary[0].maskedKey === '***********' &&
    /^\d{2}\/\d{2}\/\d{2}$/.test(keySummary[0].dateSaved) &&
    keySummary[0].role === 'Primary' &&
    keySummary[1].role === 'Backup' &&
    keySummary[2].role === 'Saved' &&
    !keySummaryJson.includes('sk-secret-qa-test') &&
    !keySummaryJson.includes('AIza-secret-backup-2') &&
    !keySummaryJson.includes('sk-ant-secret-3'),
    `Numbered masked API key summary invalid: ${keySummaryJson}`
  );
  // Verify Model column formatting & legacy fallback ('—')
  assert(
    keySummary[0].modelLabel === 'GPT-6.2 Sol' &&
    keySummary[1].modelLabel === 'Gemini 3.8 Flash' &&
    QA.formatCompactKeyModel('openai', 'default') === 'Default' &&
    QA.formatCompactKeyModel('openai', '') === '—',
    `Unexpected modelLabel formatting: ${JSON.stringify(keySummary.map(x => x.modelLabel))}`
  );
  const legacyEntry = QA.upsertSavedKeyEntry({ providerId: 'groq', modelId: '', apiKey: 'gsk_legacy_no_model' });
  const legacySummary = QA.getSavedApiKeysSummary().find(e => e.id === legacyEntry.id);
  assert(legacySummary && legacySummary.modelLabel === '—', `Expected legacy key without model to display "—", got ${JSON.stringify(legacySummary)}`);

  // Test Deferred Save: changing provider/model dropdowns must NOT mutate settings or localStorage until Save Key is clicked
  QA.clearSavedKeysRegistry();
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-6.2-sol';
  cfgSettings.aiApiKey = 'sk-secret-qa-test';
  storage[QA.SETTINGS_STORAGE_KEY] = JSON.stringify({ ...cfgSettings });
  const beforeStored = storage[QA.SETTINGS_STORAGE_KEY];
  const provEl = makeEl('set-ai-provider');
  const modelEl = makeEl('set-ai-model');
  const keyEl = makeEl('set-ai-key');
  const saveBtn = makeEl('btn-save-api-key');
  provEl.value = 'google-gemini';
  (provEl._listeners.change || []).forEach(fn => fn({ target: provEl }));
  modelEl.value = 'gemini-3.8-flash';
  (modelEl._listeners.change || []).forEach(fn => fn({ target: modelEl }));
  assert(
    cfgSettings.aiProvider === 'openai' &&
    cfgSettings.aiModel === 'gpt-6.2-sol' &&
    storage[QA.SETTINGS_STORAGE_KEY] === beforeStored,
    `Dropdown changes mutated active/persisted settings before Save Key: prov=${cfgSettings.aiProvider}, model=${cfgSettings.aiModel}`
  );
  keyEl.value = 'AIza-deferred-save-test';
  makeEl('set-make-primary').checked = true;
  (saveBtn._listeners.click || []).forEach(fn => fn({}));
  assert(
    cfgSettings.aiProvider === 'google-gemini' &&
    cfgSettings.aiModel === 'gemini-3.8-flash' &&
    makeEl('toast').textContent.includes('Settings saved') &&
    !makeEl('toast').classList.contains('hidden') &&
    lastTimeoutMs === 2500,
    `Save Key failed to commit deferred settings or show 2.5s toast (prov=${cfgSettings.aiProvider}, model=${cfgSettings.aiModel}, toast="${makeEl('toast').textContent}", ms=${lastTimeoutMs})`
  );

  QA.clearSavedKeysRegistry();
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-6.2-sol';
  cfgSettings.aiApiKey = 'sk-secret-qa-test';
  cfgSettings.backupProvider = 'none';
  cfgSettings.backupApiKey = '';

  // Test Make Primary checkbox
  const click = id => (makeEl(id)._listeners.click || []).forEach(fn => fn({ target: makeEl(id) }));
  const change = (id, props) => { Object.assign(makeEl(id), props); (makeEl(id)._listeners.change || []).forEach(fn => fn({ target: makeEl(id) })); };
  const saveKey = (prov, key, primary) => {
    change('set-ai-provider', { value: prov });
    makeEl('set-ai-key').value = key;
    makeEl('set-make-primary').checked = primary;
    click('btn-save-api-key');
  };
  const roles = () => QA.getSavedKeysRegistry().map(e => `${e.providerId}:${e.role}`).join(',');
  const resetKeys = () => { QA.clearSavedKeysRegistry(); QA.syncSettingsFromKeyRegistry(); };
  assert(QA.DEFAULT_SETTINGS.autoSyncOnLogin === false, 'Auto-sync must default to off');
  resetKeys();
  assert(roles() === '' && cfgSettings.aiProvider === 'none' && !QA.getFailoverChain().length, `The chain must start empty (${roles()}, ${cfgSettings.aiProvider})`);
  QA.renderSettings();
  assert(!makeEl('set-ai-provider').innerHTML.includes('google-free') && makeEl('set-ai-provider').value === 'google-gemini' && makeEl('set-saved-keys-list').innerHTML.includes('No AI added yet'), 'Without an AI, the form must suggest Gemini and the table must say that it is empty');
  saveKey('groq', 'gsk_one', false);
  assert(roles() === 'groq:Primary' && cfgSettings.aiProvider === 'groq', `The first key must become primary (${roles()})`);
  saveKey('openai', 'sk-two', false);
  assert(roles() === 'groq:Primary,openai:Backup' && cfgSettings.aiProvider === 'groq', `A later unchecked key must not change the primary (${roles()})`);
  saveKey('anthropic', 'sk-ant-three', true);
  assert(roles() === 'anthropic:Primary,groq:Backup,openai:Saved' && cfgSettings.aiProvider === 'anthropic' && !makeEl('set-make-primary').checked, `Make Primary failed (${roles()})`);
  saveKey('medgemma', '', true);
  assert(roles() === 'anthropic:Primary,groq:Backup,openai:Saved' && makeEl('toast').textContent.includes('load MedGemma 2'), `MedGemma must not join the chain before it has loaded (${roles()})`);
  saveKey('groq', '', false);
  assert(roles() === 'anthropic:Primary,groq:Backup,openai:Saved', `Saving a model for a backup key must keep its role (${roles()})`);
  for (const [id, m] of Object.entries(QA.AI_PROVIDERS)) {
    change('set-ai-provider', { value: id });
    assert(makeEl('set-key-guide').innerHTML.includes(m.guideTitle), `Key guide did not follow provider ${id}`);
  }
  QA.clearSavedKeysRegistry();
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-6.2-sol';
  cfgSettings.aiApiKey = 'sk-secret-qa-test';
  cfgSettings.backupProvider = 'none';
  cfgSettings.backupApiKey = '';

  // Test lightweight connectivity-only engine ping (must NOT generate 5 MCQs or touch queue/counters)
  const seqBeforePing = st.genSeq;
  const genCountBeforePing = st.generatedCount;
  const queueLenBeforePing = st.aiQueue.length;
  let pingCapturedBody = null;
  fetchMockImpl = async (_url, init) => {
    pingCapturedBody = JSON.parse(init?.body || '{}');
    return {
      ok: true, status: 200,
      json: async () => ({ choices: [{ message: { content: 'OK' } }] })
    };
  };
  const pingOk = await QA.testEngineConnectivity();
  assert(
    pingOk.ok && pingOk.results[0].reply === 'OK' && pingOk.results[0].role === 'Primary' &&
    !pingCapturedBody?.response_format &&
    pingCapturedBody?.max_completion_tokens === 64 &&
    String(pingCapturedBody?.messages?.[1]?.content || '').includes('Reply with OK') &&
    st.genSeq === seqBeforePing && st.generatedCount === genCountBeforePing && st.aiQueue.length === queueLenBeforePing,
    `Lightweight engine ping invalid: res=${JSON.stringify(pingOk)}, body=${JSON.stringify(pingCapturedBody)}`
  );
  // Also verify HTTP 401 reports failure instead of silently passing
  fetchMockImpl = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: 'Invalid API key' } }) });
  const pingFail = await QA.testEngineConnectivity();
  assert(!pingFail.ok && /401/.test(pingFail.results[0].error), `Expected 401 ping failure, got ${JSON.stringify(pingFail)}`);

  // Test Gemini & Anthropic minimal ping payloads
  cfgSettings.aiProvider = 'google-gemini';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'AIza-ping-test';
  let gemPingBody = null;
  fetchMockImpl = async (_url, init) => {
    gemPingBody = JSON.parse(init?.body || '{}');
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }) };
  };
  const gemPing = await QA.testEngineConnectivity();
  assert(
    gemPing.ok &&
    gemPingBody?.generationConfig?.maxOutputTokens === 256 &&
    !gemPingBody?.generationConfig?.responseMimeType &&
    !gemPingBody?.generationConfig?.responseJsonSchema,
    `Gemini ping invalid: ${JSON.stringify(gemPingBody)}`
  );

  // Verify empty Gemini response logs finishReason
  fetchMockImpl = async () => ({
    ok: true, status: 200,
    json: async () => ({ candidates: [{ content: { parts: [] }, finishReason: 'MAX_TOKENS' }] })
  });
  const gemEmpty = await QA.testEngineConnectivity();
  assert(
    !gemEmpty.ok && /finishReason:\s*MAX_TOKENS/.test(gemEmpty.results[0].error),
    `Expected empty Gemini ping to log finishReason MAX_TOKENS, got ${JSON.stringify(gemEmpty)}`
  );

  cfgSettings.aiProvider = 'anthropic';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'sk-ant-ping-test';
  let anthPingBody = null;
  fetchMockImpl = async (_url, init) => {
    anthPingBody = JSON.parse(init?.body || '{}');
    return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'OK' }] }) };
  };
  const anthPing = await QA.testEngineConnectivity();
  assert(anthPing.ok && anthPingBody?.max_tokens === 256 && !anthPingBody?.output_config, `Anthropic ping invalid: ${JSON.stringify(anthPingBody)}`);

  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-6.2-sol';
  cfgSettings.aiApiKey = 'sk-secret-qa-test';

  // Test manual AI question review & reconsideration
  const reviewBodiesSent = [];
  fetchMockImpl = async (_url, init) => {
    reviewBodiesSent.push(init?.body || '');
    return {
      ok: true, status: 200,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              verdict: 'Nuance / Caveat',
              recommendedAnswer: 0,
              reconsideration: 'The keyed option remains appropriate, though renal adjustment caveat applies.',
              optionBreakdown: ['A: Correct.', 'B: Wrong.', 'C: Wrong.', 'D: Wrong.'],
              updatedRationale: 'Updated concise clinical rationale.'
            })
          }
        }]
      })
    };
  };
  const revResult = await QA.requestAiQuestionReview(QA.CORE_QUESTIONS[0], 'Check guideline nuance please', null);
  const matchedReviewBody = reviewBodiesSent.find(b => b.includes('Check guideline nuance please'));
  assert(revResult.verdict === 'Nuance / Caveat' && Boolean(matchedReviewBody), 'Manual AI question review failed');
  await QA.requestAiQuestionReview(QA.CORE_QUESTIONS[0], 'And in dialysis?', null, revResult);
  const followUp = reviewBodiesSent.at(-1);
  assert(followUp.includes('YOUR PREVIOUS REVIEW: Nuance / Caveat. The keyed option') && followUp.includes('And in dialysis?'), 'A clarification must include the earlier review');
  // Verify temperature is omitted for OpenAI GPT-6 reasoning models
  assert(!JSON.parse(matchedReviewBody).temperature, 'OpenAI GPT-6 request must omit custom temperature');

  cfgSettings.aiProvider = prevAi.aiProvider;
  cfgSettings.aiModel = prevAi.aiModel;
  cfgSettings.aiApiKey = prevAi.aiApiKey;

  const rqStart = js.indexOf('function renderQuiz');
  const rqEnd = js.indexOf('function handleAnswer');
  assert(rqStart !== -1 && rqEnd > rqStart, 'Could not locate renderQuiz() source');
  const rqFn = js.slice(rqStart, rqEnd);
  const order = ['btn-question-menu', 'btn-ai-review-current', '${resultHtml}', '${optsHtml}', '${debrief}', 'id="btn-prev-bottom"', 'id="btn-next-bottom"'].map(x => rqFn.indexOf(x));
  assert(order.every((at, i) => at !== -1 && (!i || at > order[i - 1])), `Expected menu, result, options, evidence, then Previous and Next in renderQuiz() (${order})`);
  const optColors = [...html.matchAll(/--opt: (#\w+);/g)].map(m => m[1]).join();
  assert(optColors === '#eab308,#3b82f6,#f97316,#8b5cf6', 'Option colors must not be red or green, which mean wrong and right');
  assert(QA.getIncorrectOptionNote({ optionNotes: ['Incorrect: Higher mortality in MERINO.'] }, 0) === 'Higher mortality in MERINO.' && QA.getIncorrectOptionNote({ optionNotes: ['Incorrect.'] }, 0) === '', 'Only empty notes may be hidden');

  // Verify Live badge removed once answered + auto-save-only-live-once & no duplicate missed entry
  const liveTestQ = QA.GENERATORS[0].generate('999');
  const modelTestQ = { ...liveTestQ, aiProvider: QA.AI_PROVIDERS['google-gemini'].shortLabel };
  assert([null, { correct: true }].every(a => QA.originBadgeHtml('generated', liveTestQ, a).includes('>Core<')), 'Built-in engine question should show Core badge');
  assert(QA.originBadgeHtml('generated', modelTestQ, null).includes('Live'), 'Unanswered model question should show Live badge');
  assert(QA.originBadgeHtml('generated', { ...liveTestQ, aiProvider: QA.AI_PROVIDERS.medgemma.shortLabel }, null).includes('MG2'), 'MedGemma question should show MG2 badge');
  assert(QA.originBadgeHtml('generated', modelTestQ, { correct: true }) === '', 'Answered live question must hide Live badge');
  assert(QA.canAutoSaveLiveQuestion(liveTestQ), 'Fresh live question should be eligible for auto-save once');
  const wrongIdx = (liveTestQ.answer + 1) % 4;
  cfgSettings.autoKeepLiveToCore = true;
  QA.handleAnswer(liveTestQ, wrongIdx);
  const promotedCount1 = st.customCore.length;
  assert(promotedCount1 === 1 && !QA.canAutoSaveLiveQuestion(liveTestQ), 'Live question must auto-save to Core exactly once');
  assert(QA.hasQuestionBeenAnswered(liveTestQ, null) && QA.originBadgeHtml('generated', modelTestQ, null) === '', 'Previously answered live question must omit Live badge');
  const missedPool = QA.getPendingMissedPool({ domain: liveTestQ.domain });
  const sameStemMissed = missedPool.filter(x => x.q.stem.trim().toLowerCase() === liveTestQ.stem.trim().toLowerCase());
  assert(sameStemMissed.length <= 1, `Duplicate missed question stem in pool (count=${sameStemMissed.length})`);
  // Live and MG2 questions saved to Core are listed as Generated, unless they also have a flag
  assert(!QA.getGeneratedEntries().length, 'A saved built-in question is not a Generated one');
  const mgSaved = QA.keepLiveQuestionInCore({ ...modelTestQ, id: 'AI-MED-900', stem: `Saved MG2 question. ${liveTestQ.stem}` }, { silent: true });
  const liveSaved = QA.keepLiveQuestionInCore({ ...modelTestQ, id: 'AI-GOO-901', stem: `Saved live question. ${liveTestQ.stem}` }, { silent: true });
  assert(QA.getGeneratedEntries().map(e => `${e.id}:${e.category}`).join() === `${mgSaved.id}:MG2,${liveSaved.id}:Live`, 'Saved Live and MG2 questions must be listed as Generated');
  st.flags['AI-MED-900'] = { id: 'AI-MED-900', status: 'Discarded' };
  assert(QA.getGeneratedEntries().length === 1 && QA.isExcludedFromRotation(mgSaved.id) && !QA.isExcludedFromRotation(liveSaved.id), 'Discarding a saved question must also stop its Core copy');
  delete st.flags['AI-MED-900'];
  QA.removeCustomCoreQuestion(mgSaved.id, { silent: true });
  QA.removeCustomCoreQuestion(liveSaved.id, { silent: true });
  // Duplicate check on pushNextStreamCard
  const card1 = QA.pushNextStreamCard({ forceGenerated: true });
  const card2 = QA.pushNextStreamCard({ forceGenerated: true });
  assert(!card1 || !card2 || card1.q.stem !== card2.q.stem, 'Consecutive stream cards must not repeat the same stem');

  const parsedFb = QA.parseFirebaseConfigInput("const firebaseConfig = { apiKey: 'AIzaTest', projectId: 'rx-demo', };");
  assert(parsedFb && parsedFb.apiKey === 'AIzaTest' && parsedFb.projectId === 'rx-demo', 'Firebase JS object config parser failed');
  const merged = QA.mergeCloudAndLocalState(
    { answers: { A: { timestamp: 10, correct: true } }, itemStats: {}, attemptLog: [], flags: {}, customCore: [], streak: 2, bestStreak: 5, generatedCount: 1, recycledCount: 0, genSeq: 1 },
    { answers: { B: { timestamp: 20, correct: true } }, itemStats: {}, attemptLog: [], flags: {}, customCore: [], streak: 4, bestStreak: 9, generatedCount: 3, recycledCount: 1, genSeq: 4 }
  );
  assert(merged.answers.A && merged.answers.B && merged.bestStreak === 9, 'Firebase cloud/local state merge failed');

  // Sync merge: newer answers win (ISO timestamps), deletions and resets stick, XP adds up across devices
  const iso = ms => new Date(ms).toISOString();
  const T = Date.parse('2027-01-01T00:00:00Z');
  const side = (o = {}) => ({ answers: {}, itemStats: {}, attemptLog: [], flags: {}, customCore: [], streak: 0, bestStreak: 0, generatedCount: 0, recycledCount: 0, genSeq: 0, ...o });
  const asCloud = ({ syncMeta = {}, xpTotals, ...o }) => ({ ...o, settings: { syncMeta: { ...syncMeta, xpTotals } } });
  const xpOf = s => Object.values(s.xpTotals).flatMap(d => Object.values(d)).reduce((t, v) => t + v.xp, 0);
  for (const [localMs, cloudMs, want] of [[T + 1000, T, 'local'], [T, T + 1000, 'cloud']]) {
    const m = QA.mergeCloudAndLocalState(side({ answers: { A: { from: 'local', timestamp: iso(localMs) } } }), asCloud(side({ answers: { A: { from: 'cloud', timestamp: iso(cloudMs) } } })));
    assert(m.answers.A.from === want, `Newer answer must win (expected ${want}, got ${m.answers.A.from})`);
  }
  const attempt = (id, ms, device) => ({ id, domain: 'Cardiology', correct: true, xpGained: 35, timestamp: iso(ms), ...(device ? { device } : {}) });
  const devState = (device, ids, ms) => side({ attemptLog: ids.map((id, i) => attempt(id, ms + i, device)), xpTotals: { [device]: { Cardiology: { xp: 35 * ids.length, n: ids.length } } }, streak: ids.length, bestStreak: ids.length });
  let two = QA.mergeCloudAndLocalState(devState('d1', ['a', 'b'], T), asCloud(devState('d2', ['c'], T + 5000)));
  assert(xpOf(two) === 105 && two.streak === 1 && two.attemptLog.map(a => a.id).join('') === 'abc', `Two-device merge wrong (xp=${xpOf(two)}, streak=${two.streak})`);
  two = QA.mergeCloudAndLocalState(two, asCloud(structuredClone(two)));
  assert(xpOf(two) === 105, `Repeated sync must not double XP (${xpOf(two)})`);
  const shared = side({ attemptLog: [attempt('a', T), attempt('b', T + 1)] });
  assert(xpOf(QA.mergeCloudAndLocalState(shared, asCloud(structuredClone(shared)))) === 70, 'XP earned before running totals must not be counted twice');
  const resetLocal = side({ syncMeta: { resetAt: T + 9000, deletedFlags: {}, deletedCore: {} } });
  const old = { ...devState('d2', ['c'], T), answers: { c: { timestamp: iso(T) } }, itemStats: { c: { seenCount: 1, lastSeenAt: T } } };
  for (const m of [QA.mergeCloudAndLocalState(structuredClone(resetLocal), asCloud(structuredClone(old))), QA.mergeCloudAndLocalState(structuredClone(old), asCloud(structuredClone(resetLocal)))]) {
    assert(!Object.keys(m.answers).length && !Object.keys(m.itemStats).length && !m.attemptLog.length && xpOf(m) === 0 && m.bestStreak === 0, 'Reset progress must survive sync in both directions');
  }
  const coreQ = { ...QA.CORE_QUESTIONS[0], id: 'CORE-X', stem: 'Synthetic saved question stem?', promotedAt: iso(T) };
  const delMeta = { resetAt: 0, deletedFlags: { F: T + 10, G: T + 10 }, deletedCore: { 'synthetic saved question stem?': T + 10 } };
  const del = QA.mergeCloudAndLocalState(side({ syncMeta: delMeta }), asCloud(side({ flags: { F: { id: 'F', updatedAt: iso(T) }, G: { id: 'G', updatedAt: iso(T + 20) } }, customCore: [coreQ] })));
  assert(!del.flags.F && del.flags.G && !del.customCore.length, 'Removed flags and saved questions must stay removed unless re-added later');

  // Settings merge per setting: the newer change wins
  const themeWas = cfgSettings.theme, sizeWas = cfgSettings.sessionLength;
  makeEl('set-theme').value = 'light';
  (makeEl('set-theme')._listeners.change || []).forEach(fn => fn({ target: makeEl('set-theme') }));
  QA.mergeCloudSettings({ theme: 'dark', sessionLength: 25, changedAt: { theme: 1, sessionLength: Date.now() + 1000 } });
  assert(cfgSettings.theme === 'light' && cfgSettings.sessionLength === 25, `Settings merge wrong (${cfgSettings.theme}, ${cfgSettings.sessionLength})`);
  cfgSettings.theme = themeWas; cfgSettings.sessionLength = sizeWas;
  const cloudSettings = QA.buildCloudSyncPayload().settings;
  assert(!('aiApiKey' in cloudSettings) && !('aiProvider' in cloudSettings) && Object.keys(cloudSettings).length <= 40, 'Cloud settings must omit device-only keys and fit the Firestore rule limit');

  // XP must never fall when old attempts leave the 500-entry log
  const keepLog = st.attemptLog, keepTotals = st.xpTotals;
  st.attemptLog = Array.from({ length: 500 }, (_, i) => attempt(`x${i}`, T + i)); st.xpTotals = null;
  const xpFull = QA.getSpecialtyProgression().totalXp;
  st.attemptLog.push(...Array.from({ length: 200 }, (_, i) => ({ ...attempt(`y${i}`, T + 1000 + i, 'd1'), xpGained: 5 })));
  st.xpTotals.d1 = { Cardiology: { xp: 1000, n: 200 } };
  QA.saveState();
  const xpAfter = QA.getSpecialtyProgression();
  assert(st.attemptLog.length === 500 && xpAfter.totalXp === xpFull + 1000, `XP fell after log trim (${xpFull} -> ${xpAfter.totalXp})`);
  st.attemptLog = keepLog; st.xpTotals = keepTotals;

  // Built-in questions must work offline
  const keepAnswers = st.answers;
  st.answers = Object.fromEntries(QA.CORE_QUESTIONS.map(q => [q.id, { correct: true }]));
  sandbox.navigator.onLine = false;
  const offItems = QA.buildSessionItems({ setting: 'All', domain: 'Cardiology' });
  sandbox.navigator.onLine = true;
  st.answers = keepAnswers;
  assert(offItems.length > 0, 'Offline session must include built-in questions once Core is done');
  assert(!html.includes('antigravity/web') && html.includes('src="./vendor/tailwindcss.min.js"'), 'Styling must load from the app itself');

  // On-device MedGemma bridge: safe on the web, passes arguments through in the Android app, never rejects
  const webStatus = await QA.MedGemma.getDeviceStatus();
  const webLoad = await QA.MedGemma.loadModel('/m.litertlm');
  assert(webStatus.isAndroid === false && webStatus.modelLoaded === false && webLoad.success === false && webLoad.error, 'MedGemma must report unavailable on the web');
  const prevCap = sandbox.window.Capacitor;
  const mgCalls = [];
  let mgProgress = null;
  sandbox.window.Capacitor = { isNativePlatform: () => true, Plugins: { MedGemma: {
    getDeviceStatus: async () => ({ isAndroid: true, totalRamGb: 12, modelLoaded: false, modelPath: null }),
    loadModel: async a => { mgCalls.push(a.modelPath); return { success: true, backendUsed: 'GPU' }; },
    generateQuestion: async a => { mgCalls.push(a.prompt); throw new Error('boom'); },
    addListener: async (name, fn) => { mgCalls.push(name); mgProgress = fn; return { remove: () => mgCalls.push('removed') }; },
    pickModelFile: async () => { mgProgress({ percent: 50 }); return { success: true, modelPath: '/data/m.litertlm' }; }
  } } };
  const appStatus = await QA.MedGemma.getDeviceStatus();
  const appLoad = await QA.MedGemma.loadModel('/m.litertlm');
  const appGen = await QA.MedGemma.generateQuestion('Q?');
  const appPick = await QA.MedGemma.pickModelFile(e => mgCalls.push(e.percent));
  sandbox.window.Capacitor = prevCap;
  const webPick = await QA.MedGemma.pickModelFile(() => {});
  assert(appPick.modelPath === '/data/m.litertlm' && webPick.success === false && mgCalls.splice(2).join() === 'modelImportProgress,50,removed', 'Model import must report progress, clean up its listener and be unavailable on the web');
  assert(appStatus.isAndroid && appStatus.totalRamGb === 12 && appLoad.backendUsed === 'GPU' && mgCalls.join() === '/m.litertlm,Q?' && appGen.success === false && appGen.error === 'boom', 'MedGemma bridge must pass arguments and convert rejections to errors');

  // Core answers: each letter holds a quarter of them, and no question lists one answer twice
  const firstCore = QA.CORE_QUESTIONS.filter(q => /^[A-Z]+-\d+$/.test(q.id) && !q.id.startsWith('BCPS-'));
  const letterCounts = [0, 1, 2, 3].map(a => firstCore.filter(q => q.answer === a).length);
  assert(firstCore.length === 110 && letterCounts.every(n => n === 27 || n === 28), `Core answers must be spread evenly (${firstCore.length}: ${letterCounts})`);
  assert([...QA.CORE_QUESTIONS, ...QA.GENERATORS.flatMap(g => g.items.map(t => { const b = t.build ? t.build() : t; return { id: g.code, options: [b.c, ...b.d.map(x => x.text)] }; }))].every(q => new Set(q.options.map(QA.getOptionKey)).size === q.options.length), 'A built-in question lists the same answer twice');
  // MedGemma as primary: offline, one question per request, schema in the prompt, built-in fallback only
  QA.renderSettings();
  assert(makeEl('set-ai-provider').innerHTML.includes('value="medgemma" disabled') && html.includes('Android APK only (12 GB+ RAM)'), 'MedGemma must be disabled with a note on the web');
  assert(html.includes('>MedGemma2</h4>') && html.includes('huggingface.co/litert-community/medgemma-2-e4b-it-litert-lm'), 'MedGemma2 settings box or download link missing');
  const mgPrevProvider = cfgSettings.aiProvider;
  const mgPrompts = [], mgToasts = [];
  let mgLoaded = true, mgReply = null;
  const mgQuestion = JSON.stringify({ questions: [{ domain: 'Cardiology', subCategory: 'Heart Failure', stem: 'Synthetic on-device question: which option is the most appropriate next step?', options: ['Ask the provider about option alpha', 'Ask the provider about option bravo', 'Ask the provider about option gamma', 'Ask the provider about option delta'], answer: 1, optionNotes: ['a', 'b', 'c', 'd'], rationale: 'r', citation: 'c', sourceUrl: 'https://x.org' }] });
  sandbox.window.Capacitor = { isNativePlatform: () => true, Plugins: { MedGemma: {
    getDeviceStatus: async () => ({ isAndroid: true, totalRamGb: 12, modelLoaded: mgLoaded, modelPath: '/m.litertlm', backendUsed: 'GPU' }),
    generateQuestion: async a => { mgPrompts.push(a.prompt); return mgReply; },
    showToast: async a => { mgToasts.push(a.message); return { success: true }; }
  } } };
  cfgSettings.aiProvider = 'medgemma';
  sandbox.navigator.onLine = false;
  const mgCfg = { setting: 'All', domain: 'Cardiology' };
  assert(QA.getFailoverChain().map(n => n.provId).join() === 'medgemma', 'MedGemma must fall back only to the built-in questions');
  mgReply = { success: true, responseText: 'Here it is:\n```json\n' + mgQuestion + '\n```\nDone.' };
  const mgOk = await QA.generateWithFailover(mgCfg, true);
  assert(mgOk.q?.stem.startsWith('Synthetic on-device') && !mgOk.failedOver && mgPrompts.length === 1 && mgPrompts[0].includes('Write 1 multiple-choice') && mgPrompts[0].includes('"optionNotes"'), 'MedGemma must accept fenced JSON from a one-question schema prompt while offline');
  mgReply = { success: true, responseText: '{"questions":[{"stem": oops' };
  const mgBad = await QA.generateWithFailover(mgCfg, true);
  mgReply = { success: false, error: 'native error' };
  const mgFail = await QA.generateWithFailover(mgCfg, true);
  mgLoaded = false;
  const mgUnloaded = await QA.generateWithFailover(mgCfg, true);
  assert([mgBad, mgFail, mgUnloaded].every(x => x.q && !x.q.aiProvider && x.failedOver) && mgPrompts.length === 4, `MedGemma failures must fall back to built-in questions (${mgPrompts.length} prompts)`);
  assert(mgToasts.length === 3 && mgToasts[1].includes('native error') && mgToasts[2].includes('not loaded'), `MedGemma failures must show an Android toast (${mgToasts.join(' | ')})`);
  // AI Review stops a question that is being written, goes first, and the question is then written again
  const turnOrder = [];
  let stopCurrent = null;
  const turnCap = sandbox.window.Capacitor;
  const device = { provId: 'medgemma', model: 'm', label: 'M' };
  sandbox.window.Capacitor = { isNativePlatform: () => true, Plugins: { MedGemma: {
    getDeviceStatus: async () => ({ isAndroid: true, modelLoaded: true, modelPath: '/m' }),
    cancelGeneration: async () => { stopCurrent?.({ success: false, error: 'cancelled' }); return { success: true }; },
    generateQuestion: ({ prompt }) => new Promise(res => {
      const name = prompt.includes('REVIEW') ? 'review' : 'question';
      turnOrder.push(name);
      stopCurrent = res;
      if (name === 'review' || turnOrder.length > 1) setTimeout(() => res({ success: true, responseText: name }), 5);
    })
  } } };
  const writing = QA.callCloudProvider(device, { system: '', user: 'WRITE' }, 1000);
  await new Promise(r => setTimeout(r, 5));
  const reviewed = QA.callCloudProvider(device, { system: '', user: 'REVIEW', urgent: true }, 1000);
  const turnResults = await Promise.all([reviewed, writing]);
  sandbox.window.Capacitor = turnCap;
  assert(turnOrder.join() === 'question,review,question' && turnResults.join() === 'review,question', `AI Review must go before a question and the question must resume (${turnOrder})`);

  // Failover chain: the order decides the roles, and MedGemma can sit anywhere in it
  const chainBefore = QA.getSavedKeysRegistry().slice();
  QA.clearSavedKeysRegistry();
  QA.syncSettingsFromKeyRegistry();
  const chainIds = () => QA.getSavedKeysRegistry().map(e => `${e.providerId}:${e.role}`).join();
  const loadedCap = sandbox.window.Capacitor;
  const setDevice = status => { sandbox.window.Capacitor = { ...loadedCap, Plugins: { MedGemma: { ...loadedCap.Plugins.MedGemma, getDeviceStatus: async () => status } } }; };
  const device0 = { isAndroid: true, totalRamGb: 12, modelLoaded: false, modelPath: '' };
  setDevice(device0);
  await QA.refreshMedGemmaStatus();
  assert(chainIds() === '', `The Android chain must start empty (${chainIds()})`);
  setDevice({ ...device0, modelPath: '/m' });
  await QA.refreshMedGemmaStatus();
  assert(chainIds() === '', 'An imported model that has not loaded yet must stay out of the chain');
  QA.upsertSavedKeyEntry({ providerId: 'groq', modelId: 'default', apiKey: 'gsk_chain' });
  setDevice({ ...device0, modelPath: '/m', modelLoaded: true });
  await QA.refreshMedGemmaStatus();
  assert(chainIds() === 'groq:Primary,medgemma:Backup', `MedGemma must join the chain once it has loaded (${chainIds()})`);
  setDevice({ isAndroid: false });
  await QA.refreshMedGemmaStatus();
  setDevice({ ...device0, modelPath: '/m' });
  await QA.refreshMedGemmaStatus();
  assert(chainIds() === 'groq:Primary,medgemma:Backup', 'MedGemma must stay in the chain after a restart');
  QA.moveToPrimary(QA.getSavedKeysRegistry().find(e => e.providerId === 'medgemma'));
  QA.syncSettingsFromKeyRegistry();
  assert(chainIds() === 'medgemma:Primary,groq:Backup' && cfgSettings.aiProvider === 'medgemma', `MedGemma must move to primary (${chainIds()})`);
  setDevice(device0);
  await QA.refreshMedGemmaStatus();
  assert(chainIds() === 'groq:Primary' && cfgSettings.aiProvider === 'groq', `MedGemma must leave the chain when its file is removed (${chainIds()})`);
  setDevice({ ...device0, modelPath: '/m', modelLoaded: true });
  await QA.refreshMedGemmaStatus();
  assert(QA.getUsableChain().map(n => n.provId).join() === 'groq,medgemma', 'Questions and AI Review must follow the chain order');
  sandbox.window.Capacitor = loadedCap;
  const chainRows = QA.getSavedApiKeysSummary();
  assert(chainRows[1].providerLabel === 'MedGemma2' && chainRows[1].maskedKey === 'N/A' && !chainRows[1].canRemove && chainRows[0].maskedKey === '***********', 'MedGemma row must show N/A and cannot be removed');
  // An online AI writes, and MedGemma refines only the wording
  QA.upsertSavedKeyEntry({ providerId: 'openrouter', modelId: 'default', apiKey: 'sk-or-chain' });
  QA.moveToPrimary(QA.getSavedKeysRegistry().find(e => e.providerId === 'medgemma'));
  QA.moveToPrimary(QA.getSavedKeysRegistry().find(e => e.providerId === 'groq'));
  QA.syncSettingsFromKeyRegistry();
  assert(QA.getLiveWriters().map(n => n.provId).join() === 'openrouter,groq', `Writing must start with the online model after MedGemma (${QA.getLiveWriters().map(n => n.provId)})`);
  const fetchBefore = fetchMockImpl, onLineBefore = sandbox.navigator.onLine, draftQueue = st.aiQueue;
  sandbox.navigator.onLine = true;
  st.aiQueue = [];
  let writerBody = '';
  const draftStem = n => `A ${40 + n}-year-old patient who is not pregnant has synthetic condition ${n}. Which option is the most appropriate next step?`;
  fetchMockImpl = async (u, o) => {
    writerBody = o.body;
    const questions = [1, 2, 3].map(n => ({ ...JSON.parse(mgQuestion).questions[0], domain: 'Infectious Diseases', stem: draftStem(n), rationale: `Synthetic reason number ${n} explains why this is the best option here.` }));
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ questions }) } }] }) };
  };
  assert(await QA.writeLiveDrafts({ setting: 'All', domain: 'All', exam: 'BCIDP' }, 3) === 3 && st.aiQueue.every(q => q.exam === 'BCIDP' && q.needsRefine && q.liveCheck.startsWith('Written by')), 'An online AI must write the exam questions that MedGemma refines');
  assert(writerBody.includes('EXACTLY 3 distinct') && writerBody.includes('BCIDP') && !/Specialty: (?!Infectious Diseases)/.test(writerBody), 'The online AI must be asked for the exam and its topics only');
  const [liveDraft] = st.aiQueue;
  const refine = reply => QA.applyRefinement(liveDraft, reply);
  const better = refine({ stem: liveDraft.stem.replace('A 41-year-old patient', 'A patient aged 41'), rationale: 'This option is best here for synthetic reason 1.', options: ['x'], answer: 3 });
  assert(better.refined && better.stem.startsWith('A patient aged 41') && better.rationale.startsWith('This option') && better.options === liveDraft.options && better.answer === liveDraft.answer, 'MedGemma may edit the wording, never the options or the answer');
  for (const stem of [liveDraft.stem.replace('41', '14'), liveDraft.stem.replace('not ', ''), liveDraft.stem.replace('Which option', `Which option besides ${liveDraft.options[liveDraft.answer]}`), 'Which option?', undefined, 7]) {
    assert(!refine({ stem }).refined && refine({ stem }).stem === liveDraft.stem, `An edit that changes the facts must not be used (${stem})`);
  }
  assert(!refine(null).refined && !refine({ rationale: 'Give 500 mg, because that is best for this patient in this case here.' }).refined, 'A new number must not be used');
  cfgSettings.medgemmaLiveCheck = false;
  assert(!QA.getLiveWriters().length && await QA.writeLiveDrafts({ domain: 'All' }, 1) === 0, 'MedGemma must write alone when the setting is off');
  cfgSettings.medgemmaLiveCheck = true;
  // One failed call must not leave the rest to MedGemma, and the log must name every failed call
  const liveStream = st.streamHistory, setTimeoutBefore = sandbox.setTimeout, capBefore = sandbox.window.Capacitor;
  sandbox.setTimeout = (fn, ms) => { if (ms === 3000) queueMicrotask(fn); return 0; };
  QA.setFilters({ setting: 'All', domain: 'All', exam: 'BCIDP' });
  const runLive = async isUp => {
    const asked = [];
    let serial = 0;
    st.aiQueue = [];
    Object.keys(QA.providerHealth).forEach(k => delete QA.providerHealth[k]);
    sandbox.window.Capacitor = { ...loadedCap, Plugins: { MedGemma: { ...loadedCap.Plugins.MedGemma,
      getDeviceStatus: async () => ({ ...device0, modelPath: '/m', modelLoaded: true }),
      generateQuestion: async ({ prompt }) => {
        const refining = prompt.includes('REFINE');
        asked.push(refining ? 'refine' : 'alone');
        if (refining) return { success: true, responseText: '{}' };
        // As if the pause after repeated errors ended while MedGemma was writing
        Object.keys(QA.providerHealth).forEach(k => delete QA.providerHealth[k]);
        const q = JSON.parse(mgQuestion).questions[0];
        return { success: true, responseText: JSON.stringify({ questions: [{ ...q, stem: `On-device case ${++serial}: which option is the most appropriate next step?` }] }) };
      } } } };
    fetchMockImpl = async (u, o) => {
      asked.push('online');
      if (!isUp(asked)) return { ok: false, status: 503, json: async () => ({ error: { message: 'overloaded' } }) };
      const count = Number(/EXACTLY (\d+) distinct/.exec(JSON.parse(o.body).messages[1].content)[1]);
      const questions = Array.from({ length: count }, () => ({ ...JSON.parse(mgQuestion).questions[0], domain: 'Infectious Diseases', stem: draftStem(++serial), rationale: `Synthetic reason number ${serial} explains why this is the best option here.` }));
      return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify({ questions }) } }] }) };
    };
    await QA.fillOnDeviceQueue({ setting: 'All', domain: 'All', exam: 'BCIDP' }, { stopped: false });
    return asked;
  };
  const afterOneFailure = await runLive(asked => asked.filter(x => x === 'online').length > 2); // both online models fail once
  assert(!afterOneFailure.includes('alone') && st.aiQueue.length === 5 && st.aiQueue.every(q => !q.needsRefine && !q.liveCheck.includes('alone')), `The online AI must be asked again after a failure, and MedGemma must refine (${afterOneFailure})`);
  const afterOutage = await runLive(asked => asked.includes('alone'));
  assert(afterOutage.filter(x => x === 'alone').length === 1 && afterOutage.indexOf('online') === 0 && st.aiQueue.length === 5, `The online AI must take over again once it answers (${afterOutage})`);
  const neverUp = await runLive(() => false);
  const aloneLogs = st.aiQueue.map(q => QA.getQuestionLog().links[q.id].ids.map(id => QA.getQuestionLog().calls[id]));
  assert(neverUp.filter(x => x === 'alone').length === 5 && neverUp.filter(x => x === 'online').length <= 8, `MedGemma must write alone during an outage, without endless calls (${neverUp})`);
  assert(aloneLogs.length === 5 && aloneLogs.every(calls => calls.some(c => c.problem.includes('503')) && calls.at(-1).provider.includes('MedGemma')) && st.aiQueue.every(q => q.liveCheck.includes('no online AI')), 'The log of a question by MedGemma alone must show the failed online calls');
  Object.keys(QA.providerHealth).forEach(k => delete QA.providerHealth[k]);
  QA.setFilters({ setting: 'All', domain: 'All' });
  sandbox.setTimeout = setTimeoutBefore;
  sandbox.window.Capacitor = capBefore;
  st.streamHistory = liveStream;
  st.aiQueue = draftQueue;
  // One drug under two names is one answer
  const twice = QA.validateLiveAiQuestion({ id: 'x', domain: 'Infectious Diseases', stem: 'Which agent is the most appropriate choice for oral therapy in this patient?', options: ['Clindamycin', 'Trimethoprim-sulfamethoxazole', 'Linezolid', 'TMP-SMX'], answer: 2 });
  assert(!twice.ok && twice.reasons.join().includes('same drug'), 'TMP-SMX next to trimethoprim-sulfamethoxazole must be rejected');
  assert(QA.getOptionKey('Oral trimethoprim/sulfamethoxazole (Bactrim)') === QA.getOptionKey('PO TMP-SMX') && QA.getOptionKey('Warfarin (INR 2-3)') !== QA.getOptionKey('Warfarin (INR 3-4)') && QA.getOptionKey('Aspirin 81 mg') !== QA.getOptionKey('ASA 325 mg'), 'Option names are compared wrongly');
  fetchMockImpl = fetchBefore;
  sandbox.navigator.onLine = onLineBefore;
  QA.clearSavedKeysRegistry();
  chainBefore.forEach(e => QA.getSavedKeysRegistry().push(e));
  QA.syncSettingsFromKeyRegistry();

  // MedGemma2 tab: every exam uses real topics, and a failure never serves a built-in question
  assert(Object.keys(QA.EXAM_FOCUS).join() === 'General,NAPLEX,BCACP,BCCP,BCCCP,BCEMP,BCGP,BCIDP,BCOP,BCPMP,BCPPS,BCPS,BCPP', 'Unexpected exam list');
  for (const [exam, focus] of Object.entries(QA.EXAM_FOCUS)) {
    for (const t of focus.topics) {
      const [d, sub] = t.split(/: (.*)/);
      assert(QA.SPECIALTY_SUBTOPICS[d] && (!sub || QA.SPECIALTY_SUBTOPICS[d].includes(sub)), `${exam} uses an unknown topic: ${t}`);
    }
    const topic = QA.pickExamTopic(exam);
    const examPrompt = QA.buildMedGemmaWriterSpec(topic).user;
    assert(QA.buildClinicalBatchPrompt(topic, 1).user.includes(focus.style) && examPrompt.includes(topic.subtopic) && examPrompt.includes(focus.style), `${exam} prompt is missing its topic or style`);
  }
  // Exam focus: the stream only serves questions for that exam
  const queueBefore = st.aiQueue;
  st.aiQueue = [liveTestQ, { ...liveTestQ, id: 'AI-MED-QA', stem: `${liveTestQ.stem} `.replace(/^/, 'In a focused review: '), exam: 'BCPS' }];
  assert(!QA.dequeueAiQuestion({ domain: 'All', exam: 'BCOP' }) && st.aiQueue.length === 2, 'A question for another exam must stay in the queue');
  QA.setFilters({ setting: 'All', domain: 'All', exam: 'BCPS' });
  const focusCard = QA.pushNextStreamCard();
  assert(focusCard?.q.exam === 'BCPS' && focusCard.q.aiProvider === liveTestQ.aiProvider && !focusCard.meta.builtIn, 'Exam focus must serve its own question first');
  await QA.prefetchSettled();
  const borrowed = QA.pushNextStreamCard();
  assert(borrowed.q.id === liveTestQ.id && borrowed.q.exam === 'BCPS' && !borrowed.meta.builtIn && !st.aiQueue.length, 'Any preloaded question on the topics must come before a built-in one');
  await QA.prefetchSettled();
  // Without a ready question, an exam focus serves built-in ones on its topics: unseen, then missed, then the rest
  const focusAnswers = st.answers, focusStats = st.itemStats;
  for (const exam of Object.keys(QA.EXAM_FOCUS)) {
    st.answers = {};
    st.itemStats = {};
    QA.setFilters({ setting: 'All', domain: 'All', exam });
    const own = QA.CORE_QUESTIONS.filter(q => ['General', 'NAPLEX', 'BCPS'].includes(exam) || QA.isExamTopic(q, exam));
    const first = QA.pushNextStreamCard();
    assert(first?.q.exam === exam && first.meta.builtIn && (own.length ? own.some(q => q.id === first.q.id) : QA.isExamTopic(first.q, exam)), `${exam} must start with a built-in question on its topics (${first?.q.id})`);
    if (own.length) {
      own.forEach(q => { st.answers[q.id] = { correct: true }; });
      st.itemStats[own[0].id] = { seenCount: 1, lastSeenAt: 1, lastCorrect: false, wrongCount: 1, correctCount: 0 };
      const missed = QA.pushNextStreamCard();
      assert(missed.q.id === own[0].id && missed.meta.reason === 'recycled-missed' && missed.meta.builtIn, `${exam} must repeat a missed question once all are seen (${missed.q.id})`);
      st.answers[own[0].id] = { correct: true };
      st.itemStats[own[0].id].lastCorrect = true;
    }
    for (let i = 0; i < 12; i++) {
      const rest = QA.pushNextStreamCard();
      assert(rest?.q.exam === exam && (['General', 'NAPLEX', 'BCPS'].includes(exam) || QA.isExamTopic(rest.q, exam)), `${exam} served a question off its topics (${rest?.q.domain}: ${rest?.q.subCategory})`);
    }
  }
  st.answers = focusAnswers;
  st.itemStats = focusStats;
  await QA.prefetchSettled();
  QA.setFilters({ setting: 'All', domain: 'All' });
  st.aiQueue = queueBefore;
  const mgToastCount = mgToasts.length;
  const shortSpec = QA.buildMedGemmaWriterSpec(QA.pickExamTopic('BCCP'));
  assert(QA.buildOnDevicePrompt({ ...shortSpec, short: true }).includes('stem under 35 words') && QA.buildOnDevicePrompt(shortSpec).includes('stem under 90 words'), 'Only the first question must be asked for as a short one');
  const mgExam = await QA.generateWithFailover(QA.pickExamTopic('BCCP'), true, { onDeviceOnly: true });
  assert(!mgExam.q && mgExam.deviceError.includes('not loaded') && mgToasts.length === mgToastCount, 'MedGemma2 tab must report its own errors');
  assert(['tab-medgemma', 'medgemma-notice-modal', 'medgemma-notice-hide'].every(id => html.includes(`id="${id}"`)), 'MedGemma2 tab or notice missing');
  sandbox.navigator.onLine = true;
  sandbox.window.Capacitor = prevCap;
  cfgSettings.aiProvider = mgPrevProvider;

  // Verify Firestore payload contains zero undefined fields after recordSeen & keepLiveQuestionInCore
  QA.recordSeen(QA.CORE_QUESTIONS[0]);
  const liveForCloud = QA.GENERATORS[1].generate('777');
  QA.keepLiveQuestionInCore(liveForCloud, { silent: true });
  const fbPayload = QA.buildCloudSyncPayload();
  const findUndefined = (obj, path = '') => {
    if (obj === undefined) return path || '<root>';
    if (obj && typeof obj === 'object') {
      for (const [k, v] of Object.entries(obj)) {
        const hit = findUndefined(v, path ? `${path}.${k}` : k);
        if (hit) return hit;
      }
    }
    return null;
  };
  const undefPath = findUndefined(fbPayload);
  assert(!undefPath, `Firestore sync payload contains unsupported undefined at "${undefPath}"`);

  // Verify version.json parity and manual/background update checks
  const versionJsonPath = path.resolve(__dirname, '..', 'version.json');
  assert(fs.existsSync(versionJsonPath), 'Missing version.json in repository root');
  const versionJson = JSON.parse(fs.readFileSync(versionJsonPath, 'utf8'));
  assert(
    QA.APP_VERSION === '2.5.2' &&
    versionJson.version === QA.APP_VERSION &&
    versionJson.lastUpdated === QA.APP_LAST_UPDATED &&
    makeEl('app-version-label').textContent === QA.APP_VERSION &&
    makeEl('app-updated-label').textContent === QA.APP_LAST_UPDATED,
    `version.json / local constant mismatch: ${JSON.stringify({ local: QA.APP_VERSION, date: QA.APP_LAST_UPDATED, remote: versionJson })}`
  );
  assert(
    QA.compareAppVersions('2.7.0', '2.5.2') === 1 &&
    QA.compareAppVersions('2.5.2', '2.5.2') === 0 &&
    QA.compareAppVersions('2.1.0', '2.5.2') === -1,
    'compareAppVersions semver comparison failed'
  );

  // Verify Google Sign-In error formatter mappings
  assert(QA.formatGoogleSignInError({ code: '12501' }) === 'Google sign-in canceled', 'Code 12501 must map to canceled');
  assert(QA.formatGoogleSignInError({ code: '16' }) === 'Google sign-in canceled', 'Code 16 must map to canceled');
  assert(/Network error/i.test(QA.formatGoogleSignInError({ code: '7' })), 'Code 7 must map to network error');
  assert(/SHA-1 mismatch/i.test(QA.formatGoogleSignInError({ code: '10' })), 'Code 10 must map to SHA-1 mismatch');
  assert(/12500/.test(QA.formatGoogleSignInError({ code: '12500' })), 'Code 12500 must map to configuration error');

  const toastEl = makeEl('toast');
  const bannerEl = makeEl('app-update-banner');
  const settingsNoticeEl = makeEl('settings-update-notice');
  const resetToast = () => { toastEl.textContent = ''; toastEl.classList.add('hidden'); };

  // Current version (manual -> "Up to date" toast + cache:'no-store' + cache-busting query)
  let seenUpdateUrl = '';
  let seenUpdateOpts = null;
  fetchMockImpl = async (url, opts) => {
    seenUpdateUrl = String(url);
    seenUpdateOpts = opts;
    return { ok: true, status: 200, json: async () => ({ version: '2.5.2', lastUpdated: QA.APP_LAST_UPDATED }) };
  };
  resetToast();
  const upToDateManual = await QA.checkForAppUpdates({ silent: false });
  assert(
    upToDateManual.ok && !upToDateManual.updateAvailable &&
    seenUpdateUrl.startsWith(QA.APP_VERSION_JSON_URL) && /[?&]_=\d+/.test(seenUpdateUrl) &&
    seenUpdateOpts?.cache === 'no-store' &&
    !seenUpdateOpts?.headers &&
    toastEl.textContent === 'Up to date' && !toastEl.classList.contains('hidden'),
    `Manual current update check invalid: ${JSON.stringify({ res: upToDateManual, seenUpdateUrl, seenUpdateOpts, toast: toastEl.textContent })}`
  );

  // Current version (silent background -> no toast, no notice)
  resetToast();
  const upToDateSilent = await QA.checkForAppUpdates({ silent: true });
  assert(
    upToDateSilent.ok && !upToDateSilent.updateAvailable &&
    toastEl.textContent === '' && toastEl.classList.contains('hidden') &&
    bannerEl.classList.contains('hidden') && settingsNoticeEl.classList.contains('hidden'),
    'Silent current update check must do nothing'
  );

  // Offline / network error (manual -> "Unable to connect", silent -> no-op)
  sandbox.navigator.onLine = false;
  resetToast();
  const offlineManual = await QA.checkForAppUpdates({ silent: false });
  assert(!offlineManual.ok && toastEl.textContent === 'Unable to connect' && !toastEl.classList.contains('hidden'), 'Offline manual check must show "Unable to connect" toast');
  resetToast();
  const offlineSilent = await QA.checkForAppUpdates({ silent: true });
  assert(!offlineSilent.ok && toastEl.textContent === '' && toastEl.classList.contains('hidden'), 'Offline silent check must do nothing');
  sandbox.navigator.onLine = true;

  fetchMockImpl = async () => { throw new Error('Network down'); };
  resetToast();
  const errManual = await QA.checkForAppUpdates({ silent: false });
  assert(!errManual.ok && toastEl.textContent === 'Unable to connect' && !toastEl.classList.contains('hidden'), 'Error manual check must show "Unable to connect" toast');
  resetToast();
  const errSilent = await QA.checkForAppUpdates({ silent: true });
  assert(!errSilent.ok && toastEl.textContent === '' && toastEl.classList.contains('hidden'), 'Error silent check must do nothing');

  // Newer version on Web -> shows reload button
  fetchMockImpl = async () => ({
    ok: true, status: 200,
    json: async () => ({ version: '2.7.0', lastUpdated: 'Jan 05, 2027', releaseUrl: QA.APP_RELEASE_PAGE_URL })
  });
  const webUpd = await QA.checkForAppUpdates({ silent: true });
  assert(
    webUpd.ok && webUpd.updateAvailable && webUpd.remoteVersion === '2.7.0' &&
    !bannerEl.classList.contains('hidden') && !settingsNoticeEl.classList.contains('hidden') &&
    bannerEl.innerHTML.includes('data-update-reload') && settingsNoticeEl.innerHTML.includes('data-update-reload'),
    `Newer web version check failed: ${JSON.stringify({ webUpd, banner: bannerEl.innerHTML })}`
  );

  // Newer version on Capacitor Android APK -> shows latest release page link
  sandbox.window.Capacitor = { isNativePlatform: () => true };
  try {
    const apkUpd = await QA.checkForAppUpdates({ silent: false });
    assert(
      apkUpd.ok && apkUpd.updateAvailable &&
      !bannerEl.classList.contains('hidden') && !settingsNoticeEl.classList.contains('hidden') &&
      bannerEl.innerHTML.includes(QA.APP_RELEASE_PAGE_URL) && settingsNoticeEl.innerHTML.includes('data-update-release-link'),
      `Newer APK version check failed: ${JSON.stringify({ apkUpd, banner: bannerEl.innerHTML })}`
    );
  } finally {
    delete sandbox.window.Capacitor;
  }

  // Verify 30-second cooldown on Test Engine button
  assert(QA.TEST_ENGINE_COOLDOWN_MS === 30000, 'Expected TEST_ENGINE_COOLDOWN_MS to equal 30000');
  QA.setLastTestEngineAt(0);
  const testBtnEl = makeEl('btn-set-test');
  const prevTestAi = {
    aiProvider: cfgSettings.aiProvider,
    aiModel: cfgSettings.aiModel,
    aiApiKey: cfgSettings.aiApiKey
  };
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'default';
  cfgSettings.aiApiKey = 'sk-cooldown-qa-test';
  let testBtnCalls = 0;
  fetchMockImpl = async () => {
    testBtnCalls++;
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'OK' } }] }) };
  };
  try {
    await Promise.all((testBtnEl._listeners.click || []).map(fn => fn({})));
    assert(
      testBtnCalls === 1 && testBtnEl.disabled === true && QA.getTestEngineCooldownRemainingMs() > 0,
      `First Test Engine click failed cooldown state (calls=${testBtnCalls}, disabled=${testBtnEl.disabled}, rem=${QA.getTestEngineCooldownRemainingMs()})`
    );
    await Promise.all((testBtnEl._listeners.click || []).map(fn => fn({})));
    assert(testBtnCalls === 1, `Second immediate Test Engine click must be blocked by 30s cooldown (calls=${testBtnCalls})`);
    QA.setLastTestEngineAt(Date.now() - 30001);
    assert(
      testBtnEl.disabled === false && testBtnEl.textContent === 'Test Engine',
      `Test Engine button did not re-enable after 30s (disabled=${testBtnEl.disabled}, text="${testBtnEl.textContent}")`
    );
    await Promise.all((testBtnEl._listeners.click || []).map(fn => fn({})));
    assert(testBtnCalls === 2, `Test Engine click after 30s cooldown should run a 2nd check (calls=${testBtnCalls})`);
    // A failed test can be repeated right away, and the backup is tested after the primary
    QA.setLastTestEngineAt(0);
    Object.assign(cfgSettings, { backupProvider: 'groq', backupModel: 'default', backupApiKey: 'gsk_qa_backup' });
    const testedUrls = [];
    fetchMockImpl = async (url) => {
      testedUrls.push(String(url));
      return String(url).includes('groq')
        ? { ok: false, status: 401, json: async () => ({ error: { message: 'bad key' } }) }
        : { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'OK' } }] }) };
    };
    await Promise.all((testBtnEl._listeners.click || []).map(fn => fn({})));
    const testText = makeEl('set-test-status').textContent;
    assert(
      testedUrls.length === 2 && testedUrls[0].includes('openai') && testedUrls[1].includes('groq') &&
      /^Primary: .* is ready .*\nBackup: .* failed: .*401/.test(testText) && QA.getTestEngineCooldownRemainingMs() === 0 && !testBtnEl.disabled,
      `Engine test must check primary then backup, with no cooldown after a failure (urls=${testedUrls}, text=${testText})`
    );
  } finally {
    QA.syncSettingsFromKeyRegistry();
    QA.setLastTestEngineAt(0);
    cfgSettings.aiProvider = prevTestAi.aiProvider;
    cfgSettings.aiModel = prevTestAi.aiModel;
    cfgSettings.aiApiKey = prevTestAi.aiApiKey;
  }

  console.log('  [PASS 8/8] Runtime VM tests: Structured 5-Batch, 2-From-End Prefetch, Provider Default, 5Q/10Q, Disclaimer, Export, Key Table, AI Review, Version Check, Cooldown & Firebase Sync ALL PASSED');
  console.log('\nALL 8 QA CHECKS PASSED.');
};

runAsyncTests().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
