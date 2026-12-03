// Velocity Rush — shared helpers.
// Small pure functions every other module uses. No DOM, no state.

function clamp(v, a, b) {
  if (v < a) return a;
  if (v > b) return b;
  return v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Deterministic pseudo-random generator (mulberry32). The track scenery and
// the photo-mode staging seed it, so a screenshot can be reproduced exactly.
function mulberry32(seed) {
  var s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    var t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickFrom(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// mm:ss.mmm — used for lap times and totals.
function fmtTime(t) {
  if (t == null || !isFinite(t)) return '--:--.---';
  var m = Math.floor(t / 60);
  var s = t - m * 60;
  var mm = m < 10 ? '0' + m : '' + m;
  var ss = s < 10 ? '0' + s.toFixed(3) : s.toFixed(3);
  return mm + ':' + ss;
}

// mm:ss.cc — shorter, for the live race clock.
function fmtShort(t) {
  if (t == null || !isFinite(t)) return '--:--.--';
  var m = Math.floor(t / 60);
  var s = t - m * 60;
  var mm = m < 10 ? '0' + m : '' + m;
  var ss = s < 10 ? '0' + s.toFixed(2) : s.toFixed(2);
  return mm + ':' + ss;
}

function ordinal(n) {
  if (n === 1) return '1st';
  if (n === 2) return '2nd';
  if (n === 3) return '3rd';
  return n + 'th';
}

// Lighten (positive amt) or darken (negative) a #rrggbb colour, as rgb().
function shadeHex(hex, amt) {
  var n = parseInt(hex.slice(1), 16);
  var r = clamp((n >> 16) + amt, 0, 255);
  var g = clamp(((n >> 8) & 255) + amt, 0, 255);
  var b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
