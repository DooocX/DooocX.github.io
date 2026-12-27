'use strict';

const { Parser } = require('htmlparser2');

// 页面标题占用 H1。按 Markdown 的相对层级补齐跳级，只替换标题标签，
// 保留原始锚点、标题内容和样式，跳过脚本、注释中的伪标签。
function normalizeHeadings(html) {
  const levels = [];
  const pieces = [];
  let cursor = 0;
  let heading;
  const parser = new Parser({
    onopentag(name) {
      if (!/^h[1-6]$/.test(name)) return;
      const source = Number(name[1]);
      while (levels.length && levels[levels.length - 1] >= source) levels.pop();
      levels.push(source);
      heading = 'h' + Math.min(6, levels.length + 1);
      pieces.push(html.slice(cursor, parser.startIndex), '<' + heading + ' data-md-heading="' + source + '"');
      cursor = parser.startIndex + 3;
    },
    onclosetag(name, implied) {
      if (implied || !/^h[1-6]$/.test(name)) return;
      pieces.push(html.slice(cursor, parser.startIndex), '</' + heading + '>');
      cursor = parser.endIndex + 1;
    }
  });
  parser.end(html);
  pieces.push(html.slice(cursor));
  return pieces.join('');
}

hexo.extend.filter.register('template_locals', locals => {
  const { page } = locals;
  if (page.content && (page.__post || page.__showreel_post || page.layout === 'links')) {
    page.content = normalizeHeadings(page.content);
  }
  return locals;
});
