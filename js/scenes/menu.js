var T = require('../theme');
var U = require('../ui');
var MinesweeperScene = require('./minesweeper');
var Game2048Scene = require('./game2048');
var SnakeScene = require('./snake');
var TetrisScene = require('./tetris');

function MenuScene() {}

MenuScene.prototype.onEnter = function() {
  var safeTop = this.manager ? this.manager.safeTop : 20;
  var pad = 20, gap = 12;
  var cardW = (this.W - pad * 2 - gap) / 2;
  var cardH = 164;
  var startY = safeTop + 90;

  this.headTitleY = safeTop + 30;
  this.headSubY = safeTop + 58;

  var games = [
    { icon: '💣', title: '扫雷', desc: '经典逻辑，挑战极限', ci: 0, scene: 'ms' },
    { icon: '🔢', title: '2048', desc: '数字合成，策略挑战', ci: 1, scene: '2048' },
    { icon: '🐍', title: '贪吃蛇', desc: '经典街机，永不过时', ci: 2, scene: 'snake' },
    { icon: '🧩', title: '俄罗斯方块', desc: '方块消除，节奏大师', ci: 3, scene: 'tetris' }
  ];

  this.cards = [];
  for (var i = 0; i < games.length; i++) {
    var g = games[i];
    var col = i % 2, row = Math.floor(i / 2);
    this.cards.push({
      icon: g.icon, title: g.title, desc: g.desc,
      colorIdx: g.ci, scene: g.scene,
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
    if (U.hit(x, y, c.x, c.y, c.w, c.h)) {
      switch (c.scene) {
        case 'ms':     this.manager.push(new MinesweeperScene()); return;
        case '2048':   this.manager.push(new Game2048Scene());    return;
        case 'snake':  this.manager.push(new SnakeScene());       return;
        case 'tetris': this.manager.push(new TetrisScene());      return;
      }
    }
  }
};

MenuScene.prototype.render = function(ctx) {
  var W = this.W, H = this.H;

  ctx.fillStyle = T.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.15, 0, W * 0.5, 'rgba(232,185,49,0.06)', 'rgba(232,185,49,0)');
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = U.radGrad(ctx, W * 0.85, H, W * 0.5, 'rgba(45,212,191,0.04)', 'rgba(45,212,191,0)');
  ctx.fillRect(0, 0, W, H);

  U.text(ctx, '小游戏合集', 20, this.headTitleY, { size: 28, weight: '800', color: T.accent });
  U.text(ctx, '选择你想玩的游戏', 20, this.headSubY, { size: 13, weight: '300', color: T.muted });

  for (var i = 0; i < this.cards.length; i++) this._drawCard(ctx, this.cards[i]);
};

MenuScene.prototype._drawCard = function(ctx, c) {
  var colors = T.cardGrads[c.colorIdx];
  var g = U.grad(ctx, c.x, c.y, c.x + c.w, c.y + c.h, colors[0], colors[1]);

  U.fillRR(ctx, c.x, c.y, c.w, c.h, 12, g);
  U.strokeRR(ctx, c.x, c.y, c.w, c.h, 12, 'rgba(255,255,255,0.05)', 1);

  U.text(ctx, c.icon, c.x + 16, c.y + 32, { size: 32 });
  U.text(ctx, c.title, c.x + 16, c.y + 66, { size: 17, weight: '700' });
  U.text(ctx, c.desc, c.x + 16, c.y + 86, { size: 11, weight: '300', color: T.muted });

  var bx = c.x + 16, by = c.y + c.h - 34;
  U.fillRR(ctx, bx, by, 94, 22, 11, T.accent);
  U.text(ctx, '开始游戏 →', bx + 47, by + 11, { size: 10, weight: '500', color: '#000', align: 'center' });
};

module.exports = MenuScene;
