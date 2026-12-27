'use strict';

// 两个本机工具共用资源白名单和回环检查，静态构建不注册这些路由。
module.exports = function localPreview(app, prefix, files) {
  app.use(prefix, async (req, res, next) => {
    const file = files.get(req.url.split('?')[0]);
    if (!file || !['GET', 'HEAD'].includes(req.method)) return next();
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    if (!local || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(req.headers.host)) {
      res.statusCode = 404;
      return res.end();
    }
    try {
      const data = await file[1]();
      res.setHeader('Content-Security-Policy', "frame-src 'self'; frame-ancestors 'none'");
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.setHeader('Content-Type', file[0] + '; charset=utf-8');
      res.end(data);
    } catch (error) {
      next(error);
    }
  });
};
