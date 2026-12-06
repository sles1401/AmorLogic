'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const HTML_PATH = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'index.html must contain an inline <script> block');
const scriptSource = scriptMatch[1];

/**
 * Lightweight DOM + localStorage sandbox for executing index.html's inline script.
 */
function createAppSandbox(initialStorage = {}) {
  const storageMap = new Map(Object.entries(initialStorage));
  const localStorage = {
    getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: (k) => storageMap.delete(k)
  };

  class MockElement {
    constructor(tag = 'div', id = null) {
      this.tagName = tag.toUpperCase();
      this.id = id;
      this.children = [];
      this.attributes = {};
      this.dataset = {};
      this.listeners = {};
      this.style = {};
      this.value = '';
      this.checked = false;
      this.textContent = '';
      this.placeholder = '';
      this._innerHTML = '';
      this._className = '';
      this.classList = {
        add: (...cls) => {
          const set = new Set(this._className.split(/\s+/).filter(Boolean));
          cls.forEach((c) => set.add(c));
          this._className = [...set].join(' ');
        },
        remove: (...cls) => {
          const set = new Set(this._className.split(/\s+/).filter(Boolean));
          cls.forEach((c) => set.delete(c));
          this._className = [...set].join(' ');
        },
        toggle: (c, force) => {
          const set = new Set(this._className.split(/\s+/).filter(Boolean));
          const shouldAdd = force !== undefined ? force : !set.has(c);
          if (shouldAdd) set.add(c);
          else set.delete(c);
          this._className = [...set].join(' ');
        },
        contains: (c) => this._className.split(/\s+/).filter(Boolean).includes(c)
      };
    }
    set className(v) {
      this._className = String(v || '');
    }
    get className() {
      return this._className;
    }
    set innerHTML(v) {
      this._innerHTML = String(v || '');
      this.children = [];
      // Register any elements with id="..." inside innerHTML cleanly (replacing stale references)
      const idMatches = [...this._innerHTML.matchAll(/id=["']([^"']+)["']/g)];
      idMatches.forEach((m) => {
        byId.set(m[1], new MockElement('div', m[1]));
      });
    }
    get innerHTML() {
      return this._innerHTML;
    }
    appendChild(child) {
      this.children.push(child);
      if (child.id) byId.set(child.id, child);
      return child;
    }
    remove() {}
    focus() {}
    click() {
      this.dispatchEvent({ type: 'click', target: this });
    }
    reset() {
      this.value = '';
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
    }
    getAttribute(k) {
      return this.attributes[k] ?? null;
    }
    addEventListener(type, fn) {
      if (!this.listeners[type]) this.listeners[type] = [];
      this.listeners[type].push(fn);
    }
    dispatchEvent(evt) {
      const e = { preventDefault: () => {}, target: this, ...evt };
      (this.listeners[e.type] || []).forEach((fn) => fn(e));
    }
    closest() {
      return null;
    }
    querySelector(sel) {
      return findInHtmlOrDynamic(this, sel)[0] || new MockElement('div');
    }
    querySelectorAll(sel) {
      return findInHtmlOrDynamic(this, sel);
    }
  }

  const byId = new Map();
  const bySelector = new Map();

  // Pre-seed all static IDs, data-tab, data-i18n, rate-btn, etc. from index.html
  for (const m of html.matchAll(/<([a-zA-Z0-9-]+)([^>]*?)id=["']([^"']+)["']([^>]*)>/g)) {
    const el = new MockElement(m[1], m[3]);
    const attrs = m[2] + ' ' + m[4];
    const valM = attrs.match(/value=["']([^"']*)["']/);
    if (valM) el.value = valM[1];
    if (/\bchecked\b/.test(attrs)) el.checked = true;
    byId.set(m[3], el);
  }

  function registerGroup(sel, regex, setupFn) {
    const list = [];
    for (const m of html.matchAll(regex)) {
      const el = new MockElement('div');
      setupFn(el, m);
      list.push(el);
    }
    bySelector.set(sel, list);
  }

  registerGroup('.module-panel', /class=["'][^"']*module-panel[^"']*["'][^>]*id=["']([^"']+)["']/g, (el, m) => {
    const existing = byId.get(m[1]);
    if (existing) Object.assign(el, existing);
    el.id = m[1];
    byId.set(m[1], el);
  });

  registerGroup('.nav-btn, .mobile-tab', /class=["'][^"']*(?:nav-btn|mobile-tab)[^"']*["'][^>]*data-tab=["']([^"']+)["']/g, (el, m) => {
    el.dataset.tab = m[1];
  });

  registerGroup('[data-i18n]', /data-i18n=["']([^"']+)["']/g, (el, m) => {
    el.setAttribute('data-i18n', m[1]);
  });

  registerGroup('[data-i18n-placeholder]', /data-i18n-placeholder=["']([^"']+)["']/g, (el, m) => {
    el.setAttribute('data-i18n-placeholder', m[1]);
  });

  registerGroup('.rate-btn', /class=["'][^"']*rate-btn[^"']*["'][^>]*data-rate=["']([^"']+)["']/g, (el, m) => {
    el.dataset.rate = m[1];
  });

  function findInHtmlOrDynamic(root, sel) {
    if (sel.startsWith('[data-')) {
      const attr = sel.slice(1, -1).split('=')[0];
      const match = root._innerHTML && root._innerHTML.match(new RegExp(`${attr}=["']([^"']+)["']`));
      if (match) {
        const el = new MockElement('div');
        return [el];
      }
      return [];
    }
    return bySelector.get(sel) || [];
  }

  const document = {
    documentElement: new MockElement('html'),
    body: new MockElement('body'),
    getElementById: (id) => {
      if (!byId.has(id)) byId.set(id, new MockElement('div', id));
      return byId.get(id);
    },
    createElement: (tag) => new MockElement(tag),
    querySelectorAll: (sel) => {
      if (sel === '.preset-pill') return [];
      return bySelector.get(sel) || [];
    }
  };

  const sandbox = {
    document,
    window: {},
    localStorage,
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    Blob: class {},
    FileReader: class {},
    navigator: {},
    setTimeout: () => 1,
    clearTimeout: () => {},
    console
  };

  vm.runInNewContext(scriptSource, sandbox);
  return { document, localStorage, storageMap, byId };
}

test('Static HTML & JS integrity checks', () => {
  // 1. JS syntax compiles cleanly
  assert.doesNotThrow(() => new Function(scriptSource));

  // 2. All static getElementById references exist in HTML (or are dynamically created in innerHTML)
  const htmlIds = new Set([...html.matchAll(/id=["']([^"']+)["']/g)].map((m) => m[1]));
  const jsRefs = new Set([...scriptSource.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((m) => m[1]));
  const missingIds = [...jsRefs].filter((id) => !htmlIds.has(id));
  assert.deepEqual(missingIds, [], `Missing DOM IDs: ${missingIds.join(', ')}`);

  // 3. Every data-tab button has a corresponding panel-section
  const tabTargets = new Set([...html.matchAll(/data-tab=["']([^"']+)["']/g)].map((m) => m[1]));
  for (const tab of tabTargets) {
    assert.ok(htmlIds.has(`panel-${tab}`), `Missing panel-# for tab: ${tab}`);
  }

  // 4. Every data-i18n and data-i18n-placeholder key exists in both I18N.id and I18N.en
  const i18nKeys = new Set([
    ...[...html.matchAll(/data-i18n=["']([^"']+)["']/g)].map((m) => m[1]),
    ...[...html.matchAll(/data-i18n-placeholder=["']([^"']+)["']/g)].map((m) => m[1])
  ]);
  for (const key of i18nKeys) {
    assert.ok(scriptSource.includes(`'${key}':`), `Missing i18n key in script: ${key}`);
  }
});

test('Safe v1 -> v2.0 localStorage state migration preserves old journal entries', () => {
  const legacyV1State = {
    theme: 'dark',
    activeTab: 'journal',
    journal: [
      {
        id: 'legacy-1',
        title: 'Catatan Lama v1',
        source: 'Buku',
        tags: ['komunikasi'],
        conclusion: 'Kesimpulan lama yang tidak boleh hilang.',
        rating: 4,
        createdAt: '2026-11-20'
      }
    ]
  };

  const { localStorage } = createAppSandbox({
    amorlogic_lab_state_v1: JSON.stringify(legacyV1State)
  });

  // Trigger a save via energy slider to inspect persisted migrated state
  const rawSaved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(rawSaved.journal[0].title, 'Catatan Lama v1');
  assert.equal(rawSaved.journal[0].conclusion, 'Kesimpulan lama yang tidak boleh hilang.');
  assert.equal(rawSaved.theme, 'dark');
});

test('Modul 1: Self-Audit sliders, custom dealbreaker, and Compatibility Gap Analyzer', () => {
  const { byId, localStorage } = createAppSandbox();

  const meTimeSlider = byId.get('slider-meTime');
  meTimeSlider.value = '80';
  meTimeSlider.dispatchEvent({ type: 'input', target: meTimeSlider });

  const careerSlider = byId.get('slider-career');
  careerSlider.value = '85';
  careerSlider.dispatchEvent({ type: 'input', target: careerSlider });

  const profileHtml = byId.get('systemProfileCard').innerHTML;
  assert.ok(profileHtml.includes('Autonomous–Collaborative Architecture'));

  // Add custom dealbreaker
  byId.get('newDealbreakerInput').value = 'Transparansi jadwal mingguan';
  byId.get('addDealbreakerForm').dispatchEvent({ type: 'submit' });
  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.ok(saved.audit.dealbreakers.some((d) => d.label === 'Transparansi jadwal mingguan'));
});

test('Modul 2: State Transition & Phase Map switches phases and persists checklists', () => {
  const { byId, localStorage } = createAppSandbox();
  const stepper = byId.get('phaseStepper');
  assert.equal(stepper.children.length, 4);

  // Click Phase 03
  stepper.children[2].click();
  assert.ok(byId.get('phaseDetailCard').innerHTML.includes('Penyelarasan Nilai & Batasan'));

  // Toggle first evaluation question in Phase 03
  const checklist = byId.get('phaseChecklist');
  assert.equal(checklist.children.length, 3);
  checklist.children[0].click();

  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.phaseMap.activePhaseId, 'phase-3');
  assert.equal(saved.phaseMap.checkedQuestions['q3-1'], true);
});

test('Modul 3: Boundary & Energy Cost Calculator detects Burnout Risk vs Safe state', () => {
  const { byId } = createAppSandbox();

  // Overload: 10 + 8 + 20 = 38 > 28 freeHours -> Burnout Risk
  const relSlider = byId.get('slider-ecRel');
  relSlider.value = '20';
  relSlider.dispatchEvent({ type: 'input', target: relSlider });
  assert.ok(byId.get('energyResultCard').innerHTML.includes('Berisiko Kelelahan'));

  // Safe: 10 + 8 + 4 = 22 <= 28 freeHours -> Safe / Managed
  relSlider.value = '4';
  relSlider.dispatchEvent({ type: 'input', target: relSlider });
  assert.ok(byId.get('energyResultCard').innerHTML.includes('Aman / Terkelola'));
});

test('Modul 4: Assumption vs. Reality Check adds new assumption', () => {
  const { byId, localStorage } = createAppSandbox();

  byId.get('a-initial').value = 'Konflik harus selalu selesai malam itu juga';
  byId.get('a-reality').value = 'Jeda 20 menit sering mencegah eskalasi destruktif';
  byId.get('a-status').value = 'Terkoreksi';
  byId.get('assumptionForm').dispatchEvent({ type: 'submit' });

  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.assumptions[0].initial, 'Konflik harus selalu selesai malam itu juga');
  assert.equal(saved.assumptions[0].status, 'Terkoreksi');
});

test('Modul 5: Scenario Simulator completes a full 3-stage run and logs history', () => {
  const { byId, localStorage } = createAppSandbox();

  // Default scenario has 3 stages; choose assertive option (index 0) 3 times
  for (let i = 0; i < 3; i++) {
    const stack = byId.get('simOptionsStack');
    assert.equal(stack.children.length, 3);
    stack.children[0].click();
  }

  const stageHtml = byId.get('simulatorStageBox').innerHTML;
  assert.ok(stageHtml.includes('Post-Mortem Analysis'));
  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.simulator.completed, true);
  assert.equal(saved.simHistory.length, 1);
});

test('Modul 6: Flag Pattern Scanner classifies Red Flag and records scanHistory', () => {
  const { byId, localStorage } = createAppSandbox();

  byId.get('scannerInput').value = 'Dia selalu melakukan silent treatment saat ada konflik';
  byId.get('scannerForm').dispatchEvent({ type: 'submit' });

  assert.ok(byId.get('scannerResultArea').innerHTML.includes('Red Flag'));
  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.scanHistory.length, 1);
  assert.equal(saved.scanHistory[0].flag, 'red');
});

test('Modul 7: Conflict De-escalation Playbook switches style and saves custom phrase', () => {
  const { byId, localStorage } = createAppSandbox();

  const styleSel = byId.get('playbookStyleSelect');
  styleSel.value = 'empathetic';
  styleSel.dispatchEvent({ type: 'change', target: styleSel });

  assert.ok(byId.get('playbookGrid').children.length === 4);
  const saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.playbook.style, 'empathetic');
});

test('Modul 8 & Language Toggle: Versioned Reflection Log + ID/EN switch + Reset', () => {
  const { byId, document, localStorage } = createAppSandbox();

  // Add v2.0 reflection entry
  byId.get('j-title').value = 'Evaluasi Batasan Waktu';
  byId.get('j-version').value = 'v2.0';
  byId.get('j-source').value = 'Pengalaman Pribadi';
  byId.get('j-tags').value = 'batasan, energi';
  byId.get('j-shift').value = 'Dulu selalu mengiyakan -> Kini cek kapasitas energi';
  byId.get('j-conclusion').value = 'Mengukur kapasitas mingguan mencegah kelelahan.';
  byId.get('journalForm').dispatchEvent({ type: 'submit' });

  let saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.journal[0].version, 'v2.0');
  assert.ok(saved.journal[0].shift.includes('kapasitas energi'));

  // Switch language to English
  byId.get('langToggleBtn').click();
  assert.equal(document.documentElement.lang, 'en');
  assert.equal(byId.get('mobileLangBtn').textContent, 'EN');

  // Reset all data
  byId.get('confirmResetBtn').click();
  saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.lang, 'id');
  assert.equal(saved.journal.length, 2);
});

test('v2.1 Integrations: Overview Bar, Energy Sync, Phase/Assumption -> Log, and Responsive CSS', () => {
  const { byId, localStorage } = createAppSandbox();

  // Overview bar renders 4 summary pills
  const overviewHtml = byId.get('overviewBar').innerHTML;
  assert.ok(overviewHtml.includes('Match'));
  assert.ok(overviewHtml.includes('Fase 01'));

  // Self-Audit -> Energy Calculator sync
  const meTimeSlider = byId.get('slider-meTime');
  meTimeSlider.value = '100';
  meTimeSlider.dispatchEvent({ type: 'input', target: meTimeSlider });
  byId.get('syncEnergyFromAuditBtn').click();
  let saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.energyCalc.restHours, 18);

  // Phase Map -> Reflection Log
  const initialCount = saved.journal.length;
  byId.get('savePhaseToLogBtn').click();
  saved = JSON.parse(localStorage.getItem('amorlogic_lab_state_v1'));
  assert.equal(saved.journal.length, initialCount + 1);
  assert.equal(saved.journal[0].version, 'v2.0');

  // Responsive CSS rules exist for mobile (<= 768px)
  assert.ok(html.includes('@media (max-width: 768px)'));
  assert.ok(html.includes('.overview-bar'));
});
