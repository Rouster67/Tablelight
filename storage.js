/* SPDX-License-Identifier: GPL-3.0-or-later; Copyright (C) 2026 Tablelight contributors. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const TL = require('./core');
const { validateStateIcons } = require('./image-import');
// Some Windows editors and scripts add a byte-order mark that JSON.parse rejects.
const parse = (text) => JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
const TRANSIENT = new Set(['EPERM', 'EBUSY', 'EACCES']);
// Security, backup and indexing tools can hold a Windows file open for a moment.
// Wait briefly and try again before reporting a failed save.
function retry(work) {
  for (let attempt = 0; ; attempt++) {
    try {
      return work();
    } catch (error) {
      if (!TRANSIENT.has(error.code) || attempt >= 4) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20 * 2 ** attempt);
    }
  }
}
function saveFailure(error, directory) {
  const message =
    error.code === 'ENOSPC'
      ? 'Tablelight could not save your party because the disk is full. Free some space, then make the change again.'
      : TRANSIENT.has(error.code)
        ? 'Tablelight could not save your party because Windows blocked access to its save files in ' +
          directory +
          '. Security or backup software may be using them. Make the change again in a moment.'
        : 'Tablelight could not save your party (' +
          error.code +
          '). Check the save folder ' +
          directory +
          ', then make the change again.';
  return Object.assign(new Error(message), { code: error.code });
}
class Store {
  constructor(directory) {
    this.directory = directory;
    this.file = path.join(directory, 'party.json');
    this.backup = path.join(directory, 'party.previous.json');
  }
  load() {
    fs.mkdirSync(this.directory, { recursive: true });
    if (!fs.existsSync(this.file) && !fs.existsSync(this.backup))
      return { state: TL.empty(), warning: '' };
    try {
      return { state: this.validate(parse(fs.readFileSync(this.file, 'utf8'))), warning: '' };
    } catch (error) {
      try {
        return {
          state: this.validate(parse(fs.readFileSync(this.backup, 'utf8'))),
          warning: 'Your last save could not be read. The previous backup was recovered.',
        };
      } catch {
        throw new Error(
          'Your party files could not be read. They have been kept intact in ' +
            this.directory +
            '. Restore an exported backup after restarting with those files moved aside.'
        );
      }
    }
  }
  validate(raw) {
    return validateStateIcons(TL.normalize(raw));
  }
  // A backup file chosen by the DM. Explain an unreadable file instead of reporting a parser error.
  readBackup(file) {
    let raw;
    try {
      raw = parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
      throw new Error(
        error.code
          ? 'Tablelight could not read that file. Check that it still exists, then choose Restore backup again.'
          : 'This file is not a Tablelight party backup. Choose a .json file created with Export party backup.'
      );
    }
    return this.validate(raw);
  }
  save(raw) {
    const state = this.validate(raw),
      content = JSON.stringify(TL.toBackup(state), null, 2),
      temp = this.file + '.tmp';
    try {
      fs.mkdirSync(this.directory, { recursive: true });
      retry(() => fs.writeFileSync(temp, content, 'utf8'));
      const fd = fs.openSync(temp, 'r+');
      try {
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      if (fs.existsSync(this.file)) {
        let readable = false;
        try {
          this.validate(parse(fs.readFileSync(this.file, 'utf8')));
          readable = true;
        } catch (error) {
          if (error.code) throw error;
        }
        // An unreadable last save never replaces the previous good one.
        if (readable) retry(() => fs.copyFileSync(this.file, this.backup));
      }
      retry(() => fs.renameSync(temp, this.file));
    } catch (error) {
      if (!error.code) throw error;
      try {
        fs.rmSync(temp, { force: true });
      } catch {
        /* The next save replaces a leftover temporary file. */
      }
      throw saveFailure(error, this.directory);
    }
    return state;
  }
}
module.exports = { Store };
