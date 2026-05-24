var T = require('../theme');
var U = require('../ui');

var COLS = 10, ROWS = 20;

var SHAPES = {
  I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
  O: [[1,1],[1,1]],
  T: [[0,1,0],[1,1,1],[0,0,0]],
  S: [[0,1,1],[1,1,0],[0,0,0]],
  Z: [[1,1,0],[0,1,1],[0,0,0]],
  J: [[1,0,0],[1,1,1],[0,0,0]],
  L: [[0,0,1],[1,1,1],[0,0,0]]
};
var CLR = { I:'#22d3ee', O:'#facc15', T:'#a78bfa', S:'#4ade80', Z:'#f87171', J:'#60a5fa', L:'#fb923c' };
var LINE_PTS = [0, 100, 300, 500, 800];

function TetrisScene() {}

TetrisScene.prototype.onEnter = function() {
  this.best = 0;
  try { this.best = wx.getStorageSync('best_tetris') || 0; } catch (e) {}
  this._initLayout();
  this._newGame();
  this.showOv = true; this.phase = 'idle';
};

TetrisScene.prototype.onExit = function() {
  if (this.gravT) { clearInterval(this.gravT); this.gravT = null; }
  this._clearRepeat();
};

TetrisScene.prototype._initLayout = function() {
  var safeTop = this.manager ? this.manager.safeTop : 20;
  var W = this.W, H = this.H, pad = 20, gap = 8;

  var headY = safeTop + 8;
  this.btnBack = { x: pad, y: headY, w: 38, h: 38 };
  this.infoY = headY + 52;
  this.infoH = 36;

  var btnH = 52;
  var row2Y = H - 22 - btnH;
  var row1Y = row2Y - gap - btnH;
  var btn3w = Math.floor((W - pad * 2 - gap * 2) / 3);
  var btn2w = Math.floor((W - pad * 2 - gap) / 2);

  this.ctrls = [
    { label: '←',      x: pad,                     y: row1Y, w: btn3w, h: btnH, action: 'left',   rep: true  },
    { label: '↻',      x: pad + btn3w + gap,       y: row1Y, w: btn3w, h: btnH, action: 'rotate', rep: false },
    { label: '→',      x: pad + 2*(btn3w + gap),   y: row1Y, w: btn3w, h: btnH, action: 'right',  rep: true  },
    { label: '↓ 软降', x: pad,                     y: row2Y, w: btn2w, h: btnH, action: 'down',   rep: true  },
    { label: '⤓ 硬降', x: pad + btn2w + gap,       y: row2Y, w: btn2w, h: btnH, action: 'drop',   rep: false }
  ];

  this.hintY = row1Y - 20;
  var fieldTop = this.infoY + this.infoH + 44;
  var fieldBottom = row1Y - 24;
  var availH = fieldBottom - fieldTop;
  var availW = W - pad * 2 - gap - 4 * 18;
  var csH = Math.floor(availH / ROWS);
  var csW = Math.floor(availW / COLS);
  this.cellSz = Math.min(csH, csW, 22);
  var cs = this.cellSz;
  var fieldW = COLS * cs, fieldH = ROWS * cs;
  var previewW = 4 * cs;
  var totalW = fieldW + gap + previewW;

  this.fieldX = Math.floor((W - totalW) / 2);
  this.fieldY = fieldTop + Math.floor((availH - fieldH) / 2);
  this.fieldW = fieldW; this.fieldH = fieldH;
  this.prevX = this.fieldX + fieldW + gap;
  this.prevY = this.fieldY;
};

TetrisScene.prototype._newGame = function() {
  this.board = [];
  for (var r = 0; r < ROWS; r++) { this.board[r] = []; for (var c = 0; c < COLS; c++) this.board[r][c] = 0; }
  this.score = 0; this.level = 1; this.lines = 0; this.phase = 'idle';
  this.bag = []; this.nextType = null; this.cur = null;
  this.showOv = true; this.backMenuBtn = null;
  if (this.gravT) { clearInterval(this.gravT); this.gravT = null; }
  this._clearRepeat();
};

TetrisScene.prototype._startGame = function() {
  this.phase = 'playing'; this.showOv = false;
  this.nextType = this._pickType(); this._spawn(); this._startGravity();
};

TetrisScene.prototype._pickType = function() {
  if (!this.bag.length) {
    this.bag = ['I','O','T','S','Z','J','L'];
    for (var i = this.bag.length - 1; i > 0; i--) { var j = Math.random()*(i+1)|0; var t = this.bag[i]; this.bag[i] = this.bag[j]; this.bag[j] = t; }
  }
  return this.bag.pop();
};

TetrisScene.prototype._spawn = function() {
  var type = this.nextType; this.nextType = this._pickType();
  var shape = SHAPES[type].map(function(r) { return r.slice(); });
  this.cur = { type: type, shape: shape, x: Math.floor((COLS - shape[0].length) / 2), y: 0 };
  if (this._hit(this.cur.shape, this.cur.x, this.cur.y)) this._die();
};

TetrisScene.prototype._die = function() {
  if (this.gravT) { clearInterval(this.gravT); this.gravT = null; }
  this._clearRepeat(); this.phase = 'dead'; this.showOv = true;
  if (this.score > this.best) { this.best = this.score; try { wx.setStorageSync('best_tetris', this.best); } catch (e) {} }
};

TetrisScene.prototype._startGravity = function() {
  if (this.gravT) clearInterval(this.gravT);
  var self = this;
  var spd = Math.max(50, 800 - (this.level - 1) * 70);
  this.gravT = setInterval(function() {
    if (self.phase !== 'playing' || !self.cur) return;
    if (self._tryMove(self.cur.shape, self.cur.x, self.cur.y + 1)) self.cur.y++;
    else self._lock();
  }, spd);
};

TetrisScene.prototype._hit = function(shape, px, py) {
  for (var r = 0; r < shape.length; r++) for (var c = 0; c < shape[r].length; c++)
    if (shape[r][c]) { var x = px+c, y = py+r; if (x<0||x>=COLS||y>=ROWS) return true; if (y>=0&&this.board[y][x]) return true; }
  return false;
};

TetrisScene.prototype._tryMove = function(shape, x, y) { return !this._hit(shape, x, y); };

TetrisScene.prototype._rotCW = function(shape) {
  var n = shape.length, res = [];
  for (var r = 0; r < n; r++) { res[r] = []; for (var c = 0; c < n; c++) res[r][c] = shape[n-1-c][r]; }
  return res;
};

TetrisScene.prototype._tryRotate = function() {
  if (!this.cur || this.cur.type === 'O') return;
  var rot = this._rotCW(this.cur.shape);
  var kicks = [[0,0],[1,0],[-1,0],[0,-1],[2,0],[-2,0]];
  for (var i = 0; i < kicks.length; i++) {
    if (!this._hit(rot, this.cur.x+kicks[i][0], this.cur.y+kicks[i][1])) {
      this.cur.shape = rot; this.cur.x += kicks[i][0]; this.cur.y += kicks[i][1]; return;
    }
  }
};

TetrisScene.prototype._ghostY = function() {
  if (!this.cur) return 0;
  var gy = this.cur.y;
  while (!this._hit(this.cur.shape, this.cur.x, gy + 1)) gy++;
  return gy;
};

TetrisScene.prototype._lock = function() {
  if (!this.cur) return;
  var s = this.cur.shape, px = this.cur.x, py = this.cur.y, tp = this.cur.type;
  for (var r = 0; r < s.length; r++) for (var c = 0; c < s[r].length; c++) if (s[r][c]) {
    if (py+r < 0) { this._die(); return; }
    this.board[py+r][px+c] = tp;
  }
  this._clearLines(); this._spawn();
};

TetrisScene.prototype._clearLines = function() {
  var cl = 0;
  for (var r = ROWS-1; r >= 0; r--) {
    var full = true;
    for (var c = 0; c < COLS; c++) if (!this.board[r][c]) { full = false; break; }
    if (full) { this.board.splice(r,1); var e=[]; for(var c2=0;c2<COLS;c2++)e.push(0); this.board.unshift(e); cl++; r++; }
  }
  if (cl) { this.score += LINE_PTS[Math.min(cl,4)]*this.level; this.lines += cl; this.level = Math.floor(this.lines/10)+1; this._startGravity(); }
};

TetrisScene.prototype._execAction = function(action) {
  if (this.phase !== 'playing' || !this.cur) return;
  switch (action) {
    case 'left':  if(this._tryMove(this.cur.shape,this.cur.x-1,this.cur.y))this.cur.x--; break;
    case 'right': if(this._tryMove(this.cur.shape,this.cur.x+1,this.cur.y))this.cur.x++; break;
    case 'down':  if(this._tryMove(this.cur.shape,this.cur.x,this.cur.y+1)){this.cur.y++;this.score++;} break;
    case 'rotate': this._tryRotate(); break;
    case 'drop':
      var d=0; while(this._tryMove(this.cur.shape,this.cur.x,this.cur.y+1)){this.cur.y++;d++;}
      this.score+=d*2; this._lock(); break;
  }
};

TetrisScene.prototype._clearRepeat = function() {
  this._repBtn = null;
  if (this._repT) { clearInterval(this._repT); this._repT = null; }
};

TetrisScene.prototype._startRepeat = function(action) {
  this._clearRepeat(); this._repBtn = action;
  var self = this;
  this._repT = setInterval(function() { if (self._repBtn === action) self._execAction(action); }, 80);
};

TetrisScene.prototype.onTouch = function(type, x, y) {
  if (this.showOv) {
    if (type === 'end') {
      if (this.ovBtn && U.hit(x, y, this.ovBtn.x, this.ovBtn.y, this.ovBtn.w, this.ovBtn.h)) { this._newGame(); this._startGame(); }
      else if (this.backMenuBtn && U.hit(x, y, this.backMenuBtn.x, this.backMenuBtn.y, this.backMenuBtn.w, this.backMenuBtn.h)) { this.manager.pop(); }
    }
    return;
  }
  if (type === 'end' && U.hit(x, y, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h)) { this.manager.pop(); return; }
  if (type === 'start') {
    for (var i = 0; i < this.ctrls.length; i++) {
      var b = this.ctrls[i];
      if (U.hit(x, y, b.x, b.y, b.w, b.h)) { this._execAction(b.action); if (b.rep) this._startRepeat(b.action); return; }
    }
  }
  if (type === 'end') this._clearRepeat();
};

TetrisScene.prototype.render = function(ctx) {
  var W = this.W, H = this.H, cs = this.cellSz;

  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W*0.85, 0, W*0.5, 'rgba(168,139,250,0.04)', 'rgba(168,139,250,0)');
  ctx.fillRect(0, 0, W, H);

  U.fillRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, T.s2);
  U.strokeRR(ctx, this.btnBack.x, this.btnBack.y, this.btnBack.w, this.btnBack.h, 6, 'rgba(255,255,255,0.06)', 1);
  U.text(ctx, '←', this.btnBack.x+19, this.btnBack.y+19, {size:16,align:'center'});
  U.text(ctx, '俄罗斯方块', W/2, this.btnBack.y+19, {size:18,weight:'700',align:'center'});
  if (this.best) U.text(ctx, '最高 '+this.best, W-20, this.btnBack.y+19, {size:12,color:T.muted,align:'right'});

  var iw = (W-56)/3;
  var lbls = ['分数','等级','行数'], vals = [this.score, this.level, this.lines];
  for (var i = 0; i < 3; i++) {
    var ix = 20 + i*(iw+8);
    U.fillRR(ctx, ix, this.infoY, iw, this.infoH, 6, T.s1);
    U.strokeRR(ctx, ix, this.infoY, iw, this.infoH, 6, 'rgba(255,255,255,0.04)', 1);
    U.text(ctx, lbls[i], ix+8, this.infoY+12, {size:10,color:T.muted});
    U.text(ctx, ''+vals[i], ix+8, this.infoY+28, {size:16,weight:'500',color:T.accent});
  }

  var fx = this.fieldX, fy = this.fieldY;
  U.fillRR(ctx, fx-6, fy-6, this.fieldW+12, this.fieldH+12, 8, T.s1);
  U.strokeRR(ctx, fx-6, fy-6, this.fieldW+12, this.fieldH+12, 8, 'rgba(255,255,255,0.04)', 1);

  for (var r = 0; r <= ROWS; r++) { ctx.fillStyle='rgba(255,255,255,0.015)'; ctx.fillRect(fx,fy+r*cs-0.5,this.fieldW,1); }
  for (var c = 0; c <= COLS; c++) { ctx.fillStyle='rgba(255,255,255,0.015)'; ctx.fillRect(fx+c*cs-0.5,fy,1,this.fieldH); }

  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++)
    if (this.board[r][c]) U.fillRR(ctx, fx+c*cs+1, fy+r*cs+1, cs-2, cs-2, 2, CLR[this.board[r][c]]);

  if (this.phase === 'playing' && this.cur) {
    var gy = this._ghostY();
    for (var r = 0; r < this.cur.shape.length; r++) for (var c = 0; c < this.cur.shape[r].length; c++)
      if (this.cur.shape[r][c] && gy+r>=0) { ctx.strokeStyle='rgba(255,255,255,0.12)'; ctx.lineWidth=1; ctx.strokeRect(fx+(this.cur.x+c)*cs+1.5,fy+(gy+r)*cs+1.5,cs-3,cs-3); }
    for (var r = 0; r < this.cur.shape.length; r++) for (var c = 0; c < this.cur.shape[r].length; c++)
      if (this.cur.shape[r][c] && this.cur.y+r>=0) U.fillRR(ctx, fx+(this.cur.x+c)*cs+1, fy+(this.cur.y+r)*cs+1, cs-2, cs-2, 2, CLR[this.cur.type]);
  }

  U.text(ctx, '下一个', this.prevX+2*cs, this.prevY-12, {size:11,color:T.muted,align:'center'});
  if (this.nextType) {
    var ns = SHAPES[this.nextType], or = Math.floor((4-ns.length)/2), oc = Math.floor((4-ns[0].length)/2);
    for (var r = 0; r < ns.length; r++) for (var c = 0; c < ns[r].length; c++)
      if (ns[r][c]) U.fillRR(ctx, this.prevX+(oc+c)*cs+1, this.prevY+(or+r)*cs+1, cs-2, cs-2, 2, CLR[this.nextType]);
  }

  for (var i = 0; i < this.ctrls.length; i++) {
    var b = this.ctrls[i];
    U.fillRR(ctx, b.x, b.y, b.w, b.h, 6, T.s2);
    U.strokeRR(ctx, b.x, b.y, b.w, b.h, 6, 'rgba(255,255,255,0.06)', 1);
    var fs = (b.action==='down'||b.action==='drop') ? 14 : 18;
    U.text(ctx, b.label, b.x+b.w/2, b.y+b.h/2, {size:fs,align:'center'});
  }

  U.text(ctx, '← → 移动 · ↻ 旋转 · ↓ 软降 · ⤓ 硬降', W/2, this.hintY, {size:10,color:T.muted,align:'center'});
  if (this.showOv) this._renderOv(ctx);
};

TetrisScene.prototype._renderOv = function(ctx) {
  var W = this.W;
  var gx = this.fieldX-6, gy = this.fieldY-6, gw = this.fieldW+12, gh = this.fieldH+12;
  ctx.fillStyle = 'rgba(8,8,13,0.92)';
  U.roundRect(ctx, gx, gy, gw, gh, 8); ctx.fill();
  var cy = gy+gh/2;
  var isNew = this.phase === 'idle';
  U.text(ctx, isNew?'🧩':'💀', W/2, cy-46, {size:42,align:'center'});
  U.text(ctx, isNew?'俄罗斯方块':'游戏结束', W/2, cy-6, {size:20,weight:'700',align:'center'});
  if (!isNew) U.text(ctx, '得分: '+this.score+'  等级: '+this.level+'  行数: '+this.lines, W/2, cy+20, {size:12,color:T.muted,align:'center'});
  var bw=130, bh=40, bx=W/2-bw/2;
  var by = cy+(isNew?28:44);
  U.fillRR(ctx, bx, by, bw, bh, 6, T.accent);
  U.text(ctx, isNew?'开始游戏':'再来一局', W/2, by+bh/2, {size:13,weight:'500',color:'#000',align:'center'});
  this.ovBtn = {x:bx,y:by,w:bw,h:bh};
  var linkY = by+bh+18;
  U.text(ctx, '← 返回主菜单', W/2, linkY, {size:12,color:T.muted,align:'center'});
  this.backMenuBtn = {x:W/2-70,y:linkY-12,w:140,h:24};
};

module.exports = TetrisScene;
