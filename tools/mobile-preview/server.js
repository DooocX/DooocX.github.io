'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const localPreview = require('../local-preview');

module.exports = function registerMobile(app, hexo, pages) {
  const read = file => () => fs.readFile(path.join(__dirname, file));
  localPreview(app, '/__mobile', new Map([
    ['/', ['text/html', read('index.html')]],
    ['/preview.js', ['application/javascript', read('preview.js')]],
    ['/preview.css', ['text/css', () => hexo.render.render({ path: path.join(__dirname, 'preview.less') })]],
    ['/pages.json', ['application/json', () => JSON.stringify(
      [...pages.values()].map(({ file, type, title }) => ({ file, type, title }))
    )]]
  ]));
};
