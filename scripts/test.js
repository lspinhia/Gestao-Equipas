'use strict';

const fs = require('fs');
const os = require('os');
const vm = require('vm');
const path = require('path');
const assert = require('assert');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const rootDir = path.resolve(__dirname, '..');

function createAppSandbox(initialStorage) {
  const storage = Object.assign({}, initialStorage || {});
  const sandbox = {
    window: null,
    self: null,
    globalThis: null,
    document: {
      addEventListener: function () {},
      removeEventListener: function () {},
      createElement: function () { return { style: {}, setAttribute: function () {}, getContext: function () { return null; } }; },
      createElementNS: function () { return { style: {}, setAttribute: function () {} }; }
    },
    localStorage: {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
      setItem: function (k, v) { storage[k] = String(v); },
      removeItem: function (k) { delete storage[k]; }
    },
    navigator: { userAgent: 'node-test' },
    location: { href: 'http://localhost/' },
    atob: function (s) { return Buffer.from(s, 'base64').toString('binary'); },
    btoa: function (s) { return Buffer.from(s, 'binary').toString('base64'); },
    crypto: crypto.webcrypto,
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Date: Date,
    Math: Math,
    JSON: JSON,
    Array: Array,
    Object: Object,
    String: String,
    Number: Number,
    Boolean: Boolean,
    RegExp: RegExp,
    Error: Error,
    Uint8Array: Uint8Array,
    ArrayBuffer: ArrayBuffer,
    DataView: DataView
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);

  function load(rel) {
    const code = fs.readFileSync(path.join(rootDir, rel), 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
  }

  load('vendor/jspdf.umd.min.js');
  load('vendor/jspdf.plugin.autotable.min.js');
  load('js/config.js');
  load('js/holidays.js');
  load('js/seed.js');
  load('js/store.js');
  load('js/pdf-export.js');
  load('js/xlsx-export.js');
  load('js/ics-export.js');
  load('js/views/calendars.js');
  load('js/views/management.js');

  sandbox.App.Cloud = {
    isConfigured: function () { return false; },
    isSdkAvailable: function () { return false; }
  };

  return { sandbox, storage, load };
}

function makeMockContainer(html) {
  const mockElements = [];
  const regex = /<(button|tr|input|select|option|th|div|span)([^>]*)>/g;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const tag = m[1];
    const attrStr = m[2];
    const attrs = { _tag: tag };
    const aRe = /([a-zA-Z0-9_-]+)(?:="([^"]*)")?/g;
    let am;
    while ((am = aRe.exec(attrStr)) !== null) {
      if (am[1] === 'checked') attrs.checked = true;
      else if (am[1] === 'selected') attrs.selected = true;
      else attrs[am[1]] = am[2] !== undefined ? am[2].replace(/&quot;/g, '"').replace(/&amp;/g, '&') : '';
    }
    mockElements.push({
      _attrs: attrs,
      _listeners: {},
      value: attrs.value || '',
      checked: !!attrs.checked,
      getAttribute: function (k) { return this._attrs[k] !== undefined ? this._attrs[k] : null; },
      addEventListener: function (ev, fn) {
        this._listeners[ev] = this._listeners[ev] || [];
        this._listeners[ev].push(fn);
      },
      trigger: function (ev, eObj) {
        const selfEl = this;
        (this._listeners[ev] || []).forEach(function (fn) {
          fn(eObj || { stopPropagation: function () {}, preventDefault: function () {}, target: selfEl });
        });
      }
    });
  }

  function matchesSelector(el, sel) {
    if (sel.startsWith('#')) return el._attrs.id === sel.slice(1);
    if (sel.startsWith('.')) return (el._attrs.class || '').split(/\s+/).indexOf(sel.slice(1)) >= 0;
    const mAttr = sel.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
    if (mAttr) {
      const val = el._attrs[mAttr[1]];
      if (mAttr[2] !== undefined) return val === mAttr[2];
      return val !== undefined;
    }
    return false;
  }

  return {
    querySelectorAll: function (sel) { return mockElements.filter(function (el) { return matchesSelector(el, sel); }); },
    querySelector: function (sel) { return mockElements.find(function (el) { return matchesSelector(el, sel); }) || null; }
  };
}

function testVersionSync() {
  const cfgCode = fs.readFileSync(path.join(rootDir, 'js/config.js'), 'utf8');
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'desktop/package.json'), 'utf8'));
  const swCode = fs.readFileSync(path.join(rootDir, 'sw.js'), 'utf8');
  const cfgMatch = cfgCode.match(/APP_VERSION:\s*'([^']+)'/);
  const swMatch = swCode.match(/CACHE_NAME\s*=\s*'gestao-pessoas-v(\d+)'/);
  assert(cfgMatch && cfgMatch[1], 'APP_VERSION must exist in js/config.js');
  assert(swMatch && Number(swMatch[1]) >= 18, 'CACHE_NAME in sw.js must be bumped');
  assert.strictEqual(cfgMatch[1], pkg.version, 'js/config.js APP_VERSION must match desktop/package.json version');
}

function testHolidaysAndWorkingDays() {
  const { sandbox } = createAppSandbox();
  const D = sandbox.App.Dates;

  const holidays2026 = D.getPortugueseNationalHolidays(2026);
  const dates2026 = holidays2026.map(function (h) { return h.date; });
  assert(dates2026.indexOf('2026-04-03') >= 0, '2026 Good Friday should be 2026-04-03');
  assert(dates2026.indexOf('2026-04-05') >= 0, '2026 Easter should be 2026-04-05');
  assert(dates2026.indexOf('2026-06-04') >= 0, '2026 Corpus Christi should be 2026-06-04');

  const mun2026 = D.getDefaultMunicipalHolidays(2026);
  assert(mun2026.some(function (h) { return h.date === '2026-06-13'; }), 'Santo António should be 2026-06-13');

  // Week with 2026-06-10 (Portugal Day, Wednesday): Mon-Fri = 4 working days
  const fullCalc = D.calculateAbsenceDays({
    startDate: '2026-06-08',
    endDate: '2026-06-12',
    period: 'full'
  }, []);
  assert.strictEqual(fullCalc.workingDays, 4, 'Week of 2026-06-08..12 should have 4 working days (10 Jun holiday)');

  // Half day on working day = 0.5
  const halfCalc = D.calculateAbsenceDays({
    startDate: '2026-06-08',
    endDate: '2026-06-08',
    period: 'morning'
  }, []);
  assert.strictEqual(halfCalc.workingDays, 0.5, 'Morning period on 1 working day should be 0.5');

  // Custom recurring holiday removes 1 working day
  const customCalc = D.calculateAbsenceDays({
    startDate: '2026-06-08',
    endDate: '2026-06-12',
    period: 'full'
  }, [{ monthDay: '06-09', name: 'Feriado Serviço' }]);
  assert.strictEqual(customCalc.workingDays, 3, 'Custom recurring holiday on 06-09 should reduce working days to 3');
}

function testPermissionsAndSectorIsolation() {
  const sampleData = {
    members: [
      { id: 'coord1', title: 'Dr.', name: 'Ana Coord', email: 'ana@x.pt', sector: 'Coordenação', category: 'Especialista', role: 'coordenador', vacationAllowance: 22, active: true },
      { id: 'gest1', title: 'Dr.', name: 'Bruno Gestor', email: 'bruno@x.pt', sector: '1-D', category: 'Especialista', role: 'gestor_sector', vacationAllowance: 22, active: true },
      { id: 'plus1', title: 'Dr.ª', name: 'Carla Plus', email: 'carla@x.pt', sector: '1-D', category: 'Especialista', role: 'membro_plus', vacationAllowance: 22, active: true },
      { id: 'mem1', title: 'Dr.', name: 'Diogo Interno', email: 'diogo@x.pt', sector: '1-D', category: 'Interno Formação Específica', role: 'membro', vacationAllowance: 22, active: true },
      { id: 'mem2', title: 'Dr.ª', name: 'Eva Outro', email: 'eva@x.pt', sector: '2-A', category: 'Especialista', role: 'membro_plus', vacationAllowance: 22, active: true }
    ],
    absences: [
      { id: 'ab_coord', memberId: 'coord1', startDate: '2026-05-04', endDate: '2026-05-04', reason: 'Férias', period: 'full', status: 'aprovada' },
      { id: 'ab_mem1', memberId: 'mem1', startDate: '2026-05-04', endDate: '2026-05-04', reason: 'Férias', period: 'full', status: 'pendente' },
      { id: 'ab_plus1', memberId: 'plus1', startDate: '2026-05-04', endDate: '2026-05-04', reason: 'Férias', period: 'full', status: 'aprovada' },
      { id: 'ab_mem2', memberId: 'mem2', startDate: '2026-05-04', endDate: '2026-05-04', reason: 'Férias', period: 'full', status: 'aprovada' }
    ],
    internRotations: [],
    internEvaluations: [],
    coverageRules: [],
    settings: { customHolidays: [], alertOnlyWorkingDays: true },
    demoUserId: 'coord1'
  };

  const { sandbox } = createAppSandbox({ gestao_pessoas_v2: JSON.stringify(sampleData) });
  const App = sandbox.App;
  App.Store.init();

  // Coordenador sees all 5 sectors and all 5 members
  assert.strictEqual(App.Store.Permissions.getVisibleSectors().length, App.CONFIG.SECTORS.length, 'Coordinator sees all sectors');
  assert.strictEqual(App.Store.getActiveMembers().length, 5, 'Coordinator sees all 5 members');

  // Gestor de Sector (1-D) sees only 1-D (excluding Coordenação and 2-A)
  App.Store.setDemoUser('gest1');
  assert.deepStrictEqual(Array.from(App.Store.Permissions.getVisibleSectors()).map(function (s) { return s.id; }), ['1-D'], 'Gestor sees only own sector');
  const gestorVisibleIds = Array.from(App.Store.getActiveMembers()).map(function (m) { return m.id; }).sort();
  assert.deepStrictEqual(gestorVisibleIds, ['gest1', 'mem1', 'plus1'], 'Gestor sees only 1-D non-coordinators');
  assert.strictEqual(App.Store.Permissions.canApproveAbsence(sampleData.absences[1]), true, 'Gestor can approve 1-D pending request');

  // Membro Plus (1-D) sees 1-D non-coordinators, cannot approve
  App.Store.setDemoUser('plus1');
  assert.deepStrictEqual(Array.from(App.Store.getActiveMembers()).map(function (m) { return m.id; }).sort(), ['gest1', 'mem1', 'plus1'], 'Membro Plus sees 1-D non-coordinators');
  assert.strictEqual(App.Store.Permissions.canApproveAbsence(sampleData.absences[1]), false, 'Membro Plus cannot approve');

  // Membro Clássico (mem1, 1-D) sees only self nominally, while aggregate includes 1-D
  App.Store.setDemoUser('mem1');
  assert.deepStrictEqual(Array.from(App.Store.getActiveMembers()).map(function (m) { return m.id; }), ['mem1'], 'Membro Clássico sees only own nominal record');
  assert.strictEqual(App.Store.getAggregateActiveMembers().length, 3, 'Membro Clássico aggregate sees all 3 non-coordinators in 1-D');
}

function testCalendarsAndPdfExports() {
  const sampleData = {
    members: [
      { id: 'm1', title: 'Dr.', name: 'Ana Silva', email: 'ana@x.pt', sector: '1-D', category: 'Especialista', role: 'coordenador', vacationAllowance: 22, active: true },
      { id: 'm2', title: 'Dr.', name: 'Bruno Costa', email: 'bruno@x.pt', sector: '1-D', category: 'Interno Formação Específica', role: 'membro', vacationAllowance: 22, active: true },
      { id: 'm3', title: 'Dr.ª', name: 'Carla Dias', email: 'carla@x.pt', sector: '2-A', category: 'Especialista', role: 'gestor_sector', vacationAllowance: 22, active: true },
      { id: 'm4', title: 'Dr.', name: 'Diogo Neves', email: 'diogo@x.pt', sector: '2-A', category: 'Interno Formação Geral', role: 'membro', vacationAllowance: 22, active: true }
    ],
    absences: [
      { id: 'a1', memberId: 'm1', startDate: '2026-07-10', endDate: '2026-07-10', reason: 'Férias', period: 'full', status: 'aprovada', notes: '' },
      { id: 'a2', memberId: 'm2', startDate: '2025-07-10', endDate: '2025-07-10', reason: 'Estágio', period: 'full', status: 'aprovada', notes: '' }
    ],
    internRotations: [],
    internEvaluations: [],
    coverageRules: [],
    settings: { customHolidays: [], alertOnlyWorkingDays: true },
    demoUserId: 'm1'
  };

  const { sandbox, storage, load } = createAppSandbox({ gestao_pessoas_v2: JSON.stringify(sampleData) });
  const App = sandbox.App;
  App.Store.init();
  const C = App.Views.Calendars;

  // Annual heatmap month click -> Mensal
  C.setSubView('anual');
  const cHeat = makeMockContainer(C.render());
  C.bind(cHeat, function () {});
  cHeat.querySelector('[data-open-month]').trigger('click');
  assert(C.render().indexOf('month-grid-wrap') >= 0, 'Clicking month in Annual heatmap opens Mensal');

  // Annual Gantt month click + person click
  C.setSubView('anual');
  const cAnnual = makeMockContainer(C.render());
  C.bind(cAnnual, function () {});
  cAnnual.querySelectorAll('[data-annual-mode]').find(function (b) { return b.getAttribute('data-annual-mode') === 'gantt'; }).trigger('click');
  const htmlGantt = C.render();
  assert(htmlGantt.indexOf('gantt-month-jump-btn') >= 0, 'Annual Gantt renders clickable month headers');
  const cGantt = makeMockContainer(htmlGantt);
  C.bind(cGantt, function () {});
  cGantt.querySelector('[data-open-member-list]').trigger('click');
  const htmlList = C.render();
  assert(htmlList.indexOf('id="list-search"') >= 0, 'Clicking person opens Lista');
  assert(htmlList.indexOf('data-clear-filter="member"') >= 0, 'Lista shows active member chip');

  // Clear filters and test Lista year scope (2026 vs all)
  const cList = makeMockContainer(htmlList);
  C.bind(cList, function () {});
  cList.querySelector('[data-clear-filters="all"]').trigger('click');
  const htmlListAllYears = C.render();
  assert(htmlListAllYears.indexOf('2 registo(s)') >= 0, 'Lista shows both 2025 and 2026 records in Todos os anos mode');
  const cListScope = makeMockContainer(htmlListAllYears);
  C.bind(cListScope, function () {});
  const yearSel = cListScope.querySelector('#list-year-scope');
  yearSel.value = 'year';
  yearSel.trigger('change');
  const htmlListOneYear = C.render();
  assert(htmlListOneYear.indexOf('1 registo(s)') >= 0, 'Lista year scope filters to anchor year only');
  assert(htmlListOneYear.indexOf('data-clear-filter="year"') >= 0, 'Lista year scope shows removable year chip');

  // Mensal (Resumo) & Semanal 2-level collapsible grouping
  C.setSubView('mensal_resumo');
  const htmlSum = C.render();
  assert(htmlSum.indexOf('mp-group-row') >= 0 && htmlSum.indexOf('mp-subgroup-row') >= 0, 'Mensal Resumo renders 2-level groups');
  const cSum = makeMockContainer(htmlSum);
  C.bind(cSum, function () {});
  cSum.querySelectorAll('[data-mp-toggle]').find(function (el) { return el.getAttribute('data-mp-toggle').indexOf(':sub:') >= 0; }).trigger('click');
  assert(C.render().indexOf('aria-expanded="false"') >= 0, 'Mensal Resumo subgroup collapses');

  C.setSubView('semanal');
  const htmlWk = C.render();
  assert(htmlWk.indexOf('mp-group-row') >= 0 && htmlWk.indexOf('mp-subgroup-row') >= 0, 'Semanal renders 2-level groups');
  assert(htmlWk.indexOf('id="wk-toggle-all"') >= 0, 'Semanal renders toggle-all button');
  const cWk = makeMockContainer(htmlWk);
  C.bind(cWk, function () {});
  cWk.querySelector('#wk-toggle-all').trigger('click');
  assert(C.render().indexOf('aria-expanded="false"') >= 0, 'Semanal #wk-toggle-all collapses all groups');

  // Verify calendar prefs persisted in localStorage and restored on reload
  const rawPrefs = storage[App.CONFIG.CALENDAR_PREFS_KEY];
  assert(rawPrefs, 'Calendar preferences should be saved to localStorage');
  const parsedPrefs = JSON.parse(rawPrefs);
  assert.strictEqual(parsedPrefs.subView, 'semanal', 'Saved subView should match');

  load('js/views/calendars.js'); // reload module cleanly against same localStorage
  assert(App.Views.Calendars.render().indexOf('id="wk-toggle-all"') >= 0, 'Reloaded Calendars restores persisted semanal view');

  // Test PDF generation (Weekly 2-level + Monthly Summary 2-page) with zero width overflow warnings
  const savedPdfs = [];
  const pdfWarnings = [];
  const origWarn = sandbox.console.warn;
  const origLog = sandbox.console.log;
  sandbox.console.warn = function () {
    const msg = Array.prototype.slice.call(arguments).join(' ');
    if (msg.indexOf('could not fit page') >= 0) pdfWarnings.push(msg);
  };
  sandbox.console.log = function () {
    const msg = Array.prototype.slice.call(arguments).join(' ');
    if (msg.indexOf('could not fit page') >= 0) pdfWarnings.push(msg);
  };
  try {
    const JsPdfCtor = (sandbox.jspdf && sandbox.jspdf.jsPDF) || sandbox.jsPDF;
    JsPdfCtor.API.save = function (filename) {
      savedPdfs.push({ filename: filename, pages: this.getNumberOfPages(), bytes: this.output('arraybuffer').byteLength });
    };
    App.PdfExport.exportWeeklyPDF('2026-07-06', 'sector', { filters: { sectors: ['1-D', '2-A'], category: 'ALL', memberId: 'ALL' }, reason: 'ALL', includePending: true });
    const days = Array.from({ length: 31 }, function (_, idx) {
      return '2026-07-' + String(idx + 1).padStart(2, '0');
    });
    const snapshots = days.map(function (iso) { return App.Store.getDaySnapshot(iso, { includePending: true, reason: 'ALL', filters: { sectors: ['1-D', '2-A'], category: 'ALL', memberId: 'ALL' } }); });
    App.PdfExport.exportMonthlySummaryPDF({ year: 2026, month: 6, days: days, snapshots: snapshots }, { filters: { sectors: ['1-D', '2-A'], category: 'ALL', memberId: 'ALL' }, reason: 'ALL', includePending: true, groupBy: 'sector' });
  } finally {
    sandbox.console.warn = origWarn;
    sandbox.console.log = origLog;
  }

  assert.strictEqual(pdfWarnings.length, 0, '31-day Monthly Summary PDF must have zero width overflow warnings: ' + pdfWarnings.join('; '));
  assert.strictEqual(savedPdfs.length, 2, 'Both Weekly and Monthly Summary PDFs should generate without errors');
  assert(savedPdfs[1].pages >= 2, 'Monthly Summary PDF should include at least 2 pages (FTE matrix + Person matrix)');
}

async function testMonthlySummaryXlsx() {
  const sampleData = {
    members: [
      { id: 'm1', title: 'Dr.', name: 'Ana Silva', email: 'ana@x.pt', sector: '1-D', category: 'Especialista', role: 'coordenador', vacationAllowance: 22, active: true },
      { id: 'm2', title: 'Dr.', name: 'Bruno Costa', email: 'bruno@x.pt', sector: '2-A', category: 'Interno Formação Específica', role: 'membro', vacationAllowance: 22, active: true }
    ],
    absences: [
      { id: 'a1', memberId: 'm1', startDate: '2026-07-10', endDate: '2026-07-10', reason: 'Férias', period: 'full', status: 'aprovada', notes: '' }
    ],
    internRotations: [],
    internEvaluations: [],
    coverageRules: [],
    settings: { customHolidays: [], alertOnlyWorkingDays: true },
    demoUserId: 'm1'
  };
  const { sandbox } = createAppSandbox({ gestao_pessoas_v2: JSON.stringify(sampleData) });
  const sheetsCreated = [];
  function FakeCell() { return { value: null, font: null, fill: null, border: null, alignment: null, numFmt: null }; }
  function FakeRow(num, vals) {
    const cells = [];
    const arr = Array.isArray(vals) ? vals : [];
    for (let i = 0; i < arr.length; i++) {
      const c = FakeCell();
      c.value = arr[i];
      cells.push(c);
    }
    return {
      number: num,
      height: 18,
      getCell: function (idx) { while (cells.length < idx) cells.push(FakeCell()); return cells[idx - 1]; },
      eachCell: function (_opts, fn) {
        const cb = typeof _opts === 'function' ? _opts : fn;
        for (let i = 0; i < cells.length; i++) cb(cells[i], i + 1);
      }
    };
  }
  sandbox.ExcelJS = {
    Workbook: function () {
      this.addWorksheet = function (name) {
        const rows = [];
        const cols = {};
        const sheet = {
          name: name,
          rows: rows,
          addRow: function (vals) { const r = FakeRow(rows.length + 1, vals); rows.push(r); return r; },
          getRow: function (n) { while (rows.length < n) rows.push(FakeRow(rows.length + 1, [])); return rows[n - 1]; },
          getColumn: function (n) { if (!cols[n]) cols[n] = { width: 10, eachCell: function () {} }; return cols[n]; },
          mergeCells: function () {},
          columns: []
        };
        sheetsCreated.push(sheet);
        return sheet;
      };
      this.xlsx = { writeBuffer: async function () { return new ArrayBuffer(16); } };
    }
  };
  sandbox.Blob = function (parts) { this.parts = parts; };
  sandbox.URL = { createObjectURL: function () { return 'blob:test'; }, revokeObjectURL: function () {} };
  sandbox.document.body = { appendChild: function () {}, removeChild: function () {} };
  sandbox.document.createElement = function () { return { href: '', download: '', click: function () {}, style: {}, setAttribute: function () {} }; };

  sandbox.App.Store.init();
  const days = Array.from({ length: 31 }, function (_, idx) { return '2026-07-' + String(idx + 1).padStart(2, '0'); });
  const snapshots = days.map(function (iso) { return sandbox.App.Store.getDaySnapshot(iso, { includePending: true, reason: 'ALL', filters: { sectors: ['1-D', '2-A'], category: 'ALL', memberId: 'ALL' } }); });
  await sandbox.App.XlsxExport.exportMonthlySummaryXLSX({ year: 2026, month: 6, days: days, snapshots: snapshots }, 'Sectores: Todos', {
    groupBy: 'sector',
    filters: { sectors: ['1-D', '2-A'], category: 'ALL', memberId: 'ALL' },
    reason: 'ALL',
    includePending: true
  });

  const names = sheetsCreated.map(function (s) { return s.name; });
  assert.deepStrictEqual(names, ['Resumo Mensal', 'Matriz por Pessoa', 'Alertas e Feriados'], 'XLSX should include Matriz por Pessoa 2nd sheet');
  const personSheet = sheetsCreated[1];
  const rowTexts = personSheet.rows.map(function (r) { return String(r.getCell(1).value || ''); });
  assert(rowTexts.some(function (t) { return t.indexOf('Sector 1-D') >= 0; }), 'Matriz por Pessoa sheet should include Sector 1-D banner');
  assert(rowTexts.some(function (t) { return t.indexOf('Ana Silva') >= 0; }), 'Matriz por Pessoa sheet should include member rows');
}

function testIcsExport() {
  const { sandbox } = createAppSandbox();
  const App = sandbox.App;
  const ics = App.IcsExport.buildAbsencesICS([{
    absence: { id: 'abs-1', memberId: 'm1', startDate: '2026-08-10', endDate: '2026-08-12', period: 'full', reason: 'Férias', status: 'aprovada', notes: 'Verão' },
    member: { id: 'm1', title: 'Dr.', name: 'Ana Silva', sector: '1-D', category: 'Especialista' }
  }]);
  assert(ics.indexOf('\r\n') >= 0, 'ICS must use CRLF line endings');
  assert(ics.indexOf('BEGIN:VCALENDAR') === 0 && ics.indexOf('END:VCALENDAR') >= 0, 'ICS must contain VCALENDAR');
  assert(ics.indexOf('DTSTART;VALUE=DATE:20260810') >= 0, 'ICS DTSTART must be 20260810');
  assert(ics.indexOf('DTEND;VALUE=DATE:20260813') >= 0, 'ICS DTEND must be exclusive (+1 day = 20260813)');

  const internIcs = App.IcsExport.buildInternEventsICS(
    [{ id: 'r1', memberId: 'm2', title: 'Cardiologia', location: 'Piso 4', rotationType: 'externo', startDate: '2026-09-01', endDate: '2026-09-30', notes: '' }],
    [{ id: 'e1', memberId: 'm2', evaluationType: 'anual', residencyYear: '2.º Ano', subject: 'Avaliação 2.º Ano', evaluationDate: '2026-10-15', juryMember1: 'Dr. A', notes: '' }]
  );
  assert(internIcs.indexOf('Estágio:') >= 0 && internIcs.indexOf('Avaliação:') >= 0, 'Intern ICS should contain rotation and evaluation events');
}

async function testAuditAndUpcomingAlerts() {
  const today = new Date();
  function addDays(n) {
    const d = new Date(today.getTime() + n * 86400000);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const evalIso = addDays(5);
  const absIso = addDays(1);

  const sampleData = {
    members: [
      { id: 'coord1', title: 'Dr.', name: 'Ana Coord', email: 'ana@x.pt', sector: 'Coordenação', category: 'Especialista', role: 'coordenador', vacationAllowance: 22, active: true },
      { id: 'gest1', title: 'Dr.', name: 'Bruno Gestor', email: 'bruno@x.pt', sector: '1-D', category: 'Especialista', role: 'gestor_sector', vacationAllowance: 22, active: true },
      { id: 'int1', title: 'Dr.', name: 'Diogo Interno', email: 'diogo@x.pt', sector: '1-D', category: 'Interno Formação Específica', role: 'membro', vacationAllowance: 22, active: true }
    ],
    absences: [
      { id: 'p1', memberId: 'int1', startDate: absIso, endDate: absIso, reason: 'Férias', period: 'full', status: 'pendente', notes: '' }
    ],
    internRotations: [],
    internEvaluations: [
      { id: 'ev1', memberId: 'int1', evaluationType: 'anual', residencyYear: '1.º Ano', evaluationDate: evalIso, juryMember1: 'Dr. X', notes: '' }
    ],
    coverageRules: [
      { id: 'r1', sector: '1-D', category: 'TOTAL', minPresent: 5 }
    ],
    settings: { customHolidays: [], alertOnlyWorkingDays: true },
    demoUserId: 'coord1'
  };

  const { sandbox } = createAppSandbox({ gestao_pessoas_v2: JSON.stringify(sampleData) });
  const App = sandbox.App;
  App.Store.init();

  const upcoming = App.Store.getUpcomingAlerts({ evalDaysAhead: 30, covDaysAhead: 14 });
  assert.strictEqual(upcoming.pendingApprovals.length, 1, 'Should detect 1 pending approval');
  assert.strictEqual(upcoming.upcomingEvaluations.length, 1, 'Should detect 1 upcoming evaluation within 30 days');
  assert(upcoming.upcomingCoverageAlerts.length > 0, 'Should detect upcoming coverage alerts for minPresent=5');

  // Coordinator action creates audit log hidden from Gestor de Sector, while Gestor action is visible to both
  await App.Store.saveAbsence({ memberId: 'coord1', startDate: absIso, endDate: absIso, reason: 'Folgas', period: 'full' });
  App.Store.setDemoUser('gest1');
  await App.Store.decideAbsence('p1', 'aprovada', 'OK');

  const gestorLogs = App.Store.getVisibleAuditLogs();
  assert.strictEqual(gestorLogs.length, 1, 'Gestor should see only non-coordinator audit logs in own sector');
  assert.strictEqual(gestorLogs[0].action, 'aprovar');

  App.Store.setDemoUser('coord1');
  assert.strictEqual(App.Store.getVisibleAuditLogs().length, 2, 'Coordinator should see all audit logs');
}

function testNoNativeDialogsAndGenerateChecksums() {
  const jsFiles = [];
  function walk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.isFile() && /\.js$/i.test(e.name)) jsFiles.push(full);
    });
  }
  walk(path.join(rootDir, 'js'));
  jsFiles.forEach(function (f) {
    const code = fs.readFileSync(f, 'utf8');
    assert(!/\b(global|window)\.(confirm|prompt|alert)\s*\(/.test(code), 'Native confirm/prompt/alert should not exist in ' + path.relative(rootDir, f));
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-sha-test-'));
  try {
    const distDir = path.join(tmpDir, 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.copyFileSync(path.join(rootDir, 'desktop/generate-checksums.js'), path.join(tmpDir, 'generate-checksums.js'));
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'test', version: '1.3.0' }), 'utf8');
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-1.3.0.exe'), 'setup-bytes');
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Portable.exe'), 'portable-bytes');

    execFileSync(process.execPath, [path.join(tmpDir, 'generate-checksums.js')], { cwd: tmpDir, stdio: 'pipe' });
    const sums = fs.readFileSync(path.join(distDir, 'SHA256SUMS.txt'), 'utf8');
    assert(/^[a-f0-9]{64}  Gestao-de-Pessoas-Setup-1\.3\.0\.exe$/m.test(sums), 'SHA256SUMS.txt should include Setup checksum');
    assert(/^[a-f0-9]{64}  Gestao-de-Pessoas-Portable\.exe$/m.test(sums), 'SHA256SUMS.txt should include Portable checksum');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function testAboutDownloadButtons() {
  const { sandbox } = createAppSandbox();
  const App = sandbox.App;
  App.Store.init();
  const aboutHtml = App.Views.About.render();
  const ver = App.CONFIG.APP_VERSION;
  const repo = App.CONFIG.GITHUB_REPO;
  assert(aboutHtml.indexOf('id="btn-download-win-installer"') >= 0, 'About view should render Windows Installer download button');
  assert(aboutHtml.indexOf('https://github.com/' + repo + '/releases/download/v' + ver + '/Gestao-de-Pessoas-Setup-' + ver + '.exe') >= 0, 'Installer URL should match current version');
  assert(aboutHtml.indexOf('id="btn-download-win-portable"') >= 0, 'About view should render Windows Portable download button');
  assert(aboutHtml.indexOf('https://github.com/' + repo + '/releases/latest/download/Gestao-de-Pessoas-Portable.exe') >= 0, 'Portable URL should point to latest release asset');
  assert(aboutHtml.indexOf('id="btn-view-releases"') >= 0, 'About view should render link to Releases page');
  assert(aboutHtml.indexOf('id="btn-check-updates"') >= 0, 'About view should render manual Check Updates button');
}

function testUpdateBannerAndSemver() {
  const { sandbox, load } = createAppSandbox();
  let insertedBanner = null;
  const fakeParent = {
    insertBefore: function (el) { insertedBanner = el; },
    removeChild: function () { insertedBanner = null; }
  };
  const fakeMain = { parentNode: fakeParent };
  sandbox.document.getElementById = function (id) {
    if (id === 'main-content') return fakeMain;
    if (id === 'app-update-banner') return insertedBanner;
    return null;
  };
  sandbox.document.createElement = function () {
    return {
      id: '',
      className: '',
      innerHTML: '',
      style: {},
      parentNode: fakeParent,
      setAttribute: function () {},
      getContext: function () { return null; }
    };
  };

  load('js/app.js');
  const UI = sandbox.App.UI;
  assert.strictEqual(UI.compareSemver('1.2.2', '1.2.1'), 1, '1.2.2 > 1.2.1');
  assert.strictEqual(UI.compareSemver('1.10.0', '1.2.9'), 1, '1.10.0 > 1.2.9');
  assert.strictEqual(UI.compareSemver('v1.2.2', '1.2.2'), 0, 'v1.2.2 == 1.2.2');
  assert.strictEqual(UI.compareSemver('1.2.0', '1.2.2'), -1, '1.2.0 < 1.2.2');

  UI.showUpdateBanner('1.3.0', 'https://github.com/lspinhia/Gestao-Equipas/releases/tag/v1.3.0');
  assert(insertedBanner && insertedBanner.innerHTML, 'showUpdateBanner should insert banner above main-content');
  assert(insertedBanner.innerHTML.indexOf('id="update-banner-installer"') >= 0, 'Banner should contain direct Installer link');
  assert(insertedBanner.innerHTML.indexOf('Gestao-de-Pessoas-Setup-1.3.0.exe') >= 0, 'Banner Installer link should target v1.3.0');
  assert(insertedBanner.innerHTML.indexOf('id="update-banner-portable"') >= 0, 'Banner should contain direct Portable link');
  assert(insertedBanner.innerHTML.indexOf('Gestao-de-Pessoas-Portable.exe') >= 0, 'Banner Portable link should target latest Portable exe');
  assert(insertedBanner.innerHTML.indexOf('id="update-banner-release"') >= 0, 'Banner should contain Release link');
}

function testArchivePreviousDist() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-archive-test-'));
  try {
    const distDir = path.join(tmpDir, 'dist');
    fs.mkdirSync(distDir, { recursive: true });
    fs.copyFileSync(path.join(rootDir, 'desktop/archive-previous-dist.js'), path.join(tmpDir, 'archive-previous-dist.js'));
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'test', version: '2.0.0' }), 'utf8');

    // Create simulated old executables (1.9.0) and current executable (2.0.0)
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-1.9.0.exe'), 'old-setup');
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-1.9.0.exe.blockmap'), 'old-blockmap');
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Portable.exe'), 'old-portable');
    fs.writeFileSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-2.0.0.exe'), 'curr-setup');

    execFileSync(process.execPath, [path.join(tmpDir, 'archive-previous-dist.js')], { cwd: tmpDir, stdio: 'pipe' });

    assert(fs.existsSync(path.join(distDir, 'Versoes_anteriores', 'v1.9.0', 'Gestao-de-Pessoas-Setup-1.9.0.exe')), 'Old Setup should be archived to v1.9.0');
    assert(fs.existsSync(path.join(distDir, 'Versoes_anteriores', 'v1.9.0', 'Gestao-de-Pessoas-Portable-1.9.0.exe')), 'Old Portable should be archived and renamed to v1.9.0');
    assert(!fs.existsSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-1.9.0.exe.blockmap')), 'Stale blockmap should be cleaned');
    assert(fs.existsSync(path.join(distDir, 'Gestao-de-Pessoas-Setup-2.0.0.exe')), 'Current-version executable must remain in dist/');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const tests = [
  ['Version sync across config, desktop, and sw', testVersionSync],
  ['Portuguese holidays and working-day calculations', testHolidaysAndWorkingDays],
  ['Role permissions and strict sector isolation', testPermissionsAndSectorIsolation],
  ['Calendários features, prefs persistence, and 31-day PDF exports', testCalendarsAndPdfExports],
  ['Monthly Summary XLSX 2nd sheet (Matriz por Pessoa)', testMonthlySummaryXlsx],
  ['iCalendar (.ics) RFC 5545 export', testIcsExport],
  ['Audit log isolation and upcoming alerts panel data', testAuditAndUpcomingAlerts],
  ['About view Windows download buttons', testAboutDownloadButtons],
  ['Update banner direct links and semver comparison', testUpdateBannerAndSemver],
  ['Previous-version desktop executable archiving', testArchivePreviousDist],
  ['No native confirm/prompt dialogs and SHA256SUMS generator', testNoNativeDialogsAndGenerateChecksums]
];

(async function runAll() {
  let failed = 0;
  for (const pair of tests) {
    try {
      await pair[1]();
      console.log('PASS:', pair[0]);
    } catch (err) {
      failed += 1;
      console.error('FAIL:', pair[0], '->', err && err.stack ? err.stack : err);
    }
  }

  if (failed > 0) {
    process.exit(1);
  }
  console.log(`All ${tests.length} test suites passed.`);
})();
