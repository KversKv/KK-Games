var T = require('../theme');
var U = require('../ui');

var DIFF = {
  easy:   { r: 10, c: 10, m: 10 },
  medium: { r: 16, c: 16, m: 40 },
  hard:   { r: 16, c: 30, m: 99 },
  expert: { r: 30, c: 30, m: 199 },
  hell:   { r: 30, c: 30, m: 249 }
};

var DIFF_LABELS = [
  { key: 'easy',   label: '简单' },
  { key: 'medium', label: '一般' },
  { key: 'hard',   label: '困难' },
  { key: 'expert', label: '专家' },
  { key: 'hell',   label: '地狱' }
];

function MinesweeperScene() {
  this.diff = 'easy';
  this.mode = 'dig';
}

/* ==================== 生命周期 ==================== */
MinesweeperScene.prototype.onEnter = function() {
  this._stopped = false;
  this._initLayout();
  this._newGame();
};

MinesweeperScene.prototype.onExit = function() {
  this._stopped = true;
  if (this.ti) { clearInterval(this.ti); this.ti = null; }
};

/* ==================== 布局 ==================== */
MinesweeperScene.prototype._initLayout = function() {
  var safeTop = this.manager ? this.manager.safeTop : 20;
  var W = this.W, H = this.H, pad = 20;

  var headY = safeTop + 8;

  this.btnBack  = { x: pad, y: headY, w: 38, h: 38 };
  this.titleCY  = headY + 19;

  var dbw = (W - pad * 2 - 4 * 6) / 5;
  this.diffBtns = [];
  for (var i = 0; i < DIFF_LABELS.length; i++) {
    this.diffBtns.push({
      key: DIFF_LABELS[i].key,
      label: DIFF_LABELS[i].label,
      x: pad + i * (dbw + 6),
      y: headY + 56,
      w: dbw,
      h: 36
    });
  }

  this.statusY = headY + 106;
  this.statusH = 36;
  this.faceBtn = { x: W / 2 - 18, y: this.statusY, w: 36, h: this.statusH };
  this.gridBaseY = this.statusY + this.statusH + 14;

  /* 底部右侧模式切换 */
  var mbW = 54, mbH = 54, mbGap = 10;
  this.modeBtnY = H - 84;
  this.btnDig  = { x: W - pad - mbW - mbGap - mbW, y: this.modeBtnY, w: mbW, h: mbH };
  this.btnFlag = { x: W - pad - mbW,               y: this.modeBtnY, w: mbW, h: mbH };
};

MinesweeperScene.prototype._calcGrid = function() {
  var d = DIFF[this.diff];
  this.rows = d.r; this.cols = d.c; this.mc = d.m;

  var gap = 2;
  var maxW = this.W - 40;
  var maxH = this.modeBtnY - this.gridBaseY - 12;
  var sw = Math.floor((maxW - (this.cols - 1) * gap) / this.cols);
  var sh = Math.floor((maxH - (this.rows - 1) * gap) / this.rows);
  this.cellSz = Math.max(14, Math.min(sw, sh, 36));

  var gw = this.cols * this.cellSz + (this.cols - 1) * gap;
  this.gridX = (this.W - gw) / 2;
  this.gridW = gw;
  this.gridH = this.rows * this.cellSz + (this.rows - 1) * gap;
};

/* ==================== 游戏逻辑 ==================== */
MinesweeperScene.prototype._newGame = function() {
  this._calcGrid();
  this.board = [];
  this.state = 'idle';
  this.rev = 0; this.flagCnt = 0; this.timer = 0;
  this.showOv = false; this.ovWon = false;
  if (this.ti) { clearInterval(this.ti); this.ti = null; }
  for (var r = 0; r < this.rows; r++) {
    this.board[r] = [];
    for (var c = 0; c < this.cols; c++) {
      this.board[r][c] = { m: false, rv: false, f: false, a: 0, h: false };
    }
  }
};

MinesweeperScene.prototype._placeMines = function(sr, sc) {
  var p = 0, att = 0;
  while (p < this.mc && att++ < 99999) {
    var r = Math.random() * this.rows | 0;
    var c = Math.random() * this.cols | 0;
    if (Math.abs(r - sr) <= 1 && Math.abs(c - sc) <= 1) continue;
    if (this.board[r][c].m) continue;
    this.board[r][c].m = true; p++;
  }
  for (var r = 0; r < this.rows; r++)
    for (var c = 0; c < this.cols; c++) {
      if (this.board[r][c].m) continue;
      var n = 0, nb = this._nbr(r, c);
      for (var i = 0; i < nb.length; i++) if (this.board[nb[i][0]][nb[i][1]].m) n++;
      this.board[r][c].a = n;
    }
};

MinesweeperScene.prototype._nbr = function(r, c) {
  var n = [];
  for (var dr = -1; dr <= 1; dr++)
    for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols) n.push([nr, nc]);
    }
  return n;
};

MinesweeperScene.prototype._dig = function(r, c) {
  var cell = this.board[r][c];
  if (cell.rv || cell.f) return;
  if (this.state === 'idle') {
    this.state = 'playing';
    this._placeMines(r, c);
    this.timer = 0;
    var self = this;
    this.ti = setInterval(function() { self.timer++; }, 1000);
  }
  if (cell.m) { cell.rv = true; cell.h = true; this._lose(); return; }
  this._flood(r, c);
  if (this.rev === this.rows * this.cols - this.mc) this._win();
};

MinesweeperScene.prototype._flood = function(r, c) {
  var cell = this.board[r][c];
  if (cell.rv || cell.f || cell.m) return;
  cell.rv = true; this.rev++;
  if (cell.a === 0) {
    var nb = this._nbr(r, c);
    for (var i = 0; i < nb.length; i++) this._flood(nb[i][0], nb[i][1]);
  }
};

MinesweeperScene.prototype._chord = function(r, c) {
  var cell = this.board[r][c];
  if (!cell.rv || cell.a <= 0) return;
  var nb = this._nbr(r, c);
  var flags = 0;
  for (var i = 0; i < nb.length; i++) if (this.board[nb[i][0]][nb[i][1]].f) flags++;
  if (flags !== cell.a) return;
  var hitMine = false;
  for (var i = 0; i < nb.length; i++) {
    var n = this.board[nb[i][0]][nb[i][1]];
    if (n.rv || n.f) continue;
    if (n.m) { n.rv = true; n.h = true; hitMine = true; }
    else this._flood(nb[i][0], nb[i][1]);
  }
  if (hitMine) { this._lose(); return; }
  if (this.rev === this.rows * this.cols - this.mc) this._win();
};

MinesweeperScene.prototype._flag = function(r, c) {
  if (this.state !== 'playing') return;
  var cell = this.board[r][c];
  if (cell.rv) return;
  cell.f = !cell.f;
  this.flagCnt += cell.f ? 1 : -1;
};

MinesweeperScene.prototype._win = function() {
  if (this.ti) { clearInterval(this.ti); this.ti = null; }
  this.state = 'won';
  for (var r = 0; r < this.rows; r++)
    for (var c = 0; c < this.cols; c++)
      if (this.board[r][c].m && !this.board[r][c].f) this.board[r][c].f = true;
  this.flagCnt = this.mc;
  this.showOv = true; this.ovWon = true;
};

MinesweeperScene.prototype._lose = function() {
  if (this.ti) { clearInterval(this.ti); this.ti = null; }
  this.state = 'lost';
  var self = this;
  var queue = [];
  for (var r = 0; r < this.rows; r++)
    for (var c = 0; c < this.cols; c++)
      if (this.board[r][c].m && !this.board[r][c].h) queue.push([r, c]);
  var idx = 0;
  function reveal() {
    if (self._stopped) return;
    if (idx >= queue.length) { self.showOv = true; self.ovWon = false; return; }
    self.board[queue[idx][0]][queue[idx][1]].rv = true;
    idx++;
    setTimeout(reveal, 20);
  }
  reveal();
};

/* ==================== 触摸 ==================== */
MinesweeperScene.prototype.onTouch = function(type, x, y) {
  if (this.showOv) {
    if (type === 'end') {
      if (this.ovBtn && U.hit(x, y, this.ovBtn.x, this.ovBtn.y, this.ovBtn.w, this.ovBtn.h)) {
        this._newGame();
      }
      if (this.backMenuBtn && U.hit(x, y, this.backMenuBtn.x, this.backMenuBtn.y, this.backMenuBtn.w, this.backMenuBtn.h)) {
        this.manager.pop();
      }
    }
    return;
  }

  if (type === 'start') {
    this.ts = { x: x, y: y };
    this.lpFired = false;
    if (this.lt) clearTimeout(this.lt);
    var self = this;
    this.lt = setTimeout(function() {
      self.lpFired = true;
      self._cellAction(x, y, true);
    }, 450);
    return;
  }

  if (type === 'move') {
    if (this.ts && (Math.abs(x - this.ts.x) > 10 || Math.abs(y - this.ts.y) > 10)) {
      if (this.lt) { clearTimeout(this.lt); this.lt = null; }
    }
    return;
  }

  if (type === 'end') {
    if (this.lt) { clearTimeout(this.lt); this.lt = null; }
    if (this.lpFired) return;

    if (U.hit(x, y, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h)) {
      this.manager.pop(); return;
    }

    if (U.hit(x, y, this.btnDig.x, this.btnDig.y, this.btnDig.w, this.btnDig.h)) {
      this.mode = 'dig'; return;
    }
    if (U.hit(x, y, this.btnFlag.x, this.btnFlag.y, this.btnFlag.w, this.btnFlag.h)) {
      this.mode = 'flag'; return;
    }

    for (var i = 0; i < this.diffBtns.length; i++) {
      var b = this.diffBtns[i];
      if (U.hit(x, y, b.x, b.y, b.w, b.h)) {
        this.diff = b.key; this._newGame(); return;
      }
    }

    if (U.hit(x, y, this.faceBtn.x, this.faceBtn.y, this.faceBtn.w, this.faceBtn.h)) {
      this._newGame(); return;
    }

    this._cellAction(x, y, false);
  }
};

/* 标旗模式下点击数字也触发 chord */
MinesweeperScene.prototype._cellAction = function(x, y, longPress) {
  var cell = this._cellAt(x, y);
  if (!cell) return;
  var bc = this.board[cell.r][cell.c];

  if (bc.rv && bc.a > 0) {
    this._chord(cell.r, cell.c);
    return;
  }

  if (longPress || this.mode === 'flag') {
    this._flag(cell.r, cell.c);
  } else {
    this._dig(cell.r, cell.c);
  }
};

MinesweeperScene.prototype._cellAt = function(x, y) {
  var gap = 2;
  var cx = x - this.gridX;
  var cy = y - this.gridBaseY;
  if (cx < 0 || cy < 0) return null;
  var c = Math.floor(cx / (this.cellSz + gap));
  var r = Math.floor(cy / (this.cellSz + gap));
  if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return null;
  if ((cx - c * (this.cellSz + gap)) > this.cellSz) return null;
  if ((cy - r * (this.cellSz + gap)) > this.cellSz) return null;
  return { r: r, c: c };
};

/* ==================== 渲染 ==================== */
MinesweeperScene.prototype.render = function(ctx) {
  var W = this.W, H = this.H;

  ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.15, 0, W * 0.5, 'rgba(232,185,49,0.05)', 'rgba(232,185,49,0)');
  ctx.fillRect(0, 0, W, H);

  this._renderHeader(ctx);
  this._renderDiff(ctx);
  this._renderStatus(ctx);
  this._renderGrid(ctx);
  this._renderModeToggle(ctx);
  if (this.showOv) this._renderOv(ctx);

  U.text(ctx, '长按标旗 · 点击数字可展开', W / 2, H - 20, { size: 11, color: T.muted, align: 'center' });
};

MinesweeperScene.prototype._renderHeader = function(ctx) {
  U.fillRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, T.s2);
  U.strokeRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '←', this.btnBack.x + 19, this.btnBack.y + 19, { size: 16, align: 'center' });
  U.text(ctx, '扫雷', this.W / 2, this.titleCY, { size: 18, weight: '700', align: 'center' });
};

MinesweeperScene.prototype._renderDiff = function(ctx) {
  for (var i = 0; i < this.diffBtns.length; i++) {
    var b = this.diffBtns[i];
    var on = b.key === this.diff;
    if (on) {
      U.fillRR(ctx, b.x, b.y, b.w, b.h, 6, T.accentDim);
      U.strokeRR(ctx, b.x, b.y, b.w, b.h, 6, 'rgba(232,185,49,0.35)', 1);
    } else {
      U.fillRR(ctx, b.x, b.y, b.w, b.h, 6, T.s2);
    }
    U.text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, { size: 10, align: 'center', color: on ? T.accent : T.muted });
  }
};

MinesweeperScene.prototype._renderStatus = function(ctx) {
  var sy = this.statusY, sh = this.statusH, W = this.W;
  U.fillRR(ctx, 20, sy, W - 40, sh, 6, T.s1);
  U.strokeRR(ctx, 20, sy, W - 40, sh, 6, 'rgba(255,255,255,0.05)', 1);

  var mc = Math.max(0, this.mc - this.flagCnt);
  U.text(ctx, String(mc + 1000).slice(1), 36, sy + sh / 2, { size: 20, weight: '500', color: T.accent });

  var face = '😊';
  if (this.state === 'won') face = '😎';
  else if (this.state === 'lost') face = '💀';
  U.text(ctx, face, W / 2, sy + sh / 2, { size: 24, align: 'center' });

  U.text(ctx, String(this.timer + 1000).slice(1), W - 36, sy + sh / 2, { size: 20, weight: '500', color: T.accent, align: 'right' });
};

MinesweeperScene.prototype._renderGrid = function(ctx) {
  var sz = this.cellSz, gap = 2;
  var ox = this.gridX, oy = this.gridBaseY;

  U.fillRR(ctx, ox - 10, oy - 10, this.gridW + 20, this.gridH + 20, 12, T.s1);
  U.strokeRR(ctx, ox - 10, oy - 10, this.gridW + 20, this.gridH + 20, 12, 'rgba(255,255,255,0.05)', 1);

  for (var r = 0; r < this.rows; r++) {
    for (var c = 0; c < this.cols; c++) {
      var x = ox + c * (sz + gap);
      var y = oy + r * (sz + gap);
      var cell = this.board[r][c];

      if (cell.rv) {
        U.fillRR(ctx, x, y, sz, sz, 3, 'rgba(255,255,255,0.025)');
        if (cell.m) {
          U.fillRR(ctx, x, y, sz, sz, 3, cell.h ? 'rgba(239,68,68,0.45)' : 'rgba(239,68,68,0.18)');
          U.text(ctx, '💣', x + sz / 2, y + sz / 2, { size: sz * 0.45, align: 'center' });
        } else if (cell.a > 0) {
          U.text(ctx, String(cell.a), x + sz / 2, y + sz / 2, {
            size: sz * 0.44, weight: '500', align: 'center', color: T.nums[cell.a - 1]
          });
        }
      } else if (cell.f) {
        var fg = U.grad(ctx, x, y, x + sz, y + sz, T.s3, '#1c1c2a');
        U.fillRR(ctx, x, y, sz, sz, 3, fg);
        U.text(ctx, '⛳', x + sz / 2, y + sz / 2, { size: sz * 0.4, align: 'center' });
      } else {
        var hg = U.grad(ctx, x, y, x + sz, y + sz, T.s3, '#1c1c2a');
        U.fillRR(ctx, x, y, sz, sz, 3, hg);
      }
    }
  }
};

/* 底部右侧模式切换 */
MinesweeperScene.prototype._renderModeToggle = function(ctx) {
  var dw = this.btnDig.w, dh = this.btnDig.h;

  var dx = this.btnDig.x, dy = this.btnDig.y;
  var digOn = this.mode === 'dig';
  U.fillRR(ctx, dx, dy, dw, dh, 14, digOn ? T.accent : T.s2);
  if (!digOn) U.strokeRR(ctx, dx, dy, dw, dh, 14, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '⛏', dx + dw / 2, dy + dh / 2, { size: 24, align: 'center', color: digOn ? '#000' : T.muted });

  var fx = this.btnFlag.x, fy = this.btnFlag.y;
  var flagOn = this.mode === 'flag';
  U.fillRR(ctx, fx, fy, dw, dh, 14, flagOn ? T.accent : T.s2);
  if (!flagOn) U.strokeRR(ctx, fx, fy, dw, dh, 14, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '⛳', fx + dw / 2, fy + dh / 2, { size: 24, align: 'center', color: flagOn ? '#000' : T.muted });
};

/* 结算覆盖层（含返回主菜单） */
MinesweeperScene.prototype._renderOv = function(ctx) {
  var ox = this.gridX - 10;
  var oy = this.gridBaseY - 10;
  var ow = this.gridW + 20;
  var oh = this.gridH + 20;

  ctx.fillStyle = 'rgba(8,8,13,0.88)';
  U.roundRect(ctx, ox, oy, ow, oh, 12);
  ctx.fill();

  var cy = oy + oh / 2;
  var W = this.W;

  U.text(ctx, this.ovWon ? '🎉' : '💥', W / 2, cy - 52, { size: 46, align: 'center' });
  U.text(ctx, this.ovWon ? '恭喜获胜！' : '踩到地雷了', W / 2, cy - 6, { size: 22, weight: '700', align: 'center' });
  var sub = '用时 ' + this.timer + ' 秒 · ' + (this.ovWon ? '完美扫雷' : '再接再厉');
  U.text(ctx, sub, W / 2, cy + 20, { size: 12, color: T.muted, align: 'center' });

  var bw = 130, bh = 42;
  var bx = W / 2 - bw / 2;
  var by = cy + 44;
  U.fillRR(ctx, bx, by, bw, bh, 6, T.accent);
  U.text(ctx, '再来一局', W / 2, by + bh / 2, { size: 13, weight: '500', color: '#000', align: 'center' });
  this.ovBtn = { x: bx, y: by, w: bw, h: bh };

  var linkY = by + bh + 18;
  U.text(ctx, '← 返回主菜单', W / 2, linkY, { size: 12, color: T.muted, align: 'center' });
  this.backMenuBtn = { x: W / 2 - 70, y: linkY - 12, w: 140, h: 24 };
};

module.exports = MinesweeperScene;
