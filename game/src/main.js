// Velocity Rush — input, main loop and boot.
// Keyboard only (desktop browser): arrows / WASD to drive, SHIFT or SPACE
// for nitro, P pause, M mute, R restart, ENTER to start or go back to the
// menu. When photo mode staged a shot, the autopilot drives instead.

var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
// roundRect guard for older desktop browsers (Chrome 99+ has it natively).
if (ctx && typeof CanvasRenderingContext2D !== 'undefined' &&
    !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
    this.moveTo(x + r, y);
    this.arcTo(x + w, y, x + w, y + h, r);
    this.arcTo(x + w, y + h, x, y + h, r);
    this.arcTo(x, y + h, x, y, r);
    this.arcTo(x, y, x + w, y, r);
    this.closePath();
    return this;
  };
}
var W = canvas.width, H = canvas.height;

var keys = {};
window.addEventListener('keydown', function (e) {
  var k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
  if (!e.repeat) {
    if (k === 'enter') Race.onEnter();
    if (k === 'p') Race.togglePause();
    if (k === 'm') AudioSys.toggle();
    if (k === 'r') Race.restartRace();
    if (k === 'arrowup' || k === 'arrowdown') Race.selectDiff(k === 'arrowup' ? -1 : 1);
  }
  keys[k] = true;
});
window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });

function readInput() {
  if (Photo.autopilot && (Race.state === 'race' || Race.state === 'countdown')) {
    return Photo.driveInput();
  }
  return {
    left: keys['arrowleft'] || keys['a'] || false,
    right: keys['arrowright'] || keys['d'] || false,
    up: keys['arrowup'] || keys['w'] || false,
    down: keys['arrowdown'] || keys['s'] || false,
    nitro: keys['shift'] || keys[' '] || false
  };
}

var lastT = 0;
function loop(t) {
  requestAnimationFrame(loop);
  var dt = Math.min(0.05, (t - lastT) / 1000 || 0.016);
  lastT = t;
  Race.update(dt, readInput());
  if (ctx) renderWorld(dt);
}

// Build the world, then start. Photo.init may stage a shot right away.
buildTrack();
decorateTrack(Photo.readQuery().seed ? parseInt(Photo.readQuery().seed, 10) || 1 : 1);
Race.loadBest();
Photo.init();
requestAnimationFrame(loop);

// Debug/test handle (used by automated checks; harmless in play).
window.__race = {
  race: Race,
  segments: segments,
  trackLength: TRACK_LEN,
  photo: Photo,
  version: '2.0.0'
};
