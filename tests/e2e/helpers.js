'use strict';

/** Sammelt Konsolenfehler und JavaScript-Ausnahmen für einen einzelnen Test. */
function watchErrors(page) {
  const errors = [];
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', error => errors.push(`PAGEERROR: ${error.message}`));
  return errors;
}

module.exports = { watchErrors };
