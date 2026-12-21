'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

function fillSelect(app, options) {
  const groups = [], empty = [];
  const select = {
    add(option) { empty.push(option); },
    appendChild(group) { groups.push(group); },
  };
  app.ctx.document.createElement = () => ({
    label: '',
    children: [],
    appendChild(option) { this.children.push(option); },
  });
  app.ctx.selectUnderTest = select;
  app.ev(`fillStyleSelect(selectUnderTest, ${JSON.stringify(options)})`);
  return { groups, empty };
}

const optionValues = groups => groups.flatMap(g => g.children.map(o => o.value));

test('STYLE_GROUPS covers every styled beer exactly once', () => {
  const app = loadApp();
  const grouped = app.json('STYLE_GROUPS.flatMap(g=>g[1])');
  const expected = app.json('Object.keys(STYLES).filter(k=>!STYLES[k].none)');
  assert.equal(new Set(grouped).size, grouped.length, 'no style in two groups');
  assert.deepEqual([...grouped].sort(), [...expected].sort());
  for (const [label, keys] of app.json('STYLE_GROUPS')) {
    assert.ok(label.trim(), 'group needs a label');
    assert.ok(keys.length > 0, `${label} must not be empty`);
  }
});

test('Start dropdown groups styles and excludes own recipe', () => {
  const app = loadApp();
  const { groups, empty } = fillSelect(app, { empty: true, includeOwn: false });
  assert.equal(empty.length, 1);
  assert.equal(empty[0].value, '');
  assert.deepEqual(groups.map(g => g.label), app.json('STYLE_GROUPS.map(g=>g[0])'));
  const values = optionValues(groups);
  assert.equal(values.includes('eigen'), false);
  assert.deepEqual([...values].sort(), app.json('Object.keys(STYLES).filter(k=>!STYLES[k].none)').sort());
});

test('Recipe dropdown keeps own recipe separate and shows ungrouped styles', () => {
  const app = loadApp();
  app.ev(`STYLES.zukunft={n:'Zukunftsstil',none:false,og:[10,12,11],ebc:[5,15],grist:[],recipes:[]};`);
  const { groups } = fillSelect(app, {});
  const labels = groups.map(g => g.label);
  assert.equal(labels.at(-2), 'Weitere Stile');
  assert.equal(labels.at(-1), 'Ohne Stilvorgabe');
  assert.deepEqual(groups.find(g => g.label === 'Weitere Stile').children.map(o => o.value), ['zukunft']);
  assert.deepEqual(groups.at(-1).children.map(o => o.value), ['eigen']);
  const values = optionValues(groups);
  assert.equal(new Set(values).size, values.length, 'no duplicate options');
  assert.equal(values.length, app.json('Object.keys(STYLES).length'));
});
