var T = require('./theme');

/* 圆角矩形路径 */
function roundRect(ctx, x, y, w, h, r) {
  if (r > Math.min(w, h) / 2) r = Math.min(w, h) / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

/* 填充圆角矩形 */
function fillRR(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

/* 描边圆角矩形 */
function strokeRR(ctx, x, y, w, h, r, color, lw) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lw || 1;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

/* 绘制文字 */
function text(ctx, str, x, y, opts) {
  opts = opts || {};
  var size = opts.size || 14;
  var weight = opts.weight || '400';
  ctx.font = weight + ' ' + size + 'px sans-serif';
  ctx.fillStyle = opts.color || T.text;
  ctx.textAlign = opts.align || 'left';
  ctx.textBaseline = opts.baseline || 'middle';
  ctx.fillText(str, x, y);
}

/* 碰撞检测 */
function hit(x, y, bx, by, bw, bh) {
  return x >= bx && x <= bx + bw && y >= by && y <= by + bh;
}

/* 线性渐变 */
function grad(ctx, x1, y1, x2, y2, c1, c2) {
  var g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

/* 径向渐变 */
function radGrad(ctx, cx, cy, r, c1, c2) {
  var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  return g;
}

module.exports = {
  roundRect: roundRect,
  fillRR: fillRR,
  strokeRR: strokeRR,
  text: text,
  hit: hit,
  grad: grad,
  radGrad: radGrad
};
