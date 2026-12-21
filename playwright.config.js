'use strict';
// ============================================================
// playwright.config.js – Konfiguration fuer die E2E-Tests (npm run test:e2e)
// Playwright steuert einen echten Chromium-Browser und prueft die App so,
// wie ein Benutzer sie bedient. Der lokale Server (scripts/serve.js) auf
// Port 8000 wird bei Bedarf mitgestartet; laeuft bereits einer, wird er
// wiederverwendet (reuseExistingServer).
// ============================================================
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  // Testdateien liegen unter tests/e2e/ (Endung .spec.js)
  testDir: './tests/e2e',
  // Pro Test Maximaldauer; bei Timeout gilt der Test als fehlgeschlagen
  timeout: 30000,
  // Nur eine Zusammenfassung in der Konsole, kein HTML-Bericht
  reporter: 'list',
  use: {
    // Basisadresse: page.goto('/') oeffnet http://localhost:8000/
    baseURL: 'http://localhost:8000',
    // Browser ohne sichtbares Fenster (schneller, fuer Automatik gedacht).
    // Zum Zuschauen: npx playwright test --headed
    headless: true,
  },
  // Vor den Tests sicherstellen, dass die App unter Port 8000 erreichbar ist
  webServer: {
    command: 'node scripts/serve.js',
    url: 'http://localhost:8000',
    reuseExistingServer: true,
    timeout: 15000,
  },
});
