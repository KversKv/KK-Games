var T = require('../theme');
var U = require('../ui');

var F = 20;
var OP = { up: 'down', down: 'up', left: 'right', right: 'left' };

function SnakeScene() {}

SnakeScene.prototype.onEnter = function() {
  this.best = 0;
  try { this.best = wx.getStorageSync('best_snake') || 0; } catch (e) {}
  this._initLayout();
  this._initGame();
  this.showOv = true;
};

SnakeScene.prototype.onExit = function() {
  if (this.tickT) { clearInterval(this.tickT); this.tickT = null; }
};

SnakeScene.prototype._initLayout = function() {
  var safeTop = this.manager ? this.manager.safeTop : 20;
  var W = this.W, H = this.H, pad = 20;

  var headY = safeTop + 8;
  this.btnBack = { x: pad, y: headY, w: 38, h: 38 };
  this.titleCY = headY + 19;

  var dpadSz = 52, dpadGap = 6;
  var dpadTotal = dpadSz * 3 + dpadGap * 2;
  var dpadY = H - dpadTotal - 24;
  var dpadX = Math.floor((W - dpadTotal) / 2);
  var dg = dpadSz + dpadGap;

  this.dpad = {
    up:    { x: dpadX + dg,     y: dpadY,          w: dpadSz, h: dpadSz },
    down:  { x: dpadX + dg,     y: dpadY + 2 * dg, w: dpadSz, h: dpadSz },
    left:  { x: dpadX,          y: dpadY + dg,      w: dpadSz, h: dpadSz },
    right: { x: dpadX + 2 * dg, y: dpadY + dg,      w: dpadSz, h: dpadSz }
  };

  this.hintY = dpadY - 20;
  var gridTop = headY + 60;
  var gridBottom = this.hintY - 10;
  var avail = Math.min(W - pad * 2, gridBottom - gridTop);
  this.cellSz = Math.max(10, Math.floor(avail / F));
  this.gridW = this.cellSz * F;
  this.gridX = Math.floor((W - this.gridW) / 2);
  this.gridY = gridTop + Math.floor((gridBottom - gridTop - this.gridW) / 2);
};

SnakeScene.prototype._initGame = function() {
  var mid = Math.floor(F / 2);
  this.snake = [{ r: mid, c: mid + 1 }, { r: mid, c: mid }, { r: mid, c: mid - 1 }];
  this.dir = 'right'; this.nextDir = 'right'; this.score = 0;
  this.speed = 150; this.phase = 'idle'; this.showOv = true;
  this.tickT = null; this.backMenuBtn = null;
  this._spawnFood();
};

SnakeScene.prototype._startGame = function() {
  this.phase = 'playing'; this.showOv = false; this._restartTick();
};

SnakeScene.prototype._restartTick = function() {
  if (this.tickT) clearInterval(this.tickT);
  var self = this;
  this.tickT = setInterval(function() { self._tick(); }, self.speed);
};

SnakeScene.prototype._tick = function() {
  if (this.phase !== 'playing') return;
  this.dir = this.nextDir;
  var h = { r: this.snake[0].r, c: this.snake[0].c };
  var dv = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[this.dir];
  h.r += dv[0]; h.c += dv[1];
  if (h.r < 0 || h.r >= F || h.c < 0 || h.c >= F) { this._die(); return; }
  for (var i = 0; i < this.snake.length; i++) {
    if (this.snake[i].r === h.r && this.snake[i].c === h.c) { this._die(); return; }
  }
  this.snake.unshift(h);
  if (this.food && h.r === this.food.r && h.c === this.food.c) {
    this.score++;
    this.speed = Math.max(60, this.speed - 2);
    if (this.score > this.best) { this.best = this.score; try { wx.setStorageSync('best_snake', this.best); } catch (e) {} }
    this._spawnFood(); this._restartTick();
  } else { this.snake.pop(); }
};

SnakeScene.prototype._spawnFood = function() {
  var occ = {};
  for (var i = 0; i < this.snake.length; i++) occ[this.snake[i].r + ',' + this.snake[i].c] = true;
  var empty = [];
  for (var r = 0; r < F; r++) for (var c = 0; c < F; c++) if (!occ[r + ',' + c]) empty.push({ r: r, c: c });
  this.food = empty.length ? empty[Math.random() * empty.length | 0] : null;
};

SnakeScene.prototype._die = function() {
  if (this.tickT) { clearInterval(this.tickT); this.tickT = null; }
  this.phase = 'dead'; this.showOv = true;
};

SnakeScene.prototype._setDir = function(d) {
  if (this.phase !== 'playing') return;
  if (d !== OP[this.dir]) this.nextDir = d;
};

SnakeScene.prototype.onTouch = function(type, x, y) {
  if (this.showOv) {
    if (type === 'end') {
      if (this.ovBtn && U.hit(x, y, this.ovBtn.x, this.ovBtn.y, this.ovBtn.w, this.ovBtn.h)) {
        if (this.phase === 'idle') this._startGame();
        else { this._initGame(); this._startGame(); }
      } else if (this.backMenuBtn && U.hit(x, y, this.backMenuBtn.x, this.backMenuBtn.y, this.backMenuBtn.w, this.backMenuBtn.h)) {
        this.manager.pop();
      }
    }
    return;
  }
  if (type === 'end' && U.hit(x, y, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h)) {
    this.manager.pop(); return;
  }
  if (type === 'start') {
    this.dpadHit = false;
    for (var key in this.dpad) {
      if (U.hit(x, y, this.dpad[key].x, this.dpad[key].y, this.dpad[key].w, this.dpad[key].h)) {
        this._setDir(key); this.dpadHit = true; return;
      }
    }
    this.swipe = { x: x, y: y }; return;
  }
  if (type === 'end' && !this.dpadHit && this.swipe) {
    var dx = x - this.swipe.x, dy = y - this.swipe.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 30) {
      if (Math.abs(dx) > Math.abs(dy)) this._setDir(dx > 0 ? 'right' : 'left');
      else this._setDir(dy > 0 ? 'down' : 'up');
    }
  }
};

SnakeScene.prototype.render = function(ctx) {
  var W = this.W, H = this.H, cs = this.cellSz;

  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.15, 0, W * 0.5, 'rgba(45,212,191,0.05)', 'rgba(45,212,191,0)');
  ctx.fillRect(0, 0, W, H);

  U.fillRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, T.s2);
  U.strokeRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '←', this.btnBack.x + 19, this.btnBack.y + 19, { size: 16, align: 'center' });
  U.text(ctx, '贪吃蛇', W / 2, this.titleCY, { size: 18, weight: '700', align: 'center' });
  U.text(ctx, '🍎 ' + this.score, W - 20, this.titleCY, { size: 15, weight: '500', color: T.accent, align: 'right' });

  U.fillRR(ctx, this.gridX - 6, this.gridY - 6, this.gridW + 12, this.gridW + 12, 8, T.s1);
  U.strokeRR(ctx, this.gridX - 6, this.gridY - 6, this.gridW + 12, this.gridW + 12, 8, 'rgba(255,255,255,0.04)', 1);

  for (var r = 0; r < F; r++) for (var c = 0; c < F; c++) {
    ctx.fillStyle = 'rgba(255,255,255,0.012)';
    ctx.fillRect(this.gridX + c * cs, this.gridY + r * cs, cs - 1, cs - 1);
  }
  for (var i = this.snake.length - 1; i >= 0; i--) {
    var s = this.snake[i];
    U.fillRR(ctx, this.gridX + s.c * cs, this.gridY + s.r * cs, cs - 1, cs - 1, 3, i === 0 ? T.accent : T.success);
  }
  if (this.food) {
    var fx = this.gridX + this.food.c * cs + 1, fy = this.gridY + this.food.r * cs + 1;
    ctx.fillStyle = T.danger;
    ctx.beginPath();
    ctx.arc(fx + (cs - 3) / 2, fy + (cs - 3) / 2, (cs - 3) / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  var arrows = { up: '↑', down: '↓', left: '←', right: '→' };
  for (var key in this.dpad) {
    var b = this.dpad[key];
    U.fillRR(ctx, b.x, b.y, b.w, b.h, 10, T.s2);
    U.strokeRR(ctx, b.x, b.y, b.w, b.h, 10, 'rgba(255,255,255,0.06)', 1);
    U.text(ctx, arrows[key], b.x + b.w / 2, b.y + b.h / 2, { size: 22, align: 'center' });
  }

  U.text(ctx, '方向键 / 滑动控制方向', W / 2, this.hintY, { size: 11, color: T.muted, align: 'center' });
  if (this.showOv) this._renderOv(ctx);
};

SnakeScene.prototype._renderOv = function(ctx) {
  var W = this.W;
  var gx = this.gridX - 6, gy = this.gridY - 6, gs = this.gridW + 12;
  ctx.fillStyle = 'rgba(8,8,13,0.88)';
  U.roundRect(ctx, gx, gy, gs, gs, 8); ctx.fill();
  var cy = gy + gs / 2;
  var isNew = this.phase === 'idle';
  U.text(ctx, isNew ? '🐍' : '💀', W / 2, cy - 46, { size: 42, align: 'center' });
  U.text(ctx, isNew ? '贪吃蛇' : '游戏结束', W / 2, cy - 6, { size: 20, weight: '700', align: 'center' });
  if (!isNew) U.text(ctx, '得分: ' + this.score + '  最高: ' + this.best, W / 2, cy + 20, { size: 12, color: T.muted, align: 'center' });
  var bw = 130, bh = 40, bx = W / 2 - bw / 2;
  var by = cy + (isNew ? 28 : 44);
  U.fillRR(ctx, bx, by, bw, bh, 6, T.accent);
  U.text(ctx, isNew ? '开始游戏' : '再来一局', W / 2, by + bh / 2, { size: 13, weight: '500', color: '#000', align: 'center' });
  this.ovBtn = { x: bx, y: by, w: bw, h: bh };
  var linkY = by + bh + 18;
  U.text(ctx, '← 返回主菜单', W / 2, linkY, { size: 12, color: T.muted, align: 'center' });
  this.backMenuBtn = { x: W / 2 - 70, y: linkY - 12, w: 140, h: 24 };
};

module.exports = SnakeScene;
