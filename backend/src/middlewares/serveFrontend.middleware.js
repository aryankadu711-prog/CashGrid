import path from 'node:path';
import express from 'express';

// Online, Express also sends the built React files, so the whole app has one address.
// (On your computer, Vite does this job instead.)
export function serveFrontend(folder) {
  const router = express.Router();

  // Vite puts a code in each file name in /assets that changes with the content,
  // so browsers can keep these files for a year.
  router.use(
    '/assets',
    express.static(path.join(folder, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }),
  );
  router.use(express.static(folder));

  // /dashboard is not a file. React Router reads the URL in the browser,
  // so every page gets the same index.html.
  router.get('/{*path}', (req, res) => {
    res.sendFile('index.html', { root: folder });
  });

  return router;
}
