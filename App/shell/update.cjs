// Keeps the installed app current. It asks GitHub for a newer build at once at the start, whenever a flight ends and every half hour,
// fetches it quietly, and puts it in when the player quits or presses the button. No fetch begins during a flight, but one already under
// way runs to its end, or somebody who takes off soon after the start would never get a new version. With no internet nothing happens
// and the game plays on. Only this talks to the internet
const { app } = require('electron');
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+\/$/;                                   // a test may point it at this computer, and nowhere else

function updates({ on, tell }) {
  let state = { phase: 'off', version: null, got: 0 }, last = null, flying = false, asking = false, due = false, fetching = false, met = false; const say = (phase, version = state.version, got = 0) => { state = { phase, version, got }; tell(state); };
  if (!app.isPackaged) return { get state() { return state; }, check() {}, install() {}, flying(v) { flying = !!v; }, get met() { return false; } };
  const { autoUpdater: u } = require('electron-updater'); u.logger = null; u.autoDownload = false; u.autoInstallOnAppQuit = true; u.allowDowngrade = false;
  if (LOCAL.test(process.env.ATL_UPDATE_URL || '')) u.setFeedURL({ provider: 'generic', url: process.env.ATL_UPDATE_URL });
  const failed = e => { last = String(e?.message || e).slice(0, 300); if (state.phase !== 'ready') say('unreached', null); }; u.on('error', () => { /* every step below says so itself */ });
  // How far the fetch is, in whole per cent
  u.on('download-progress', p => { const got = Math.min(100, Math.floor(p.percent) || 0); if (state.phase === 'fetching' && got > state.got) say('fetching', state.version, got); });
  const check = async () => {
    if (state.phase === 'ready' || asking) { due = asking; return; } if (!on()) return say('off', null); if (flying) { due = true; return; }
    asking = true; due = false;
    try {
      const r = await u.checkForUpdates(); if (!r?.isUpdateAvailable) return say('current', null); if (flying) { due = true; return say('waiting', r.updateInfo.version); }
      fetching = true; say('fetching', r.updateInfo.version); await u.downloadUpdate(); say('ready', r.updateInfo.version);
    } catch (e) { failed(e); } finally { fetching = asking = false; if (due && !flying) setTimeout(check, 1000); }
  };
  setImmediate(check); setInterval(check, 30 * 60000);
  return {
    get state() { return { ...state, last }; }, check, install() { if (state.phase === 'ready') u.quitAndInstall(true, true); },
    flying(v) { flying = !!v; if (flying) met = fetching; else check(); },
    get met() { return met; },                                                  // was a fetch under way when the last flight began?
  };
}
module.exports = { updates, LOCAL };
