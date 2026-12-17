/* SPDX-License-Identifier: GPL-3.0-or-later; Copyright (C) 2026 Tablelight contributors. */
// Shared with main: the sandboxed preload cannot require local utility modules.
// Box each distinct PNG once for Electron's structured clone reference table, then
// restore ordinary immutable strings before exposing state to either screen.
function packImages(value, images = new Map()) {
  if (typeof value === 'string' && value.startsWith('data:image/png;base64,')) {
    if (!images.has(value)) images.set(value, new String(value));
    return images.get(value);
  }
  if (Array.isArray(value)) return value.map((v) => packImages(v, images));
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, packImages(v, images)]));
  return value;
}
function unpackImages(value) {
  if (value instanceof String) return value.valueOf();
  if (Array.isArray(value)) return value.map(unpackImages);
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, unpackImages(v)]));
  return value;
}
// Electron prefixes each rejected request with "Error invoking remote method '<channel>': Error: ".
// Remove that transport detail so both screens show Tablelight's own wording.
function cleanIpcMessage(message) {
  return String(message ?? '').replace(/^Error invoking remote method '[^']*': (?:Error: )?/, '');
}
if (process.type !== 'renderer') module.exports = { packImages, unpackImages, cleanIpcMessage };
else {
  const { contextBridge, ipcRenderer } = require('electron');
  const invoke = (channel, ...args) =>
    ipcRenderer.invoke(channel, ...args).catch((error) => {
      throw new Error(cleanIpcMessage(error?.message));
    });
  const invokeState = (channel, ...args) =>
    invoke(channel, ...args.map((v) => packImages(v))).then(unpackImages);
  contextBridge.exposeInMainWorld('tablelight', {
    openGuide: (...args) => {
      if (args.length)
        return Promise.reject(new Error('The user guide control does not accept arguments.'));
      return invoke('guide:open');
    },
    license: () => invoke('app:license'),
    updateStatus: () => invoke('updates:status'),
    setUpdateChecks: (enabled) => invoke('updates:enabled', enabled),
    checkUpdates: () => invoke('updates:check'),
    dismissUpdate: () => invoke('updates:dismiss'),
    downloadUpdate: () => invoke('updates:download'),
    cancelUpdate: () => invoke('updates:cancel'),
    releasePage: () => invoke('updates:release-page'),
    onUpdates: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('updates:state', listener);
      return () => ipcRenderer.removeListener('updates:state', listener);
    },
    load: () => invokeState('party:load'),
    save: (state) => invokeState('party:save', state),
    changeParty: (value) => invokeState('party:change', value),
    undo: () => invokeState('party:undo'),
    flush: () => invoke('party:flush'),
    messages: () => invoke('messages:snapshot'),
    messageCommand: (request) => invoke('messages:command', request),
    messageBody: (request) => invoke('messages:body', request),
    onMessages: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('messages:state', listener);
      return () => ipcRenderer.removeListener('messages:state', listener);
    },
    approvalCommand: (value) => invokeState('approval:command', value),
    onApprovals: (callback) => {
      const listener = (_event, value) => callback(unpackImages(value));
      ipcRenderer.on('approval:state', listener);
      return () => ipcRenderer.removeListener('approval:state', listener);
    },
    displays: () => invoke('display:list'),
    overlay: (options) => invoke('display:overlay', options),
    hudCommand: (command) => invokeState('hud:command', command),
    searchConditions: (query) => invoke('hud:conditions', query),
    scrollHud: (command) => invoke('hud:scroll', command),
    onHudScroll: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('hud:scroll', listener);
      return () => ipcRenderer.removeListener('hud:scroll', listener);
    },
    hudRegions: (frames) => ipcRenderer.send('hud:regions', frames),
    hudDragging: (active) => ipcRenderer.send('hud:dragging', Boolean(active)),
    onHudCommand: (callback) => {
      const listener = (_event, request) => {
        Promise.resolve()
          .then(() => callback(request.command))
          .then(
            () => ipcRenderer.send('hud:result', { id: request.id }),
            (error) => ipcRenderer.send('hud:result', { id: request.id, error: error.message })
          );
      };
      ipcRenderer.on('hud:request', listener);
      return () => ipcRenderer.removeListener('hud:request', listener);
    },
    avatar: () => invoke('file:avatar'),
    abilityIcon: () => invoke('file:ability-icon'),
    exportParty: () => invoke('file:export'),
    importParty: () => invokeState('file:import'),
    onState: (callback) => {
      const listener = (_event, value) => callback(unpackImages(value));
      ipcRenderer.on('party:state', listener);
      return () => ipcRenderer.removeListener('party:state', listener);
    },
    onDisplays: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('display:changed', listener);
      return () => ipcRenderer.removeListener('display:changed', listener);
    },
    onOverlay: (callback) => {
      const listener = (_event, value) => callback(value);
      ipcRenderer.on('display:status', listener);
      return () => ipcRenderer.removeListener('display:status', listener);
    },
  });
}
