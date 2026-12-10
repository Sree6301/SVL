const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(__dirname);

const BLOCKED_PREFIXES = [
  '.git',
  '.github',
  '.agents',
  'node_modules',
  'scripts',
  'server.js',
  'package.json',
  'package-lock.json',
  'skills-lock.json',
  '.gitignore'
];

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const CATEGORY_ROUTE_ALIASES = new Set([
  '/agricultural.html',
  '/construction.html',
  '/industrial.html',
  '/food-processing.html',
  '/printing-machinery.html',
  '/medical-cleaning.html',
  '/recycling-waste.html',
  '/commercial-vehicles.html',
  '/power-tools.html',
  '/components-parts.html'
]);

const server = http.createServer((req, res) => {
  let reqPath;
  try {
    reqPath = decodeURI((req.url || '/').split('?')[0]);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Bad Request');
    return;
  }

  if ((req.headers.host || '').toLowerCase().startsWith('adminsree.') && (reqPath === '/' || reqPath === '')) {
    reqPath = '/admin.html';
  } else if (reqPath === '/' || reqPath === '') {
    reqPath = '/index.html';
  } else if (reqPath === '/admin') {
    reqPath = '/admin.html';
  } else if (CATEGORY_ROUTE_ALIASES.has(reqPath)) {
    reqPath = '/category.html';
  } else if (reqPath === '/enquiry.html') {
    reqPath = '/index.html';
  }

  const filePath = path.resolve(PUBLIC_DIR, '.' + path.posix.normalize('/' + reqPath));
  const rel = path.relative(PUBLIC_DIR, filePath);

  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  const topSegment = rel.split(path.sep)[0].toLowerCase();
  if (topSegment.startsWith('.') || BLOCKED_PREFIXES.includes(topSegment)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stats.size,
      'Cache-Control': ['.jpg', '.jpeg', '.png', '.webp', '.svg'].includes(ext) ? 'public, max-age=86400' : 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Internal Server Error');
      } else {
        res.destroy();
      }
    });
    res.on('close', () => stream.destroy());
    stream.pipe(res);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  process.stdout.write(`Server running at http://localhost:${PORT}/\n`);
});
