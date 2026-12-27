'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');

// 只接受本机连接和本机域名，不经由静态托管、局域网或第三方服务。
module.exports = function registerPreview(app, hexo, pages, sitemap) {
  const files = new Map([
    ['/', ['text/html', () => fs.readFile(path.join(__dirname, 'index.html'))]],
    ['/report.css', ['text/css', () => hexo.render.render({ path: path.join(__dirname, 'report.less') })]],
    ['/report.js', ['application/javascript', () => fs.readFile(path.join(__dirname, 'report.js'))]],
    ['/cards.json', ['application/json', () => JSON.stringify([...pages.values()])]],
    ['/sitemap.xml', ['application/xml', sitemap]]
  ]);
  require('../local-preview')(app, '/__seo', files);
};
