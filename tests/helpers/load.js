'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');

const DEFAULT_FILES = [
  'js/core/state.js', 'js/core/format.js', 'js/core/color.js', 'js/core/units.js',
  'js/data/malts.js', 'js/data/adjuncts.js', 'js/data/styles.js', 'js/data/abv-ranges.js', 'js/data/beers.js', 'js/data/hops.js',
  'js/data/water.js', 'js/data/yeast.js', 'js/data/lager.js', 'js/data/mash.js', 'js/data/devices.js',
  'js/calc/recipe.js', 'js/calc/hops.js', 'js/calc/water.js', 'js/calc/mash.js', 'js/calc/fermentation.js', 'js/calc/clone.js', 'js/calc/tools.js',
  'js/report/charts.js', 'js/ui/style.js', 'js/ui/device.js', 'js/features/storage.js', 'js/features/brauzettel.js',
];

const DEFAULT_FIELDS = { og: '12', vol: '23', loss: '1.5', eff: '75', wpTemp: '80', pellet: true };

function makeElement(id, deep = false) {
  return {
    id, value: '', checked: false, readOnly: false, style: {}, innerHTML: '', textContent: '', placeholder: '', dataset: {}, options: [],
    classList: { toggle() {}, add() {}, remove() {} },
    add(o) { this.options.push(o); }, appendChild() {}, remove() {}, addEventListener() {},
    querySelector() { return deep ? makeElement('', true) : null; }, querySelectorAll() { return []; },
  };
}

function indexScripts() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
}

function loadApp({ files = DEFAULT_FILES, fields = {}, full = false } = {}) {
  if (full) files = indexScripts();
  const elements = new Map();
  const el = id => {
    if (!elements.has(id)) elements.set(id, makeElement(id, full));
    return elements.get(id);
  };
  Object.entries({ ...DEFAULT_FIELDS, ...fields }).forEach(([id, v]) => {
    if (typeof v === 'boolean') el(id).checked = v; else el(id).value = String(v);
  });
  const store = new Map();
  const alerts = [];
  const sandbox = {
    console,
    document: {
      getElementById: el,
      querySelector: () => null,
      querySelectorAll: () => [],
      title: '',
      createElement: () => makeElement('', full),
      activeElement: null,
      head: makeElement('head'),
      body: makeElement('body'),
    },
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => { store.set(k, String(v)); },
      removeItem: k => { store.delete(k); },
    },
    alert: m => { alerts.push(m); },
    Option: function Option(text, value) { this.text = text; this.value = value; },
    location: { hash: '', href: 'file:///index.html' },
    history: { replaceState() {} },
    navigator: {},
    URL, Blob, setTimeout, clearTimeout,
    confirm: () => true,
  };
  sandbox.window = sandbox;
  sandbox.scrollTo = () => {};
  sandbox.addEventListener = () => {};
  if (!full) sandbox.render = () => {};
  const ctx = vm.createContext(sandbox);
  files.forEach(f => {
    const code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  });
  const ev = expr => vm.runInContext(expr, ctx);
  const set = (id, v) => { if (typeof v === 'boolean') el(id).checked = v; else el(id).value = String(v); };
  const loadStyle = key => {
    const k = JSON.stringify(key);
    ev(`state.style=${k}; state.free=false; state.yeast=0; state.mash=null; state.ibuTarget=null; state.lagerDays=null;
      $('og').value=STYLES[${k}].og[2]; loadGrist(STYLES[${k}].grist); loadAdds(${k}); loadHops(${k});`);
  };
  const json = expr => JSON.parse(ev(`JSON.stringify(${expr})`));
  return { ctx, ev, json, el, set, store, alerts, loadStyle };
}

module.exports = { loadApp, makeElement, indexScripts, ROOT };
