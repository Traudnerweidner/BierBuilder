'use strict';
// ============================================================
// tests/e2e/app.spec.js – E2E-Tests mit Playwright
// Start: npm run test:e2e
// Jeder Test bekommt ein frisches Browser-Fenster mit leerem Speicher,
// die Tests beeinflussen sich also nicht gegenseitig.
// ============================================================
const { test, expect } = require('@playwright/test');

// Sammelt Konsolenfehler und JavaScript-Ausnahmen waehrend eines Tests.
// Rueckgabe: Array, das mitwachst – am Ende muss es leer sein.
function watchErrors(page) {
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  return errors;
}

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
