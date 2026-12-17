/* SPDX-License-Identifier: GPL-3.0-or-later; Copyright (C) 2026 Tablelight contributors. */
'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict');
const fs = require('node:fs'),
  os = require('node:os'),
  path = require('node:path');
const TL = require('../core');
const { Store } = require('../storage');
const { cleanIpcMessage } = require('../preload');

const failure = (code) => Object.assign(new Error(code + ': synthetic failure'), { code });
function party(hp = 10) {
  const state = TL.empty(),
    c = TL.character();
  c.hp = hp;
  state.characters.push(c);
  return state;
}
function folder(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tablelight-reliability-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('window errors drop the Electron transport prefix and keep the app wording', () => {
  assert.equal(
    cleanIpcMessage(
      "Error invoking remote method 'file:avatar': Error: Choose an image smaller than 25 MB."
    ),
    'Choose an image smaller than 25 MB.'
  );
  assert.equal(
    cleanIpcMessage("Error invoking remote method 'hud:command': TypeError: Unexpected value"),
    'TypeError: Unexpected value'
  );
  const plain = 'The overlay is in click-through mode.';
  assert.equal(cleanIpcMessage(plain), plain);
  const later = "Saved. Error invoking remote method 'x': Error: kept";
  assert.equal(cleanIpcMessage(later), later);
  for (const value of [undefined, null, '']) assert.equal(cleanIpcMessage(value), '');
});
test('every request exposed to a window passes through the error cleanup', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'preload.js'), 'utf8');
  assert.equal(source.split('ipcRenderer.invoke(').length - 1, 1);
  assert.match(source, /ipcRenderer\.invoke\(channel, \.\.\.args\)\.catch\(/);
});
test('a save file with a byte-order mark loads without falling back to the previous save', (t) => {
  const store = new Store(folder(t));
  store.save(party(7));
  store.save(party(4));
  fs.writeFileSync(store.file, '﻿' + fs.readFileSync(store.file, 'utf8'));
  const loaded = store.load();
  assert.equal(loaded.warning, '');
  assert.equal(loaded.state.characters[0].hp, 4);
  // The marked file becomes the previous save and must stay recoverable.
  store.save(party(3));
  fs.writeFileSync(store.file, '{broken');
  const recovered = store.load();
  assert.ok(recovered.warning);
  assert.equal(recovered.state.characters[0].hp, 4);
});
test('restoring a backup explains unreadable files and accepts a byte-order mark', (t) => {
  const dir = folder(t),
    store = new Store(dir);
  const good = path.join(dir, 'good.json'),
    marked = path.join(dir, 'marked.json'),
    text = path.join(dir, 'notes.json'),
    other = path.join(dir, 'other.json');
  const content = JSON.stringify(TL.toBackup(party(6)));
  fs.writeFileSync(good, content);
  fs.writeFileSync(marked, '﻿' + content);
  fs.writeFileSync(text, 'These are my session notes, not a backup.');
  fs.writeFileSync(other, JSON.stringify({ version: 99, characters: [] }));
  assert.equal(store.readBackup(good).characters[0].hp, 6);
  assert.equal(store.readBackup(marked).characters[0].hp, 6);
  assert.throws(() => store.readBackup(text), /not a Tablelight party backup.*Export party backup/);
  assert.throws(() => store.readBackup(other), /not a supported Tablelight party backup/);
  assert.throws(
    () => store.readBackup(path.join(dir, 'missing.json')),
    /could not read that file.*Restore backup/
  );
  for (const file of [text, other])
    assert.doesNotMatch(
      (() => {
        try {
          store.readBackup(file);
        } catch (error) {
          return error.message;
        }
      })(),
      /Unexpected token|SyntaxError|JSON/
    );
  assert.equal(fs.existsSync(store.file), false);
});
test('a save retries while another program briefly holds the file', (t) => {
  const store = new Store(folder(t));
  store.save(party(9));
  const rename = fs.renameSync;
  let attempts = 0;
  t.mock.method(fs, 'renameSync', (...args) => {
    if (++attempts <= 2) throw failure(attempts === 1 ? 'EPERM' : 'EBUSY');
    return rename(...args);
  });
  assert.equal(store.save(party(5)).characters[0].hp, 5);
  assert.equal(attempts, 3);
  assert.equal(store.load().state.characters[0].hp, 5);
  assert.equal(JSON.parse(fs.readFileSync(store.backup, 'utf8')).characters[0].hp, 9);
  assert.equal(fs.existsSync(store.file + '.tmp'), false);
});
test('a save that stays blocked keeps both files, removes its draft and explains the cause', (t) => {
  const dir = folder(t),
    store = new Store(dir);
  store.save(party(9));
  store.save(party(8));
  const saved = fs.readFileSync(store.file);
  let attempts = 0;
  const blocked = t.mock.method(fs, 'renameSync', () => {
    attempts++;
    throw failure('EBUSY');
  });
  assert.throws(
    () => store.save(party(1)),
    (error) =>
      error.code === 'EBUSY' &&
      /could not save your party because Windows blocked access/.test(error.message) &&
      error.message.includes(dir) &&
      !/synthetic failure/.test(error.message)
  );
  assert.equal(attempts, 5);
  blocked.mock.restore();
  assert.deepEqual(fs.readFileSync(store.file), saved);
  assert.equal(fs.existsSync(store.file + '.tmp'), false);
  assert.ok(new Store(dir).load().state.characters[0].hp === 8);
  assert.equal(store.save(party(2)).characters[0].hp, 2);
  assert.equal(store.load().state.characters[0].hp, 2);
});
test('other save failures are explained once without retrying', (t) => {
  const store = new Store(folder(t));
  store.save(party(9));
  for (const [code, pattern] of [
    ['ENOSPC', /disk is full/],
    ['EIO', /could not save your party \(EIO\)/],
  ]) {
    let attempts = 0;
    const write = t.mock.method(fs, 'writeFileSync', () => {
      attempts++;
      throw failure(code);
    });
    assert.throws(
      () => store.save(party(1)),
      (error) => error.code === code && pattern.test(error.message)
    );
    assert.equal(attempts, 1);
    write.mock.restore();
  }
  assert.equal(store.load().state.characters[0].hp, 9);
});
