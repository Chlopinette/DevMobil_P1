import Vector2D from "./Vector2D.js";

export default class Circle {
  constructor({
    pos = new Vector2D({ x: 0, y: 0 }),
    radius = 8,
    fillColor = "#FCE9AB",
    strokeColor = "#DF4C74",
    trailColor = "#FC8A2D",
    trailLength = 14,
    glowColor = null,
    glowBlur = 0,
  } = {}) {
    this.pos = Vector2D.isVector2D(pos) ? pos.clone() : new Vector2D(pos);
    this.radius = radius;
    this.fillColor = fillColor;
    this.strokeColor = strokeColor;
    this.trailColor = trailColor;
    this.trailLength = trailLength;
    this.glowColor = glowColor;
    this.glowBlur = glowBlur;
    this.trail = [];
  }

  recordTrail() {
    const last = this.trail[this.trail.length - 1];
    if (!last || Math.hypot(this.pos.x - last.x, this.pos.y - last.y) >= 1.5) {
      this.trail.push(this.pos.clone());
      if (this.trail.length > this.trailLength) {
        this.trail.shift();
      }
    }
  }

  clearTrail() {
    this.trail = [];
  }

  drawStar(ctx, x, y, r, rotation = -Math.PI / 2) {
    const spikes = 5;
    const outerRadius = r * 1.15;
    const innerRadius = r * 0.52;
    const step = Math.PI / spikes;
    let angle = rotation;

    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * outerRadius, y + Math.sin(angle) * outerRadius);

    for (let i = 0; i < spikes; i++) {
      angle += step;
      ctx.lineTo(x + Math.cos(angle) * innerRadius, y + Math.sin(angle) * innerRadius);
      angle += step;
      ctx.lineTo(x + Math.cos(angle) * outerRadius, y + Math.sin(angle) * outerRadius);
    }

    ctx.closePath();
  }

  drawTrail(ctx) {
    if (this.trail.length === 0) return;

    ctx.save();
    for (let i = 0; i < this.trail.length; i++) {
      const point = this.trail[i];
      const ratio = (i + 1) / this.trail.length;
      ctx.globalAlpha = ratio * 0.55;
      ctx.fillStyle = i % 2 === 0 ? this.trailColor : this.strokeColor;
      this.drawStar(ctx, point.x, point.y, this.radius * (0.28 + 0.52 * ratio));
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    if (this.trail.length > 0) {
      this.drawTrail(ctx);
    }

    ctx.save();
    if (this.glowBlur > 0 && this.glowColor) {
      ctx.shadowColor = this.glowColor;
      ctx.shadowBlur = this.glowBlur;
    }

    this.drawStar(ctx, this.pos.x, this.pos.y, this.radius);
    ctx.fillStyle = this.fillColor;
    ctx.fill();

    if (this.strokeColor) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.strokeColor;
      ctx.stroke();
    }
    ctx.restore();
  }
}