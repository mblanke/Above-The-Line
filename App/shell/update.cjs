// Keeps the installed app current. It asks GitHub for a newer build at the start and every half hour, fetches it quietly, and puts
// it in when the player quits or presses the button. With no internet nothing happens and the game plays on. Only this talks to the internet
const { app } = require('electron');
const LOCAL = /^http:\/\/127\.0\.0\.1:\d+\/$/;                                   // a test may point it at this computer, and nowhere else

function updates({ on, tell }) {
  let state = { phase: 'off', version: null }, last = null; const say = (phase, version = state.version) => { state = { phase, version }; tell(state); }; if (!app.isPackaged) return { get state() { return state; }, check() {}, install() {} };
  const { autoUpdater: u } = require('electron-updater'); u.logger = null; u.autoDownload = true; u.autoInstallOnAppQuit = true; u.allowDowngrade = false;
  if (LOCAL.test(process.env.ATL_UPDATE_URL || '')) u.setFeedURL({ provider: 'generic', url: process.env.ATL_UPDATE_URL });
  u.on('update-available', i => say('fetching', i.version)); u.on('update-not-available', () => say('current', null)); u.on('update-downloaded', i => say('ready', i.version)); u.on('error', e => { last = String(e?.message || e).slice(0, 300); if (state.phase !== 'ready') say('unreached', null); });
  const check = () => { if (!on()) { if (state.phase !== 'ready') say('off', null); return; } if (state.phase === 'ready' || state.phase === 'fetching') return; u.checkForUpdates()?.catch(() => { /* told through the error event */ }); };
  setTimeout(check, 4000); setInterval(check, 30 * 60000);
  return { get state() { return { ...state, last }; }, check, install() { if (state.phase === 'ready') u.quitAndInstall(true, true); } };
}
module.exports = { updates, LOCAL };
