// Werkstatt: Einblendung über dem Spiel (Raster, Auslöser, Bahnen, Takte); verändert nichts am Spiel
const GRID = 50;

/* Gestrichelte senkrechte Linie mit Text oben */
function verticalMark(ctx: CanvasRenderingContext2D, x: number, top: number, text: string) {
  ctx.beginPath();
  ctx.setLineDash([3, 3]);
  ctx.moveTo(x + 0.5, 0);
  ctx.lineTo(x + 0.5, 240);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText(text, x + 2, top);
}

/* Kleine Uhr: Kreis mit Zeiger auf den Anteil im Takt */
function clock(ctx: CanvasRenderingContext2D, x: number, y: number, frame: number, phase: number, period: number) {
  const share = period > 0 ? ((frame + phase) % period) / period : 0;
  const angle = share * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(angle) * 4, y + Math.sin(angle) * 4);
  ctx.stroke();
}

export function drawOverlay(game: Game, mouse: { x: number; y: number } | null) {
  const ctx = game.ctx;
  ctx.save();
  ctx.setTransform(game.dpr, 0, 0, game.dpr, 0, 0);
  ctx.lineWidth = 1;
  ctx.font = "8px monospace";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.setLineDash([]);
  const left = game.cameraX - 50;
  const right = game.cameraX + game.viewWidth + 50;
  const seen = (from: number, to: number) => to >= left && from <= right;

  /* Raster (Bildschirm-Koordinaten für die Beschriftung, Linien in Weltkoordinaten) */
  ctx.strokeStyle = "rgba(255,255,255,.15)";
  ctx.fillStyle = "rgba(255,255,255,.5)";
  const firstX = Math.floor(game.cameraX / GRID) * GRID;
  for (let x = firstX; x <= game.cameraX + game.viewWidth; x += GRID) {
    const sx = Math.round(x - game.cameraX) + 0.5;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, 240);
    ctx.stroke();
    if (x % 100 === 0) ctx.fillText(String(x), sx + 2, 8);
  }
  const firstY = Math.floor(game.cameraY / GRID) * GRID;
  for (let y = firstY; y <= game.cameraY + 240; y += GRID) {
    const sy = Math.round(y - game.cameraY) + 0.5;
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(game.viewWidth, sy);
    ctx.stroke();
    ctx.fillText(String(y), 2, sy - 2);
  }

  /* Welt-Teile */
  ctx.save();
  ctx.translate(-game.cameraX, -game.cameraY);

  for (const floor of game.floors || []) {
    if (!seen(floor.x, floor.x + floor.w)) continue;
    ctx.strokeStyle = "rgba(127,214,107,.8)";
    ctx.fillStyle = "rgba(127,214,107,.8)";
    ctx.strokeRect(floor.x + 0.5, floor.y + 0.5, floor.w, floor.h);
    let text = `${floor.x}–${floor.x + floor.w}`;
    if (floor.y !== 200) text += ` y=${floor.y}`;
    ctx.fillText(text, floor.x + 2, floor.y - 3);
    if (floor.trigger > 0) {
      ctx.beginPath();
      ctx.setLineDash([3, 3]);
      ctx.moveTo(floor.trigger + 0.5, floor.y - 40);
      ctx.lineTo(floor.trigger + 0.5, floor.y + 20);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText("fällt ab " + floor.trigger, floor.trigger + 2, floor.y - 12);
    } else if (floor.trigger === -1) {
      ctx.fillText("bröckelt", floor.x + 2, floor.y - 12);
    }
  }

  ctx.strokeStyle = "rgba(255,79,42,.8)";
  ctx.fillStyle = "rgba(255,79,42,.8)";
  for (const spike of game.spikes || []) {
    if (!(spike.trigger > 0) || !seen(spike.trigger, spike.trigger)) continue;
    verticalMark(ctx, spike.trigger, spike.y - 6, "▼ " + spike.trigger);
  }
  for (const crusher of game.crushers || []) {
    if (!crusher.trigger || !seen(crusher.trigger, crusher.trigger)) continue;
    const text = "▼ " + crusher.trigger + (crusher.back ? " / " + crusher.back : "");
    verticalMark(ctx, crusher.trigger, crusher.y + 20, text);
  }
  for (const saw of game.saws || []) {
    if (saw.trigger === undefined || !seen(saw.trigger, saw.trigger)) continue;
    verticalMark(ctx, saw.trigger, saw.centerY - 30, "⚙ " + saw.trigger + (saw.startFrame === undefined ? "" : " ✓"));
  }

  ctx.strokeStyle = "rgba(126,249,255,.6)";
  ctx.fillStyle = "rgba(126,249,255,.6)";
  const paths: {
    x: number;
    y: number;
    centerX: number;
    centerY: number;
    ampX: number;
    ampY: number;
    period: number;
  }[] = [...(game.saws || []), ...(game.movingPlatforms || [])];
  for (const item of paths) {
    if (!seen(item.centerX - item.ampX, item.centerX + item.ampX)) continue;
    ctx.beginPath();
    if (item.ampX && item.ampY)
      ctx.ellipse(item.centerX, item.centerY, Math.abs(item.ampX), Math.abs(item.ampY), 0, 0, Math.PI * 2);
    else {
      ctx.moveTo(item.centerX - item.ampX, item.centerY - item.ampY);
      ctx.lineTo(item.centerX + item.ampX, item.centerY + item.ampY);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(item.x, item.y, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillText("per " + Math.round(item.period), item.centerX + 4, item.centerY - Math.abs(item.ampY) - 4);
  }

  ctx.strokeStyle = "rgba(255,210,63,.7)";
  for (const foe of game.foes || []) {
    if (foe.dead || !seen(foe.fromX, foe.toX)) continue;
    const y = foe.y + 2;
    ctx.beginPath();
    ctx.moveTo(foe.fromX, y + 0.5);
    ctx.lineTo(foe.toX, y + 0.5);
    ctx.moveTo(foe.fromX + 0.5, y - 3);
    ctx.lineTo(foe.fromX + 0.5, y + 4);
    ctx.moveTo(foe.toX + 0.5, y - 3);
    ctx.lineTo(foe.toX + 0.5, y + 4);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(255,160,60,.8)";
  ctx.fillStyle = "rgba(255,160,60,.8)";
  for (const flame of game.flames || []) {
    if (!seen(flame.x, flame.x)) continue;
    ctx.fillText(`${flame.onTime}/${flame.period}`, flame.x - 6, flame.y - 14);
    clock(ctx, flame.x + 4, flame.y - 24, game.frame, flame.phase, flame.period);
  }
  for (const dropper of game.droppers || []) {
    if (!seen(dropper.x, dropper.x)) continue;
    ctx.fillText(`${dropper.every}/${dropper.phase}`, dropper.x - 6, 20);
    clock(ctx, dropper.x + 4, 30, game.frame, dropper.phase, dropper.every);
  }

  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.fillStyle = "rgba(255,255,255,.8)";
  for (const checkpoint of game.checkpoints || []) {
    if (!seen(checkpoint.x, checkpoint.x)) continue;
    ctx.fillText("CP", checkpoint.x - 4, checkpoint.y - 30);
  }
  const door = game.door;
  if (door) {
    ctx.strokeStyle = "rgba(200,140,255,.8)";
    ctx.fillStyle = "rgba(200,140,255,.8)";
    ctx.strokeRect(door.x + 0.5, door.y - 30 + 0.5, 20, 30);
    ctx.setLineDash([3, 3]);
    for (const hop of door.hops || []) {
      ctx.strokeRect(hop[2] + 0.5, hop[3] - 30 + 0.5, 20, 30);
      ctx.fillText(`${hop[0]} ${hop[1]}`, hop[2], hop[3] - 33);
    }
    ctx.setLineDash([]);
  }

  /* Maus (Weltkoordinaten) */
  if (mouse) {
    ctx.strokeStyle = "rgba(255,255,255,.8)";
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.moveTo(mouse.x - 6, mouse.y + 0.5);
    ctx.lineTo(mouse.x + 7, mouse.y + 0.5);
    ctx.moveTo(mouse.x + 0.5, mouse.y - 6);
    ctx.lineTo(mouse.x + 0.5, mouse.y + 7);
    ctx.stroke();
    ctx.fillText(`${mouse.x}, ${mouse.y}`, mouse.x + 8, mouse.y - 4);
  }

  ctx.restore();
  ctx.restore();
}
