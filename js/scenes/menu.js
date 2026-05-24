var T = require('../theme');
var U = require('../ui');
var MinesweeperScene = require('./minesweeper');

function MenuScene() {}

MenuScene.prototype.onEnter = function() {
  var pad = 20;
  var gap = 12;
  var cardW = (this.W - pad * 2 - gap) / 2;
  var cardH = 164;
  var startY = 110;

  var games = [
    { icon: '💣', title: '扫雷', desc: '经典逻辑，挑战极限', ok: true, ci: 0 },
    { icon: '🔢', title: '2048', desc: '数字合成，策略挑战', ok: false, ci: 1 },
    { icon: '🐍', title: '贪吃蛇', desc: '经典街机，永不过时', ok: false, ci: 2 },
    { icon: '🧩', title: '俄罗斯方块', desc: '方块消除，节奏大师', ok: false, ci: 3 }
  ];

  this.cards = [];
  for (var i = 0; i < games.length; i++) {
    var g = games[i];
    var col = i % 2;
    var row = Math.floor(i / 2);
    this.cards.push({
      icon: g.icon, title: g.title, desc: g.desc,
      available: g.ok, colorIdx: g.ci,
      x: pad + col * (cardW + gap),
      y: startY + row * (cardH + gap),
      w: cardW, h: cardH
    });
  }
};

MenuScene.prototype.onTouch = function(type, x, y) {
  if (type !== 'end') return;
  for (var i = 0; i < this.cards.length; i++) {
    var c = this.cards[i];
    if (c.available && U.hit(x, y, c.x, c.y, c.w, c.h)) {
      this.manager.push(new MinesweeperScene());
      return;
    }
  }
};

MenuScene.prototype.render = function(ctx) {
  var W = this.W, H = this.H;

  /* 背景 */
  ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);

  /* 环境光效 */
  ctx.fillStyle = U.radGrad(ctx, W * 0.15, 0, W * 0.5, 'rgba(232,185,49,0.06)', 'rgba(232,185,49,0)');
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.85, H, W * 0.5, 'rgba(45,212,191,0.04)', 'rgba(45,212,191,0)');
  ctx.fillRect(0, 0, W, H);

  /* 标题 */
  U.text(ctx, '小游戏合集', 20, 50, { size: 28, weight: '800', color: T.accent });
  U.text(ctx, '选择你想玩的游戏', 20, 78, { size: 13, weight: '300', color: T.muted });

  /* 卡片 */
  for (var i = 0; i < this.cards.length; i++) {
    this._drawCard(ctx, this.cards[i]);
  }
};

MenuScene.prototype._drawCard = function(ctx, c) {
  var colors = T.cardGrads[c.colorIdx];
  var g = U.grad(ctx, c.x, c.y, c.x + c.w, c.y + c.h, colors[0], colors[1]);

  ctx.globalAlpha = c.available ? 0.92 : 0.5;
  U.fillRR(ctx, c.x, c.y, c.w, c.h, 12, g);
  ctx.globalAlpha = 1;

  U.strokeRR(ctx, c.x, c.y, c.w, c.h, 12, 'rgba(255,255,255,0.05)', 1);

  U.text(ctx, c.icon, c.x + 16, c.y + 32, { size: 32 });
  U.text(ctx, c.title, c.x + 16, c.y + 66, { size: 17, weight: '700' });
  U.text(ctx, c.desc, c.x + 16, c.y + 86, { size: 11, weight: '300', color: T.muted });

  var bx = c.x + 16, by = c.y + c.h - 34;
  if (c.available) {
    U.fillRR(ctx, bx, by, 94, 22, 11, T.accent);
    U.text(ctx, '开始游戏 →', bx + 47, by + 11, { size: 10, weight: '500', color: '#000', align: 'center' });
  } else {
    U.fillRR(ctx, bx, by, 70, 22, 11, 'rgba(255,255,255,0.07)');
    U.text(ctx, '即将推出', bx + 35, by + 11, { size: 10, weight: '500', color: T.muted, align: 'center' });
  }
};

module.exports = MenuScene;
