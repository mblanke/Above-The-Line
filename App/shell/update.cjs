// Keeps the installed app current. It asks GitHub for a newer build at the start and every half hour, fetches it quietly, and puts
// it in when the player quits or presses the button. Never beside a flight: a fetch under way stops when one starts, and begins again
// after it. With no internet nothing happens and the game plays on. Only this talks to the internet
const { app } = require('electron');
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+\/$/;                                   // a test may point it at this computer, and nowhere else

function updates({ on, tell }) {
  let state = { phase: 'off', version: null }, last = null, flying = false, asking = false, due = true, stop = null, met = false; const say = (phase, version = state.version) => { state = { phase, version }; tell(state); };
  if (!app.isPackaged) return { get state() { return state; }, check() {}, install() {}, flying(v) { flying = !!v; }, get met() { return false; } };
  const { autoUpdater: u, CancellationToken } = require('electron-updater'); u.logger = null; u.autoDownload = false; u.autoInstallOnAppQuit = true; u.allowDowngrade = false;
  if (LOCAL.test(process.env.ATL_UPDATE_URL || '')) u.setFeedURL({ provider: 'generic', url: process.env.ATL_UPDATE_URL });
  const failed = e => { last = String(e?.message || e).slice(0, 300); if (state.phase !== 'ready') say('unreached', null); }; u.on('error', () => { /* every step below says so itself */ });
  const check = async () => {
    if (!on()) { if (state.phase !== 'ready' && !stop) say('off', null); return; } if (state.phase === 'ready' || asking) return; if (flying) { due = true; return; }
    asking = true; due = false;
    try {
      const r = await u.checkForUpdates(); if (!r?.isUpdateAvailable) return say('current', null); if (flying) { due = true; return say('waiting', r.updateInfo.version); }
      stop = new CancellationToken(); say('fetching', r.updateInfo.version); await u.downloadUpdate(stop); say('ready', r.updateInfo.version);
    } catch (e) { if (stop?.cancelled) { due = true; say('waiting'); } else failed(e); } finally { stop = null; asking = false; if (due && !flying) setTimeout(check, 3000); }
  };
  setTimeout(check, 4000); setInterval(check, 30 * 60000);
  return {
    get state() { return { ...state, last }; }, check, install() { if (state.phase === 'ready') u.quitAndInstall(true, true); },
    flying(v) { flying = !!v; if (flying) { met = !!stop; stop?.cancel(); } else if (due) setTimeout(check, 3000); },
    get met() { return met; },                                                  // was a fetch under way when the last flight began?
  };
}
module.exports = { updates, LOCAL };
