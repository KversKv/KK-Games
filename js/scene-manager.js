var T = require('./theme');

function SceneManager(canvas, ctx, W, H) {
  this.canvas = canvas;
  this.ctx = ctx;
  this.W = W;
  this.H = H;
  this.stack = [];
  this._bindTouch();
  this._tick();
}

SceneManager.prototype.push = function(scene) {
  this.stack.push(scene);
  scene.manager = this;
  scene.W = this.W;
  scene.H = this.H;
  if (scene.onEnter) scene.onEnter();
};

SceneManager.prototype.pop = function() {
  var s = this.stack.pop();
  if (s && s.onExit) s.onExit();
};

SceneManager.prototype.replace = function(scene) {
  this.pop();
  this.push(scene);
};

SceneManager.prototype.current = function() {
  return this.stack.length ? this.stack[this.stack.length - 1] : null;
};

SceneManager.prototype._bindTouch = function() {
  var self = this;
  wx.onTouchStart(function(e) {
    var t = e.touches[0];
    var s = self.current();
    if (s && s.onTouch) s.onTouch('start', t.clientX, t.clientY);
  });
  wx.onTouchMove(function(e) {
    var t = e.touches[0];
    var s = self.current();
    if (s && s.onTouch) s.onTouch('move', t.clientX, t.clientY);
  });
  wx.onTouchEnd(function(e) {
    var t = e.changedTouches[0];
    var s = self.current();
    if (s && s.onTouch) s.onTouch('end', t.clientX, t.clientY);
  });
};

SceneManager.prototype._tick = function() {
  var ctx = this.ctx;
  var scene = this.current();

  ctx.save();
  ctx.setTransform(this._dpr, 0, 0, this._dpr, 0, 0);
  ctx.clearRect(0, 0, this.W, this.H);

  if (scene && scene.render) {
    scene.render(ctx);
  }

  ctx.restore();

  var self = this;
  requestAnimationFrame(function() { self._tick(); });
};

SceneManager.prototype.setDPR = function(dpr) {
  this._dpr = dpr;
};

module.exports = SceneManager;
