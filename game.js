var SceneManager = require('./js/scene-manager');
var MenuScene = require('./js/scenes/menu');

var sysInfo = wx.getSystemInfoSync();
var DPR = sysInfo.pixelRatio;
var W = sysInfo.windowWidth;
var H = sysInfo.windowHeight;

var canvas = wx.createCanvas();
canvas.width = W * DPR;
canvas.height = H * DPR;

var ctx = canvas.getContext('2d');

var manager = new SceneManager(canvas, ctx, W, H);
manager.setDPR(DPR);
manager.safeTop = sysInfo.statusBarHeight || 20;
manager.push(new MenuScene());
