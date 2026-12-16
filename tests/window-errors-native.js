/* SPDX-License-Identifier: GPL-3.0-or-later; Copyright (C) 2026 Tablelight contributors. */
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
// Errors raised by the main process must reach both screens in Tablelight's own words,
// without Electron's "Error invoking remote method" transport prefix.
module.exports = async ({ app, controller, getOverlay, setOverlay, store }) => {
  const directory = path.dirname(store.directory),
    results = [];
  const rejection = (window, call) =>
    window.webContents.executeJavaScript(
      `(async()=>{try{await ${call};return 'resolved'}catch(error){return error.message}})()`
    );
  const wait = async (fn) => {
    const start = Date.now();
    while (!(await fn())) {
      if (Date.now() - start > 10000) throw new Error('Window error test timed out');
      await new Promise((r) => setTimeout(r, 40));
    }
  };
  try {
    await wait(() =>
      controller.webContents.executeJavaScript(
        `Boolean(document.querySelector('[data-action="add-character"]'))`
      )
    );
    assert.equal(
      await rejection(
        controller,
        `window.tablelight.overlay({visible:true,displayId:'not-a-connected-display'})`
      ),
      'That display is no longer connected.'
    );
    assert.equal(
      await rejection(controller, `window.tablelight.scrollHud({})`),
      'Choose a party member and a valid HUD scroll control.'
    );
    assert.equal(getOverlay(), undefined);
    results.push('DM console requests report main-process errors without a transport prefix.');
    setOverlay(true);
    await wait(() => {
      const overlay = getOverlay();
      return (
        overlay &&
        !overlay.webContents.isLoading() &&
        overlay.webContents.executeJavaScript(`Boolean(window.tablelight)`)
      );
    });
    assert.equal(
      await rejection(getOverlay(), `window.tablelight.overlay({visible:false})`),
      'This control is only available in the DM window.'
    );
    assert.equal(
      await rejection(getOverlay(), `window.tablelight.hudCommand(null)`),
      'Invalid HUD control.'
    );
    // The window is shown on ready-to-show, which can follow the page load by a moment.
    await wait(() => getOverlay().isVisible());
    results.push('Player overlay requests report main-process errors without a transport prefix.');
    fs.writeFileSync(
      path.join(directory, 'window-errors-results.json'),
      JSON.stringify({ passed: true, results }, null, 2)
    );
  } catch (error) {
    fs.writeFileSync(
      path.join(directory, 'window-errors-results.json'),
      JSON.stringify({ passed: false, results, error: error.stack }, null, 2)
    );
  } finally {
    setOverlay(false);
    app.quit();
  }
};
