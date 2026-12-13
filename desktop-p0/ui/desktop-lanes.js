// Vertical room a lane takes from the quota region; keeps pagination decisions honest.
function desktopLaneHeight() {
  if (![...document.querySelectorAll('.monitor-card[data-lane="true"]')].length) return 0;
  return ['pets', 'chase'].includes(document.documentElement.dataset.theme) ? 58 : 24;
}
// Animations stop while the window is hidden in the tray or minimised.
async function pollWindowVisibility() {
  try { document.documentElement.dataset.idle = String(await tabletCommand('window_visible') === false); }
  catch { document.documentElement.dataset.idle = 'false'; }
}
setInterval(pollWindowVisibility, 2000);
function refreshLanes() {
  if (!lastLaneSnapshot) return;
  renderLanes(lastLaneSnapshot);
  scheduleDesktopLayout();
}
document.addEventListener('agentmeter-theme', () => {
  renderHamsterOptions();
  refreshLanes();
});
