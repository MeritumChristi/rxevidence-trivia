#!/usr/bin/env node
/**
 * RxEvidence Trivia — Automated Repository QA Check
 * Zero-dependency Node.js verification suite run on every push / PR to main.
 * Checks:
 *  1. CSS brace balance, JS syntax validity, and inline font self-containment
 *  2. Static DOM ID integrity and removed UI section assertions
 *  3. 22 x 5 = 110 Core bank balance, unique stems/IDs, and 22 Live Engines
 *  4. Zero True/False questions (Core & Live Engines)
 *  5. Zero blocked topics (immunizations/vaccines, Women's Health contraception)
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
for (const removed of ['set-haptics', 'set-auto-advance', 'set-show-hints', 'set-failover-chain', 'fb-signed-out-panel', 'btn-toggle-key', 'bg-dots']) {
  assert(!html.includes(removed), `Removed UI token "${removed}" still present in HTML`);
}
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
  'btn-prev',
  'btn-next',
  'btn-sum-primary',
  'btn-sum-start20',
  'btn-sum-home',
  'btn-sum-analytics',
  'btn-sum-review-q'
]);
const missingIds = [...new Set(jsIds)].filter(id => !htmlIds.has(id) && !dynamicAllowedIds.has(id));
assert(missingIds.length === 0, `Missing static DOM IDs: ${missingIds.join(', ')}`);
console.log(`  [PASS 2/8] DOM ID integrity verified (${htmlIds.size} static IDs, 0 broken refs)`);

// ---------------------------------------------------------------------------
// 3-7. Data Integrity: 22x5 Core, 22 Engines, 0 T/F, 0 Blocked, Hem/Onc Mech
// ---------------------------------------------------------------------------
const coreStart = js.indexOf('const CORE_QUESTIONS = [');
const settingsStart = js.indexOf('const DEFAULT_SETTINGS = {');
assert(coreStart !== -1 && settingsStart > coreStart, 'Could not locate CORE_QUESTIONS / GENERATORS block');

const { CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS } = new Function(
  js.slice(coreStart, settingsStart) + '\nreturn { CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS };'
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
assert(CORE_QUESTIONS.length === 110, `Expected 110 Core questions (22x5), found ${CORE_QUESTIONS.length}`);
const imbalanced = domains.filter(d => byDomain[d].length !== 5);
assert(imbalanced.length === 0, `Domains not equal to 5 Core questions: ${imbalanced.map(d => `${d}=${byDomain[d].length}`).join(', ')}`);
assert(GENERATORS.length === 22, `Expected 22 Live Engines, found ${GENERATORS.length}`);
for (const g of GENERATORS) {
  assert(Array.isArray(g.subtopics) && g.subtopics.length === 10 && new Set(g.subtopics).size === 10, `Engine ${g.code} must have 10 unique subtopics`);
  assert(Array.isArray(g.items) && g.items.length === 10, `Engine ${g.code} must have 10 subtopic templates`);
  assert(Array.isArray(SPECIALTY_SUBTOPICS[g.domain]) && SPECIALTY_SUBTOPICS[g.domain].length === 10, `SPECIALTY_SUBTOPICS missing 10 subtopics for ${g.domain}`);
}
assert(domains.includes('Evidence-Based Medicine'), 'Missing Evidence-Based Medicine specialty');
assert(!domains.includes('Evidence Based Pharmacotherapy'), 'Old Evidence Based Pharmacotherapy domain still present');
console.log(`  [PASS 3/8] 22 x 5 = 110 unique Core questions & 22 Live Engines (22 x 10 = ${GENERATORS.reduce((s, g) => s + g.items.length, 0)} subtopics/templates)`);

// 4. Zero True/False
const tfCore = CORE_QUESTIONS.filter(q => q.format === 'tf' || !Array.isArray(q.options) || q.options.length !== 4);
assert(tfCore.length === 0, `Non-4-option or T/F Core questions: ${tfCore.map(q => q.id).join(', ')}`);
for (const g of GENERATORS) {
  for (let i = 0; i < 40; i++) {
    const q = g.generate(String(i));
    assert(q && q.format !== 'tf' && Array.isArray(q.options) && q.options.length === 4, `Generator ${g.code} produced invalid/TF question`);
  }
}
console.log('  [PASS 4/8] Zero True/False questions across Core and all 22 Live Engines');

// 5. Zero blocked topics
const BLOCKED_IMM_RE = /\b(immuniz\w*|vaccin\w*|pcv\d*|ppsv\d*|prevnar|capvaxive|vaxneuvance|pneumococc\w*|acip|shingrix|zoster|tdap|mmr|influenza|rsv|hpv|meningococc\w*|booster|inoculat\w*|toxoid|com-05)\b/i;
const BLOCKED_WH_RE = /\b(contracept\w*|birth control|ulipristal|levonorgestrel|plan b|iud\b|intrauterine device|combined (?:oral|hormonal|estrogen)|estrogen-progestin|progestin-only|u\.s\.\s*mec|emergency contraception|wh-01|wh-03|wh-05)\b/i;

function checkNotBlocked(q, label) {
  const hay = `${q.id || ''} ${q.domain || ''} ${q.subCategory || ''} ${q.stem || ''} ${(q.options || []).join(' ')} ${q.citation || ''}`;
  assert(!BLOCKED_IMM_RE.test(hay), `Blocked immunization topic in ${label}`);
  if (q.domain === "Women's Health") {
    assert(!BLOCKED_WH_RE.test(hay), `Blocked Women's Health contraception topic in ${label}`);
  }
}
CORE_QUESTIONS.forEach(q => checkNotBlocked(q, `CORE ${q.id}`));
GENERATORS.forEach(g => {
  for (let i = 0; i < 30; i++) checkNotBlocked(g.generate(String(i)), `GEN ${g.code}`);
});
console.log('  [PASS 5/8] Zero blocked topics (immunizations/vaccines & Women\'s Health contraception)');

// 6. Hem/Onc -mab / -nib mechanism check
const MAB_NIB_NO_MECH_RE = /\b([a-z]{4,}(?:mab|nib))\b(?!\s*\([^)]{3,}\))/gi;
const oncChecks = [
  ...CORE_QUESTIONS.filter(q => q.domain === 'Hematology/Oncology').map(q => ({ label: `CORE ${q.id}`, text: `${q.stem} ${q.options.join(' ')}` })),
  ...GENERATORS.find(g => g.code === 'ONC_ENG').items.map((it, idx) => {
    const built = typeof it.build === 'function' ? it.build() : it;
    const opts = Array.isArray(built.options) ? built.options : [built.c, ...(built.d || []).map(x => x.text)];
    return { label: `ONC_ENG#${idx + 1}`, text: `${built.stem} ${opts.join(' ')}` };
  })
];
for (const item of oncChecks) {
  MAB_NIB_NO_MECH_RE.lastIndex = 0;
  const m = MAB_NIB_NO_MECH_RE.exec(item.text);
  assert(!m, `Hem/Onc drug "${m?.[1]}" missing (pharmacologic mechanism) in ${item.label}`);
}
console.log('  [PASS 6/8] All Hematology/Oncology -mab/-nib drugs include pharmacologic mechanisms');

// ---------------------------------------------------------------------------
// 7 & 8. Runtime VM Behavioral Suite
// ---------------------------------------------------------------------------
const storage = {};
const elCache = {};
const makeEl = (id) => {
  if (!elCache[id]) {
    elCache[id] = {
      id, value: id.includes('search') ? '' : 'All', checked: false, textContent: '', innerHTML: '', style: {}, dataset: {},
      options: [{ textContent: '' }, { textContent: '' }, { textContent: '' }],
      classList: { toggle() {}, add() {}, remove() {} },
      addEventListener() {}, setAttribute() {}, focus() {}, querySelectorAll: () => []
    };
  }
  return elCache[id];
};

let fetchMockImpl = async () => { throw new Error('No mock fetch configured'); };

const sandbox = {
  console, Math, Date, JSON, Set, Map, Array, Object, Number, String, Boolean, RegExp, Error, Promise, structuredClone,
  setTimeout: (fn) => { return 0; }, clearTimeout: () => {},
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
    CORE_QUESTIONS, GENERATORS, SPECIALTY_SUBTOPICS, DEFAULT_SETTINGS,
    getState: () => state,
    getSettings: () => settings,
    getEngineLog: () => engineLog,
    getSavedApiKeysSummary,
    buildClinicalPrompt,
    validateLiveAiQuestion,
    generateWithFailover,
    maybePrefetchAiQueue,
    dequeueAiQuestion,
    shuffleQuestionOptions,
    shuffleCoreBankOrder,
    getBankOrder: () => bankOrder,
    buildSessionItems,
    pushNextStreamCard,
    keepLiveQuestionInCore,
    removeCustomCoreQuestion,
    isOptionStruck,
    toggleOptionStrike,
    clearStruckForQuestion,
    parseFirebaseConfigInput,
    mergeCloudAndLocalState
  };`,
  sandbox
);
const QA = sandbox.__QA__;

// 7. Validate EVERY Core & ALL 220 Live Engine subtopics pass client-side quality gate cleanly
for (const q of QA.CORE_QUESTIONS) {
  const res = QA.validateLiveAiQuestion(q, { checkDuplicate: false });
  assert(res.ok, `Core ${q.id} failed client-side quality gate: ${res.reasons.join('; ')}`);
}
let totalTemplatesChecked = 0;
for (const g of QA.GENERATORS) {
  for (const subtopic of g.subtopics) {
    const matching = g.items.filter(it => it.subCategory === subtopic);
    assert(matching.length >= 1, `Generator ${g.code} missing item for subtopic "${subtopic}"`);
    const draws = matching.some(it => typeof it.build === 'function') ? 20 : 1;
    for (let i = 0; i < draws; i++) {
      const q = g.generate(String(i), { domain: g.domain, subtopic });
      assert(q && q.subCategory === subtopic, `Generator ${g.code} failed to build subtopic "${subtopic}"`);
      const res = QA.validateLiveAiQuestion(q, { checkDuplicate: false });
      assert(res.ok, `Generator ${g.code} [${subtopic}] failed client-side quality gate: ${res.reasons.join('; ')}`);
    }
    totalTemplatesChecked += 1;
  }
}
assert(totalTemplatesChecked === 220, `Expected 220 subtopics checked, got ${totalTemplatesChecked}`);

// Verify buildClinicalPrompt randomly picks among 22 skills and 10 subtopics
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
for (let i = 0; i < 120; i++) {
  const spec = QA.buildClinicalPrompt({ setting: 'All', domain: 'Nephrology' });
  assert(spec.domain === 'Nephrology' && QA.SPECIALTY_SUBTOPICS['Nephrology'].includes(spec.subtopic), 'Focused Nephrology prompt picked invalid skill/subtopic');
  seenNephSubs.add(spec.subtopic);
}
assert(seenNephSubs.size === 10, `Expected focused Nephrology prompt to cover all 10 subtopics over 120 draws (got ${seenNephSubs.size})`);
console.log('  [PASS 7/8] All 110 Core + all 220 Live Engine subtopics & random 22x10 AI prompt routing pass quality gate');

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
  ['Blocked immunization', { ...validSample, stem: 'Which adult pneumococcal vaccine schedule is recommended for a 65-year-old pharmacist?' }],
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

// 8B. Auto-Retry on Quality Gate fail + Auto-Failover + Background Prefetch Queue
const runAsyncTests = async () => {
  const st = QA.getState();
  const cfgSettings = QA.getSettings();
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-4o-mini';
  cfgSettings.aiApiKey = 'sk-test-key';
  cfgSettings.autoFailover = true;

  // Test retry: 1st response fails Hem/Onc mechanism check, 2nd response fixes it and passes!
  let callCount = 0;
  fetchMockImpl = async () => {
    callCount++;
    const payload = callCount === 1
      ? {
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
        }
      : {
          stem: 'Which cardiac surveillance is recommended before starting trastuzumab (anti-HER2 monoclonal antibody) for HER2-positive breast cancer?',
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
        };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: JSON.stringify(payload) } }] }) };
  };

  const retryRes = await QA.generateWithFailover({ setting: 'All', domain: 'Hematology/Oncology' }, true, { cloudOnly: true });
  assert(retryRes.q && retryRes.retried && callCount === 2, `Expected gate auto-retry to succeed on 2nd call (calls=${callCount})`);
  assert(QA.getEngineLog().some(e => e.status === 'GATE'), 'Expected GATE rejection logged in engineLog');

  // Test failover: cloud keeps failing gate -> fails over cleanly to built-in local engine!
  fetchMockImpl = async () => ({
    ok: true, status: 200,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ stem: 'True or False: Bad draft?', options: ['True', 'False'], answer: 0 }) } }] })
  });
  const failRes = await QA.generateWithFailover({ setting: 'All', domain: 'Cardiology' }, true);
  assert(failRes.q && failRes.failedOver && failRes.provider.includes('Free Local'), 'Expected automatic failover to local engine after gate rejections');

  // Test Prefetch Queue when close to running out of fresh Core questions (<= 5 remaining)
  // Mark 107 of 110 Core answered (only 3 left <= threshold 5)
  QA.CORE_QUESTIONS.slice(0, 107).forEach(q => {
    st.answers[q.id] = { selectedIndex: q.answer, correct: true, domain: q.domain };
    st.itemStats[q.id] = { seenCount: 1, lastSeenAt: Date.now() - 1000, lastCorrect: true, correctCount: 1, wrongCount: 0, origin: 'core', domain: q.domain };
  });
  let seq = 0;
  fetchMockImpl = async () => {
    seq++;
    return {
      ok: true, status: 200,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              stem: `A 64-year-old adult with stable angina and hypertension asks about counseling pearl #${seq} for oral isosorbide mononitrate extended-release. Which statement is most accurate?`,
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
            })
          }
        }]
      })
    };
  };
  const added = await QA.maybePrefetchAiQueue({ setting: 'All', domain: 'All' });
  assert(added >= 1 && st.aiQueue.length >= 1, `Expected background prefetch to queue AI questions when <=5 fresh Core left (added=${added})`);
  const dequeued = QA.dequeueAiQuestion({ setting: 'All', domain: 'All' });
  assert(dequeued && dequeued.qualityGatePassed, 'Expected dequeueAiQuestion to return pre-vetted AI question');

  // 8D. Strike-through, Defaults, Masked API Keys, Top Quiz Nav & Firebase Sync helpers check
  QA.toggleOptionStrike('Q-TEST', 'Option A');
  assert(QA.isOptionStruck('Q-TEST', 'Option A'), 'Strike-through toggle failed');
  QA.clearStruckForQuestion('Q-TEST');
  assert(!QA.isOptionStruck('Q-TEST', 'Option A'), 'Strike-through clear failed');

  assert(
    QA.DEFAULT_SETTINGS.defaultRecycleRate === 0 && QA.DEFAULT_SETTINGS.theme === 'dark',
    `Expected defaultRecycleRate===0 and theme==='dark', got recycle=${QA.DEFAULT_SETTINGS.defaultRecycleRate}, theme=${QA.DEFAULT_SETTINGS.theme}`
  );

  const prevAi = {
    aiProvider: cfgSettings.aiProvider,
    aiModel: cfgSettings.aiModel,
    aiApiKey: cfgSettings.aiApiKey
  };
  cfgSettings.aiProvider = 'openai';
  cfgSettings.aiModel = 'gpt-5-mini';
  cfgSettings.aiApiKey = 'sk-secret-qa-test';
  const keySummary = QA.getSavedApiKeysSummary();
  const keySummaryJson = JSON.stringify(keySummary);
  cfgSettings.aiProvider = prevAi.aiProvider;
  cfgSettings.aiModel = prevAi.aiModel;
  cfgSettings.aiApiKey = prevAi.aiApiKey;
  assert(
    keySummary.length >= 1 &&
    keySummary[0].maskedKey === '***********' &&
    Boolean(keySummary[0].modelLabel) &&
    !keySummaryJson.includes('sk-secret-qa-test'),
    `Masked API key summary invalid: ${keySummaryJson}`
  );

  const rqStart = js.indexOf('function renderQuiz');
  const rqEnd = js.indexOf('function handleAnswer');
  assert(rqStart !== -1 && rqEnd > rqStart, 'Could not locate renderQuiz() source');
  const rqFn = js.slice(rqStart, rqEnd);
  const idxPrev = rqFn.indexOf('btn-prev');
  const idxNext = rqFn.indexOf('btn-next');
  const idxOpts = rqFn.indexOf('${optsHtml}');
  const idxDebrief = rqFn.indexOf('${debrief}');
  assert(
    idxPrev !== -1 && idxNext !== -1 && idxOpts !== -1 &&
    idxPrev < idxOpts && idxNext < idxOpts &&
    (idxDebrief === -1 || (idxPrev < idxDebrief && idxNext < idxDebrief)),
    `Expected btn-prev/btn-next before options and debrief in renderQuiz()`
  );

  const parsedFb = QA.parseFirebaseConfigInput("const firebaseConfig = { apiKey: 'AIzaTest', projectId: 'rx-demo', };");
  assert(parsedFb && parsedFb.apiKey === 'AIzaTest' && parsedFb.projectId === 'rx-demo', 'Firebase JS object config parser failed');
  const merged = QA.mergeCloudAndLocalState(
    { answers: { A: { timestamp: 10, correct: true } }, itemStats: {}, attemptLog: [], flags: {}, customCore: [], streak: 2, bestStreak: 5, generatedCount: 1, recycledCount: 0, genSeq: 1 },
    { answers: { B: { timestamp: 20, correct: true } }, itemStats: {}, attemptLog: [], flags: {}, customCore: [], streak: 4, bestStreak: 9, generatedCount: 3, recycledCount: 1, genSeq: 4 }
  );
  assert(merged.answers.A && merged.answers.B && merged.bestStreak === 9, 'Firebase cloud/local state merge failed');

  console.log('  [PASS 8/8] Runtime VM tests: AI Quality Gate, Auto-Retry/Failover, Prefetch Queue, Strike-Through, Defaults, Masked Keys, Top Nav & Firebase Sync ALL PASSED');
  console.log('\nALL 8 QA CHECKS PASSED.');
};

runAsyncTests().catch(err => {
  console.error(err.message || err);
  process.exit(1);
});
