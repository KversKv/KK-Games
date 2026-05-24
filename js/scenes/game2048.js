var T = require('../theme');
var U = require('../ui');

var SIZE = 4;

var TILE_CLR = {
  2:    { bg: '#3a3a48', fg: '#c8c6c2' },
  4:    { bg: '#4a4a58', fg: '#eae8e4' },
  8:    { bg: '#d98c2a', fg: '#000000' },
  16:   { bg: '#d97020', fg: '#ffffff' },
  32:   { bg: '#d95520', fg: '#ffffff' },
  64:   { bg: '#d93b20', fg: '#ffffff' },
  128:  { bg: '#e8c030', fg: '#000000' },
  256:  { bg: '#e8b020', fg: '#000000' },
  512:  { bg: '#e8a010', fg: '#000000' },
  1024: { bg: '#e89000', fg: '#000000' },
  2048: { bg: '#e8b931', fg: '#000000' }
};
var SUPER = { bg: '#ff6b6b', fg: '#ffffff' };

function Game2048Scene() {}

Game2048Scene.prototype.onEnter = function() {
  this.best = 0;
  try { this.best = wx.getStorageSync('best_2048') || 0; } catch (e) {}
  this._initLayout();
  this._newGame();
};

Game2048Scene.prototype._initLayout = function() {
  var safeTop = this.manager ? this.manager.safeTop : 20;
  var W = this.W, H = this.H, pad = 20, gap = 8;

  var headY = safeTop + 8;
  this.btnBack = { x: pad, y: headY, w: 38, h: 38 };
  this.btnNew  = { x: W - pad - 68, y: headY, w: 68, h: 38 };
  this.scoreY  = headY + 54;

  var gridTop = this.scoreY + 52;
  var gridBottom = H - 34;

  var availH = gridBottom - gridTop;
  var availW = W - pad * 2;
  var csH = Math.floor((availH - gap * (SIZE - 1)) / SIZE);
  var csW = Math.floor((availW - gap * (SIZE - 1)) / SIZE);
  this.cellSz = Math.min(csH, csW, 76);
  this.gap = gap;

  var totalW = this.cellSz * SIZE + gap * (SIZE - 1);
  var totalH = totalW;
  this.gridX = Math.floor((W - totalW) / 2);
  this.gridY = gridTop + Math.floor((availH - totalH) / 2);
  this.gridW = totalW;
  this.gridH = totalH;
};

Game2048Scene.prototype._newGame = function() {
  this.grid = [];
  for (var r = 0; r < SIZE; r++) { this.grid[r] = []; for (var c = 0; c < SIZE; c++) this.grid[r][c] = 0; }
  this.score = 0; this.phase = 'play'; this.continued = false;
  this.showOv = false; this.ovBtn1 = null; this.ovBtn2 = null; this.backMenuBtn = null;
  this._addRandom(); this._addRandom();
};

Game2048Scene.prototype._addRandom = function() {
  var empty = [];
  for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (!this.grid[r][c]) empty.push([r, c]);
  if (!empty.length) return;
  var pos = empty[Math.random() * empty.length | 0];
  this.grid[pos[0]][pos[1]] = Math.random() < 0.9 ? 2 : 4;
};

Game2048Scene.prototype._slideRow = function(row) {
  var a = [];
  for (var i = 0; i < row.length; i++) if (row[i]) a.push(row[i]);
  var pts = 0;
  for (var i = 0; i < a.length - 1; i++) {
    if (a[i] === a[i + 1]) { a[i] *= 2; pts += a[i]; a.splice(i + 1, 1); }
  }
  while (a.length < SIZE) a.push(0);
  return { result: a, pts: pts };
};

Game2048Scene.prototype._move = function(dir) {
  if (this.phase !== 'play') return;
  var old = [];
  for (var r = 0; r < SIZE; r++) { old[r] = []; for (var c = 0; c < SIZE; c++) old[r][c] = this.grid[r][c]; }
  var pts = 0;
  if (dir === 'left' || dir === 'right') {
    for (var r = 0; r < SIZE; r++) {
      var row = this.grid[r].slice();
      if (dir === 'right') row.reverse();
      var res = this._slideRow(row);
      if (dir === 'right') res.result.reverse();
      this.grid[r] = res.result; pts += res.pts;
    }
  } else {
    for (var c = 0; c < SIZE; c++) {
      var col = [];
      for (var r = 0; r < SIZE; r++) col.push(this.grid[r][c]);
      if (dir === 'down') col.reverse();
      var res = this._slideRow(col);
      if (dir === 'down') res.result.reverse();
      for (var r = 0; r < SIZE; r++) this.grid[r][c] = res.result[r];
      pts += res.pts;
    }
  }
  var moved = false;
  for (var r = 0; r < SIZE && !moved; r++) for (var c = 0; c < SIZE && !moved; c++) if (this.grid[r][c] !== old[r][c]) moved = true;
  if (!moved) { this.grid = old; return; }
  this.score += pts;
  if (this.score > this.best) { this.best = this.score; try { wx.setStorageSync('best_2048', this.best); } catch (e) {} }
  this._addRandom();
  if (!this.continued) {
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (this.grid[r][c] >= 2048) { this.phase = 'won'; this.showOv = true; return; }
  }
  if (this._checkLose()) { this.phase = 'lost'; this.showOv = true; }
};

Game2048Scene.prototype._checkLose = function() {
  for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
    if (!this.grid[r][c]) return false;
    if (c < SIZE - 1 && this.grid[r][c] === this.grid[r][c + 1]) return false;
    if (r < SIZE - 1 && this.grid[r][c] === this.grid[r + 1][c]) return false;
  }
  return true;
};

Game2048Scene.prototype.onTouch = function(type, x, y) {
  if (this.showOv) {
    if (type === 'end') {
      if (this.ovBtn1 && U.hit(x, y, this.ovBtn1.x, this.ovBtn1.y, this.ovBtn1.w, this.ovBtn1.h)) {
        if (this.phase === 'won') { this.continued = true; this.showOv = false; }
        else this._newGame();
      } else if (this.ovBtn2 && U.hit(x, y, this.ovBtn2.x, this.ovBtn2.y, this.ovBtn2.w, this.ovBtn2.h)) {
        this._newGame();
      } else if (this.backMenuBtn && U.hit(x, y, this.backMenuBtn.x, this.backMenuBtn.y, this.backMenuBtn.w, this.backMenuBtn.h)) {
        this.manager.pop();
      }
    }
    return;
  }
  if (type === 'start') { this.swipe = { x: x, y: y }; return; }
  if (type === 'end') {
    if (U.hit(x, y, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h)) { this.manager.pop(); return; }
    if (U.hit(x, y, this.btnNew.x, this.btnNew.y, this.btnNew.w, this.btnNew.h)) { this._newGame(); return; }
    if (this.swipe) {
      var dx = x - this.swipe.x, dy = y - this.swipe.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= 30) {
        if (Math.abs(dx) > Math.abs(dy)) this._move(dx > 0 ? 'right' : 'left');
        else this._move(dy > 0 ? 'down' : 'up');
      }
    }
  }
};

Game2048Scene.prototype.render = function(ctx) {
  var W = this.W, H = this.H, cs = this.cellSz, g = this.gap;

  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.15, 0, W * 0.5, 'rgba(232,185,49,0.05)', 'rgba(232,185,49,0)');
  ctx.fillRect(0, 0, W, H);

  U.fillRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, T.s2);
  U.strokeRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '←', this.btnBack.x + 19, this.btnBack.y + 19, { size: 16, align: 'center' });
  U.text(ctx, '2048', W / 2, this.btnBack.y + 19, { size: 18, weight: '700', align: 'center' });
  U.fillRR(ctx, this.btnNew.x, this.btnNew.y, this.btnNew.w, this.btnNew.h, 6, T.accent);
  U.text(ctx, '新游戏', this.btnNew.x + 34, this.btnNew.y + 19, { size: 11, weight: '500', color: '#000', align: 'center' });

  var sbW = (W - 50) / 2;
  U.fillRR(ctx, 20, this.scoreY, sbW, 40, 6, T.s1);
  U.strokeRR(ctx, 20, this.scoreY, sbW, 40, 6, 'rgba(255,255,255,0.05)', 1);
  U.text(ctx, '分数', 30, this.scoreY + 14, { size: 10, color: T.muted });
  U.text(ctx, '' + this.score, 30, this.scoreY + 30, { size: 18, weight: '500', color: T.accent });
  var sb2x = 30 + sbW;
  U.fillRR(ctx, sb2x, this.scoreY, sbW, 40, 6, T.s1);
  U.strokeRR(ctx, sb2x, this.scoreY, sbW, 40, 6, 'rgba(255,255,255,0.05)', 1);
  U.text(ctx, '最高', sb2x + 10, this.scoreY + 14, { size: 10, color: T.muted });
  U.text(ctx, '' + this.best, sb2x + 10, this.scoreY + 30, { size: 18, weight: '500', color: T.accent });

  U.fillRR(ctx, this.gridX - 8, this.gridY - 8, this.gridW + 16, this.gridH + 16, 12, T.s1);
  U.strokeRR(ctx, this.gridX - 8, this.gridY - 8, this.gridW + 16, this.gridH + 16, 12, 'rgba(255,255,255,0.04)', 1);

  for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) {
    var cx = this.gridX + c * (cs + g), cy = this.gridY + r * (cs + g);
    var v = this.grid[r][c];
    if (v) {
      var tc = TILE_CLR[v] || SUPER;
      U.fillRR(ctx, cx, cy, cs, cs, 6, tc.bg);
      var fs = v < 100 ? cs * 0.45 : (v < 1000 ? cs * 0.36 : cs * 0.28);
      U.text(ctx, '' + v, cx + cs / 2, cy + cs / 2, { size: fs, weight: '600', color: tc.fg, align: 'center' });
    } else {
      U.fillRR(ctx, cx, cy, cs, cs, 6, T.s3);
    }
  }

  if (this.showOv) this._renderOv(ctx);
  U.text(ctx, '滑动移动方块', W / 2, H - 18, { size: 11, color: T.muted, align: 'center' });
};

Game2048Scene.prototype._renderOv = function(ctx) {
  var W = this.W;
  var gx = this.gridX - 8, gy = this.gridY - 8, gw = this.gridW + 16, gh = this.gridH + 16;
  ctx.fillStyle = 'rgba(8,8,13,0.88)';
  U.roundRect(ctx, gx, gy, gw, gh, 12); ctx.fill();
  var cy = gy + gh / 2;
  var isWin = this.phase === 'won';
  U.text(ctx, isWin ? '🎉' : '😞', W / 2, cy - 46, { size: 42, align: 'center' });
  U.text(ctx, isWin ? '达到 2048！' : '游戏结束', W / 2, cy - 6, { size: 20, weight: '700', align: 'center' });
  var bw = 130, bh = 40, bx = W / 2 - bw / 2;
  if (isWin) {
    var by1 = cy + 28;
    U.fillRR(ctx, bx, by1, bw, bh, 6, T.accent);
    U.text(ctx, '继续挑战', W / 2, by1 + bh / 2, { size: 13, weight: '500', color: '#000', align: 'center' });
    this.ovBtn1 = { x: bx, y: by1, w: bw, h: bh };
    var by2 = by1 + bh + 10;
    U.fillRR(ctx, bx, by2, bw, bh, 6, T.s3);
    U.strokeRR(ctx, bx, by2, bw, bh, 6, 'rgba(255,255,255,0.08)', 1);
    U.text(ctx, '新游戏', W / 2, by2 + bh / 2, { size: 13, weight: '500', color: T.text, align: 'center' });
    this.ovBtn2 = { x: bx, y: by2, w: bw, h: bh };
    var linkY = by2 + bh + 18;
    U.text(ctx, '← 返回主菜单', W / 2, linkY, { size: 12, color: T.muted, align: 'center' });
    this.backMenuBtn = { x: W / 2 - 70, y: linkY - 12, w: 140, h: 24 };
  } else {
    var by1 = cy + 28;
    U.fillRR(ctx, bx, by1, bw, bh, 6, T.accent);
    U.text(ctx, '再来一局', W / 2, by1 + bh / 2, { size: 13, weight: '500', color: '#000', align: 'center' });
    this.ovBtn1 = { x: bx, y: by1, w: bw, h: bh };
    this.ovBtn2 = null;
    var linkY = by1 + bh + 18;
    U.text(ctx, '← 返回主菜单', W / 2, linkY, { size: 12, color: T.muted, align: 'center' });
    this.backMenuBtn = { x: W / 2 - 70, y: linkY - 12, w: 140, h: 24 };
  }
};

module.exports = Game2048Scene;
