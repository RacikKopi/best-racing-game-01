// Velocity Rush — the circuit: shape, scenery, lookup.
// The track is a closed loop of segments. Each segment knows its curve and
// its height; the road centre x is stitched from the curves afterwards.
// Scenery is placed with a seeded generator, so the same seed rebuilds the
// same roadside every time (photo mode relies on it).

var segments = [];
var TRACK_LEN = 0;

function trackLastY() {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addSegment(curve, y) {
  var n = segments.length;
  segments.push({
    index: n,
    curve: curve,
    p1: { world: { x: 0, y: trackLastY(), z: n * CFG.segLen }, camera: {}, screen: {} },
    p2: { world: { x: 0, y: y, z: (n + 1) * CFG.segLen }, camera: {}, screen: {} },
    sprites: [],
    cars: [],
    band: Math.floor(n / CFG.rumble) % 2 ? 'dark' : 'light',
    fog: 0,
    clip: 0,
    looped: false
  });
}

// addRoad(enter, hold, leave, curve, dy): a stretch that eases into a
// curve, holds it, eases out, while climbing or dropping dy * segLen.
function addRoad(enter, hold, leave, curve, dy) {
  var startY = trackLastY();
  var endY = startY + dy * CFG.segLen;
  var total = enter + hold + leave;
  var n;
  for (n = 0; n < enter; n++)
    addSegment(lerp(0, curve, n / Math.max(1, enter)), lerp(startY, endY, n / total));
  for (n = 0; n < hold; n++)
    addSegment(curve, lerp(startY, endY, (enter + n) / total));
  for (n = 0; n < leave; n++)
    addSegment(lerp(curve, 0, n / Math.max(1, leave)), lerp(startY, endY, (enter + hold + n) / total));
}

// A flowing sunset circuit: a long start straight, a climbing right-hander,
// an S through the hills, two hairpins, a downhill left and a final sweeper.
function buildTrack() {
  segments.length = 0;
  addRoad(50, 50, 50, 0, 0);       // start/finish straight
  addRoad(45, 45, 45, 2.5, 20);    // climbing right-hander
  addRoad(40, 40, 40, -3.5, -12);  // left sweeper downhill
  addRoad(30, 30, 30, 4, 6);       // S, right first
  addRoad(30, 30, 30, -4, -6);     // S, then left
  addRoad(40, 40, 40, 0, 24);      // hill climb straight
  addRoad(25, 25, 25, 5, 0);       // hairpin right
  addRoad(25, 25, 25, -5, 0);      // hairpin left
  addRoad(50, 50, 50, -2, -12);    // downhill left
  addRoad(40, 40, 40, 3, 14);      // right climb
  addRoad(60, 60, 60, 0, 0);       // long straight
  addRoad(40, 40, 40, -2.5, -8);   // final sweeper
  addRoad(50, 50, 50, 0, 0);       // run to the line
  // Stitch the road centre x from the curves. p2 of a segment is the x at
  // its far end, so the centre is continuous from segment to segment.
  var x = 0, dx = 0;
  for (var i = 0; i < segments.length; i++) {
    segments[i].p1.world.x = x;
    x += dx;
    segments[i].p2.world.x = x;
    dx += segments[i].curve;
  }
  TRACK_LEN = segments.length * CFG.segLen;
}

function findSeg(z) {
  return segments[Math.floor(z / CFG.segLen) % segments.length];
}

function addScenery(segIdx, type, offset, scale) {
  var s = segments[segIdx % segments.length];
  s.sprites.push({ type: type, offset: offset, scale: scale || 1 });
}

// Roadside dressing, seeded so it is identical for a given seed.
function decorateTrack(seed) {
  var rng = mulberry32(seed || 1);
  var treeKinds = ['tree', 'tree2', 'pine'];
  var i, side;
  for (i = 0; i < segments.length; i++) {
    if (i < 8 || i > segments.length - 8) continue; // keep the start line clean
    if (i % 3 === 0) {
      side = rng() < 0.5 ? -1 : 1;
      addScenery(i, pickFrom(rng, treeKinds), side * (1.6 + rng() * 1.8), 0.8 + rng() * 0.7);
      if (rng() < 0.4)
        addScenery(i, pickFrom(rng, treeKinds), -side * (1.8 + rng() * 1.8), 0.8 + rng() * 0.6);
    } else if (i % 17 === 0) {
      addScenery(i, 'rock', (rng() < 0.5 ? -1 : 1) * (1.7 + rng() * 1.3), 0.7 + rng() * 0.5);
    } else if (i % 41 === 0) {
      addScenery(i, 'billboard', (rng() < 0.5 ? -1 : 1) * (2.2 + rng() * 0.6), 1);
    }
  }
  // Start gantry over the line.
  addScenery(2, 'gantry', 0, 1);
}
