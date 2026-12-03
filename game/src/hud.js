// Velocity Rush — interface: HUD, title, countdown, pause, results.
// The HUD keeps the road clear: position and lap top-left, speed bottom
// right, standings top-right, race progress along the bottom, and a small
// track map (minimap) bottom-left with every car as a dot.

function panel(x, y, w, h, alpha) {
  ctx.fillStyle = 'rgba(8,12,24,' + (alpha == null ? 0.55 : alpha) + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
}

// The whole circuit shrunk into a box, with a dot per car.
function drawMinimap() {
  var pal = CFG.palette;
  var mw = 150, mh = 92, mx = 14, my = H - 106;
  panel(mx, my, mw, mh, 0.5);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 10);
  ctx.clip();
  // Track bounds, from the segment centre x and z.
  var minX = 0, maxX = 0, i;
  for (i = 0; i < segments.length; i++) {
    if (segments[i].p1.world.x < minX) minX = segments[i].p1.world.x;
    if (segments[i].p1.world.x > maxX) maxX = segments[i].p1.world.x;
  }
  var spanX = Math.max(1, maxX - minX);
  var pad = 12;
  function mapX(wx) { return mx + pad + ((wx - minX) / spanX) * (mw - pad * 2); }
  function mapZ(wz) { return my + pad + (wz / TRACK_LEN) * (mh - pad * 2); }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (i = 0; i < segments.length; i += 4) {
    var sx = mapX(segments[i].p1.world.x);
    var sy = mapZ(segments[i].p1.world.z);
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.stroke();
  // Start line tick.
  ctx.fillStyle = pal.accent;
  ctx.fillRect(mapX(0) - 3, mapZ(0) - 2, 6, 4);
  // Rivals as red dots, the player as a white-ringed blue dot.
  var all = Race.rivals.map(function (r) { return { lap: r.lap, z: r.z, isPlayer: false }; });
  all.push({ lap: Race.lap, z: Race.playerZ, isPlayer: true });
  all.forEach(function (c) {
    var prog = clamp(((c.lap - 1) * TRACK_LEN + c.z) / (CFG.totalLaps * TRACK_LEN), 0, 1);
    var px = mapX(segments[Math.floor((c.z / CFG.segLen)) % segments.length].p1.world.x);
    var py = my + pad + prog * (mh - pad * 2);
    ctx.fillStyle = c.isPlayer ? '#2e86ff' : '#e74c3c';
    ctx.beginPath();
    ctx.arc(px, py, c.isPlayer ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
    if (c.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });
  ctx.restore();
  ctx.fillStyle = pal.textFaint;
  ctx.font = '10px Arial';
  ctx.textAlign = 'left';
  ctx.fillText('TRACK', mx + 8, my + mh - 6);
}

function drawHUD() {
  var pal = CFG.palette;
  var speedKmh = Math.round((Race.speed / CFG.maxSpeed) * 320);

  // Speed + nitro, bottom right.
  panel(W - 178, H - 92, 164, 78, 0.6);
  ctx.textAlign = 'right';
  ctx.fillStyle = pal.textMain;
  ctx.font = 'bold 40px Arial';
  ctx.fillText(speedKmh, W - 66, H - 40);
  ctx.font = 'bold 13px Arial';
  ctx.fillStyle = pal.accent;
  ctx.fillText('km/h', W - 22, H - 40);
  ctx.textAlign = 'left';
  ctx.font = '11px Arial';
  ctx.fillStyle = pal.textFaint;
  ctx.fillText(Race.nitroActive ? 'NITRO!' : 'SHIFT = NITRO', W - 166, H - 22);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(W - 166, H - 16, 140, 6);
  ctx.fillStyle = Race.nitroActive ? pal.nitroHot : pal.nitro;
  ctx.fillRect(W - 166, H - 16, 140 * (Race.nitro / CFG.nitroMax), 6);

  // Position + lap + clock, top left.
  panel(14, 14, 190, 78, 0.6);
  ctx.textAlign = 'left';
  ctx.fillStyle = pal.accent;
  ctx.font = 'bold 26px Arial';
  var posTxt = Race.playerFinished ? Race.results.pos : Race.position;
  ctx.fillText(ordinal(posTxt || 8), 28, 44);
  ctx.fillStyle = pal.textMain;
  ctx.font = 'bold 15px Arial';
  ctx.fillText('of 8', 92, 44);
  ctx.fillStyle = pal.textFaint;
  ctx.font = '13px Arial';
  ctx.fillText('LAP ' + Math.min(Race.lap, CFG.totalLaps) + ' / ' + CFG.totalLaps, 28, 68);
  ctx.fillText('TIME  ' + fmtShort(Race.raceTime), 28, 86);

  // Lap times so far.
  if (Race.lapTimes.length > 0 || Race.bestLap) {
    panel(14, 100, 190, 20 + Race.lapTimes.length * 18 + (Race.bestLap ? 18 : 0), 0.45);
    ctx.fillStyle = pal.textFaint;
    ctx.font = '12px Arial';
    var yy = 118;
    Race.lapTimes.forEach(function (t, i) {
      ctx.fillText('Lap ' + (i + 1) + '   ' + fmtTime(t), 28, yy);
      yy += 18;
    });
    if (Race.bestLap) {
      ctx.fillStyle = pal.good;
      ctx.fillText('Best   ' + fmtTime(Race.bestLap), 28, yy);
    }
  }

  // Standings, top right.
  panel(W - 178, 14, 164, 22 + 8 * 19, 0.5);
  ctx.fillStyle = pal.accent;
  ctx.font = 'bold 12px Arial';
  ctx.fillText('STANDINGS', W - 164, 30);
  ctx.font = '12px Arial';
  var yy2 = 50;
  Race.standings.forEach(function (s, i) {
    if (s.isPlayer) {
      ctx.fillStyle = '#14213d';
      ctx.fillRect(W - 172, yy2 - 13, 152, 17);
      ctx.fillStyle = pal.accentSoft;
    } else {
      ctx.fillStyle = pal.textDim;
    }
    ctx.fillText((i + 1) + '.  ' + s.name + (s.finished ? '  ✓' : ''), W - 166, yy2);
    yy2 += 19;
  });

  // Race progress bar, bottom centre, with a dot per car.
  var barW = 320, barX = (W - barW) / 2, barY = H - 18;
  ctx.fillStyle = pal.hudPanel;
  ctx.beginPath();
  ctx.roundRect(barX - 8, barY - 8, barW + 16, 18, 9);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(barX, barY - 2, barW, 4);
  var all = [{ lap: Race.lap, z: Race.playerZ, isPlayer: true }].concat(
    Race.rivals.map(function (o) { return { lap: o.lap, z: o.z, isPlayer: false }; }));
  all.forEach(function (c) {
    var prog = clamp(((c.lap - 1) * TRACK_LEN + c.z) / (CFG.totalLaps * TRACK_LEN), 0, 1);
    ctx.fillStyle = c.isPlayer ? '#2e86ff' : '#e74c3c';
    ctx.beginPath();
    ctx.arc(barX + prog * barW, barY, c.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (c.isPlayer) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  drawMinimap();

  // Flash messages: LAP 2, GO!, off-road warning.
  if (Race.flashT > 0) {
    ctx.globalAlpha = Math.min(1, Race.flashT);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accentSoft;
    ctx.font = 'bold 44px Arial';
    ctx.fillText(Race.flashMsg, W / 2, H * 0.3);
    ctx.globalAlpha = 1;
  }
  if (Race.goFlash > 0) {
    ctx.globalAlpha = Race.goFlash;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.good;
    ctx.font = 'bold 64px Arial';
    ctx.fillText('GO!', W / 2, H * 0.3);
    ctx.globalAlpha = 1;
  }
  if (Race.offroad && Race.state === 'race') {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,80,80,0.9)';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('OFF ROAD — SLOWING DOWN', W / 2, H - 40);
  }
}

function drawCountdown() {
  var pal = CFG.palette;
  ctx.fillStyle = 'rgba(8,12,24,0.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  var step = Math.ceil(Race.countdown);
  ctx.fillStyle = pal.textMain;
  ctx.font = 'bold 110px Arial';
  ctx.fillText(step > 0 ? step : 'GO!', W / 2, H * 0.45);
  ctx.font = '20px Arial';
  ctx.fillStyle = pal.textDim;
  ctx.fillText('Get ready — ' + Race.diffs[Race.difficulty].name + ' — 3 laps, 7 rivals', W / 2, H * 0.45 + 44);
  ctx.font = 'bold 16px Arial';
  ctx.fillStyle = pal.accentSoft;
  ctx.fillText('Hold UP to launch!', W / 2, H * 0.45 + 76);
}

function drawPaused() {
  ctx.fillStyle = 'rgba(8,12,24,0.65)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px Arial';
  ctx.fillText('PAUSED', W / 2, H * 0.42);
  ctx.font = '18px Arial';
  ctx.fillStyle = '#c7d3e8';
  ctx.fillText('P — resume    R — restart    M — sound ' + (AudioSys.enabled ? 'on' : 'off'), W / 2, H * 0.42 + 40);
}

function drawTitle() {
  var pal = CFG.palette;
  drawSky();
  ctx.fillStyle = pal.grassDark;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
  ctx.fillStyle = pal.roadLight;
  ctx.beginPath();
  ctx.moveTo(W * 0.32, H);
  ctx.lineTo(W * 0.46, H * 0.55);
  ctx.lineTo(W * 0.54, H * 0.55);
  ctx.lineTo(W * 0.68, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.lane;
  ctx.beginPath();
  ctx.moveTo(W * 0.495, H);
  ctx.lineTo(W * 0.498, H * 0.55);
  ctx.lineTo(W * 0.502, H * 0.55);
  ctx.lineTo(W * 0.505, H);
  ctx.closePath();
  ctx.fill();
  drawCarShape(W / 2, H * 0.78, 190, 118, PLAYER_COLOR, false, false);
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,12,24,0.45)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 330, 42, 660, 132, 16);
  ctx.fill();
  ctx.fillStyle = pal.accentSoft;
  ctx.font = 'bold 64px Arial';
  ctx.fillText('VELOCITY RUSH', W / 2, 104);
  ctx.fillStyle = pal.textMain;
  ctx.font = '20px Arial';
  ctx.fillText('3 laps. 7 rivals. One champion. No brakes on glory.', W / 2, 142);
  ctx.font = 'bold 15px Arial';
  ctx.fillStyle = pal.textFaint;
  ctx.fillText('DIFFICULTY  —  use UP / DOWN to choose', W / 2, 218);
  for (var i = 0; i < 3; i++) {
    var bx = W / 2 - 300 + i * 205, by = 236, bw = 195, bh = 64;
    var sel = i === Race.difficulty;
    ctx.fillStyle = sel ? pal.accent : 'rgba(8,12,24,0.6)';
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    if (sel) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = sel ? '#14213d' : '#fff';
    ctx.font = 'bold 19px Arial';
    ctx.fillText(Race.diffs[i].name, bx + bw / 2, by + 28);
    ctx.fillStyle = sel ? '#14213d' : '#c7d3e8';
    ctx.font = '11px Arial';
    ctx.fillText(Race.diffs[i].label, bx + bw / 2, by + 48);
  }
  if (Math.floor(performance.now() / 500) % 2 === 0) {
    ctx.fillStyle = pal.good;
    ctx.font = 'bold 26px Arial';
    ctx.fillText('PRESS ENTER TO RACE', W / 2, 348);
  }
  ctx.fillStyle = '#dbe4f2';
  ctx.font = '15px Arial';
  ctx.fillText('Steer  ← → / A D      Accelerate  ↑ / W      Brake  ↓ / S      Nitro  SHIFT / SPACE', W / 2, 392);
  ctx.fillText('Stay on the road — grass slows you down. Bump rivals to pass. Nitro refills every lap.', W / 2, 416);
  if (Race.bestEver) {
    ctx.fillStyle = pal.accentSoft;
    ctx.font = 'bold 15px Arial';
    ctx.fillText('BEST: ' + fmtTime(Race.bestEver.time) + '  ·  ' + ordinal(Race.bestEver.pos) +
      ' place  ·  ' + Race.bestEver.diff + '  ·  ' + Race.bestEver.date, W / 2, 452);
  }
  ctx.fillStyle = '#8fa3c8';
  ctx.font = '12px Arial';
  ctx.fillText('Plays fully offline — no downloads, no accounts, no ads.', W / 2, H - 24);
}

function drawResults() {
  var pal = CFG.palette;
  ctx.fillStyle = 'rgba(8,12,24,0.72)';
  ctx.fillRect(0, 0, W, H);
  var r = Race.results;
  ctx.textAlign = 'center';
  ctx.fillStyle = r.pos === 1 ? pal.accentSoft : '#fff';
  ctx.font = 'bold 56px Arial';
  ctx.fillText(r.pos === 1 ? '🏆 YOU WIN!' : 'FINISH — ' + ordinal(r.pos) + ' PLACE', W / 2, 92);
  if (r.isBest) {
    ctx.fillStyle = pal.good;
    ctx.font = 'bold 18px Arial';
    ctx.fillText('★ NEW PERSONAL BEST ★', W / 2, 122);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Arial';
  ctx.fillText('Total time  ' + fmtTime(r.totalTime) + '    ·    Best lap  ' + fmtTime(r.bestLap), W / 2, 156);
  var tx = W / 2 - 210, ty = 190, rowH = 30;
  ctx.textAlign = 'left';
  r.rows.forEach(function (row, i) {
    var y = ty + i * rowH;
    if (row.isPlayer) {
      ctx.fillStyle = 'rgba(255,176,58,0.9)';
      ctx.beginPath();
      ctx.roundRect(tx - 12, y - 21, 444, 27, 7);
      ctx.fill();
      ctx.fillStyle = '#14213d';
    } else {
      ctx.fillStyle = '#dbe4f2';
    }
    ctx.font = 'bold 16px Arial';
    ctx.fillText(row.pos + '.', tx, y);
    ctx.fillText(row.name + (row.isPlayer ? '  (YOU)' : ''), tx + 46, y);
    ctx.textAlign = 'right';
    ctx.fillText(row.time != null ? fmtTime(row.time) : 'DNF', tx + 420, y);
    ctx.textAlign = 'left';
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.textFaint;
  ctx.font = '15px Arial';
  ctx.fillText('Laps:  ' + r.lapTimes.map(fmtTime).join('   ·   '), W / 2, ty + 8 * rowH + 14);
  if (Math.floor(performance.now() / 500) % 2 === 0) {
    ctx.fillStyle = pal.good;
    ctx.font = 'bold 22px Arial';
    ctx.fillText('ENTER — back to menu      R — race again', W / 2, ty + 8 * rowH + 52);
  }
}
