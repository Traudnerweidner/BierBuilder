'use strict';

const { test, expect } = require('@playwright/test');
const { watchErrors } = require('./helpers');

test('Stilstart lädt eine kg-Schuettung ohne Modus-Schalter', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#start');
  await page.locator('#startStyle').selectOption('pils');
  await expect(page.locator('#startStyleInfo')).toContainText('Stammwürze');
  await page.locator('#startStyleGo').click();

  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg.first()).toBeVisible();
  await expect(page.locator('#mode')).toHaveCount(0);
  await expect(page.locator('#grist input[data-f="pct"]')).toHaveCount(0);

  const recipe = await page.evaluate(() => ({
    style: state.style,
    kg: state.grist.map(g => g.kg),
    pct: state.grist.map(g => g.pct),
    og: calc().og,
  }));
  expect(recipe.style).toBe('pils');
  expect(recipe.kg.length).toBeGreaterThan(0);
  expect(recipe.kg.every(value => Number.isFinite(value) && value > 0)).toBe(true);
  expect(recipe.pct.reduce((sum, value) => sum + value, 0)).toBeCloseTo(100, 8);
  expect(recipe.og).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('leeres Rezept startet und neues Malz wird in kg eingegeben', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#start');
  await page.locator('#ownGo').click();
  await expect(page.locator('#grist tr')).toHaveCount(0);

  await page.locator('#addMalt').selectOption('pils');
  const kg = page.locator('#grist input[data-f="kg"]');
  await expect(kg).toHaveCount(1);
  await kg.fill('5');
  await kg.press('Tab');

  await expect(page.locator('#grist tr').first().locator('td').nth(3)).toHaveText(/100\.0/);
  expect(await page.evaluate(() => calc().totalKg)).toBeCloseTo(5, 8);
  expect(Number(await page.locator('#og').inputValue())).toBeGreaterThan(0);
  await expect(page.locator('#grist input[data-f="pct"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
