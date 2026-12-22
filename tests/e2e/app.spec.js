'use strict';
// ============================================================
// tests/e2e/app.spec.js – E2E-Tests mit Playwright
// Start: npm run test:e2e
// Jeder Test bekommt ein frisches Browser-Fenster mit leerem Speicher,
// die Tests beeinflussen sich also nicht gegenseitig.
// ============================================================
const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

test('alle Tabs laden ohne Konsolenfehler und ohne NaN', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#start');

  const tabs = ['Start', 'Rezept', 'Wasser', 'Maischen & Gärung', 'Brautag',
    'Einkauf & Rezepte', 'Braukasten', 'Sudbuch'];
  for (const name of tabs) {
    // Tab anhand seines sichtbaren Namens finden und klicken (wie ein Benutzer)
    await page.getByRole('tab', { name, exact: true }).click();
    // Der sichtbare Bereich darf keine kaputten Werte anzeigen
    await expect(page.locator('[role="tabpanel"]:visible'))
      .not.toHaveText(/NaN|undefined|Infinity/);
  }
  // Ueber den ganzen Durchlauf hinweg darf die Konsole fehlerfrei bleiben
  expect(errors, 'Konsole muss fehlerfrei bleiben').toEqual([]);
});

test('leere Ausschlagmenge mit Verlust 0 erzeugt kein NaN im Brautag-Bericht', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');

  // Regressionstest fuer den behobenen Bug: Ausschlag leeren + Verlust 0
  // liess frueher kettleVol()=0 werden -> Division durch 0 -> NaN in den SVG-Diagrammen.
  await page.locator('#vol').fill('');
  await page.locator('#loss').fill('0');

  // Zum Brautag-Tab wechseln – dort wird der Bericht angezeigt (wie ein Benutzer)
  await page.getByRole('tab', { name: 'Brautag', exact: true }).click();

  // Der Brautag-Bericht muss sauber bleiben und seine Diagramme anzeigen
  const report = page.locator('#mashOut');
  await expect(report).not.toHaveText(/NaN|Infinity/);
  await expect(report.locator('svg rect').first()).toBeVisible();
  expect(errors, 'Konsole muss fehlerfrei bleiben').toEqual([]);
});

test('Ueberschriften-Schrift Source Serif 4 laedt (kein 404)', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#start');

  // Warten, bis der Browser mit dem Laden aller Schriften fertig ist
  await page.evaluate(() => document.fonts.ready);
  // true, wenn die Schrift tatsächlich geladen und benutzbar ist
  const loaded = await page.evaluate(() => document.fonts.check('600 16px "Source Serif 4"'));
  expect(loaded, 'Source Serif 4 muss geladen sein').toBe(true);
  expect(errors, 'Konsole muss fehlerfrei bleiben').toEqual([]);
});

test('kg-Aenderung veraendert nur das Malz und rechnet Stammwuerze und Prozente neu', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#rezept');
  await expect(page.locator('#mode')).toHaveCount(0);
  await expect(page.locator('#ownFree')).toHaveCount(0);
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  await expect(kg.nth(1)).toBeVisible();
  await expect(page.locator('#grist input[data-f="pct"]')).toHaveCount(0);
  const before = await kg.evaluateAll(inputs => inputs.map(input => input.value));
  const ogBefore = await page.locator('#og').inputValue();
  const target = (Number(before[1]) + 0.2).toFixed(2);

  await kg.nth(1).fill(target);
  await kg.nth(1).press('Tab');

  const after = await kg.evaluateAll(inputs => inputs.map(input => input.value));
  expect(after[0]).toBe(before[0], 'anderes Basismalz bleibt unveraendert');
  expect(after[2]).toBe(before[2], 'anderes Malz bleibt unveraendert');
  expect(Number(after[1])).toBe(Number(target));
  expect(Number(await page.locator('#og').inputValue())).not.toBe(Number(ogBefore));
  const percentageSum = await page.evaluate(() => state.grist.reduce((sum, g) => sum + g.pct, 0));
  expect(percentageSum).toBeCloseTo(100, 8);
  expect(errors, 'Konsole muss fehlerfrei bleiben').toEqual([]);
});
