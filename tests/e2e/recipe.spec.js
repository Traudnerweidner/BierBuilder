'use strict';

const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

test('Stilwarnung bleibt ein Hinweis und optionales Skalieren trifft die Ziel-Stammwuerze', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.nth(1)).toBeVisible();
  await kg.nth(1).fill('2.00');
  await kg.nth(1).press('Tab');
  await expect(page.locator('#warnings')).toContainText('Stilrichtwerte');

  const beforeScale = await page.evaluate(() => calc().og);
  const target = await page.evaluate(() => STYLES[state.style].og[2]);
  await page.locator('#scaleBtn').click();
  await expect.poll(() => page.evaluate(() => calc().og)).toBeCloseTo(target, 1);
  expect(await page.evaluate(() => calc().og)).not.toBe(beforeScale);
  const percentageSum = await page.evaluate(() => state.grist.reduce((sum, g) => sum + g.pct, 0));
  expect(percentageSum).toBeCloseTo(100, 8);
  expect(errors).toEqual([]);
});

test('Zusatz erhoeht die Stammwuerze ohne die kg zu veraendern', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  const beforeKg = await kg.evaluateAll(inputs => inputs.map(input => input.value));
  const beforeOg = Number(await page.locator('#og').inputValue());
  const beforeAdds = await page.locator('#adds tr').count();

  await page.locator('#addAdj').selectOption('zucker');
  await expect(page.locator('#adds tr')).toHaveCount(beforeAdds + 1);
  expect(await kg.evaluateAll(inputs => inputs.map(input => input.value))).toEqual(beforeKg);
  expect(Number(await page.locator('#og').inputValue())).toBeGreaterThan(beforeOg);
  await expect(page.locator('#addsInfo')).toContainText('Extrakt aus Zusätzen');
  expect(errors).toEqual([]);
});

test('null kg erzeugt keine ungueltigen Werte und Prozentanteile bleiben normiert', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  const count = await kg.count();
  for (let i = 0; i < count; i++) {
    await kg.nth(i).fill('0');
    await kg.nth(i).press('Tab');
  }

  await expect(page.locator('#og')).toHaveValue('0.00');
  await expect(page.locator('#summary')).not.toHaveText(/NaN|Infinity|undefined/);
  const percentageSum = await page.evaluate(() => state.grist.reduce((sum, g) => sum + g.pct, 0));
  expect(percentageSum).toBeCloseTo(100, 8);
  await page.getByRole('tab', { name: 'Brautag', exact: true }).click();
  await expect(page.locator('#mashOut')).not.toHaveText(/NaN|Infinity|undefined/);
  expect(errors).toEqual([]);
});

test('Malz loeschen rechnet die Prozentanteile neu', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  const rows = page.locator('#grist tr');
  await expect(rows.first()).toBeVisible();
  const before = await rows.count();
  expect(before).toBeGreaterThan(1);

  await rows.nth(1).locator('button').click();
  await expect(rows).toHaveCount(before - 1);
  const percentageSum = await page.evaluate(() => state.grist.reduce((sum, g) => sum + g.pct, 0));
  expect(percentageSum).toBeCloseTo(100, 8);
  expect(errors).toEqual([]);
});

test('Abbruch der Ersatz-Rueckfrage behaelt das veraenderte Rezept', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  await kg.first().fill('5.00');
  await kg.first().press('Tab');
  const before = await page.evaluate(() => JSON.stringify(snapshot()));

  await page.getByRole('tab', { name: 'Start', exact: true }).click();
  await page.locator('#startStyle').selectOption('pils');
  let dialogSeen = false;
  page.once('dialog', async dialog => {
    dialogSeen = true;
    await dialog.dismiss();
  });
  await page.locator('#startStyleGo').click();

  await expect(page.locator('#tab-start')).toBeVisible();
  expect(dialogSeen).toBe(true);
  expect(await page.evaluate(() => JSON.stringify(snapshot()))).toBe(before);
  expect(errors).toEqual([]);
});

test('aelteres JSON-Rezept ohne kg wird beim Import in kg umgerechnet', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#start');
  const oldRecipe = {
    style: 'helles', og: 12, vol: 23, loss: 1.5, eff: 75,
    grist: [{ id: 'pils', pct: 94 }, { id: 'carahell', pct: 4 }, { id: 'melano', pct: 2 }],
    hops: [], adds: [],
  };
  await page.locator('#startImport').setInputFiles({
    name: 'alt.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(oldRecipe), 'utf8'),
  });

  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  await expect(page.locator('#originInfo')).toContainText('importierter Datei');
  await expect(page.locator('#grist input[data-f="pct"]')).toHaveCount(0);
  const recipe = await page.evaluate(() => ({
    kg: state.grist.map(g => g.kg),
    og: calc().og,
    readOnly: document.querySelector('#og').readOnly,
  }));
  expect(recipe.kg.every(value => Number.isFinite(value) && value > 0)).toBe(true);
  expect(recipe.og).toBeCloseTo(12, 1);
  expect(recipe.readOnly).toBe(true);
  expect(errors).toEqual([]);
});

test('IBU-Stilrichtung und Bittergabe sind bedienbar', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  await expect(page.locator('#ibuSummary')).toContainText('Stil');
  if (await page.locator('#hops tr').count() === 0) {
    await page.locator('#addHop').selectOption('magnum');
  }
  await page.locator('#autoBtn').click();
  await expect(page.locator('#ibuSummary')).toContainText('IBU');
  expect(errors).toEqual([]);
});
