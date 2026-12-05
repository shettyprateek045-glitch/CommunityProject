const fs = require('fs');
const path = require('path');

function copyRecursiveSync(src, dest) {
  const exists = fs.existsSync(src);
  const stats = exists && fs.statSync(src);
  const isDirectory = exists && stats.isDirectory();
  if (isDirectory) {
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(dest, { recursive: true });
    }
    fs.readdirSync(src).forEach(childItemName => {
      copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
    });
  } else if (exists) {
    const parentDir = path.dirname(dest);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.copyFileSync(src, dest);
  }
}

// Resolve root directory
const rootDir = __dirname;
const distDir = path.join(rootDir, 'dist');
const nodeBackendDist = path.join(rootDir, 'node_backend', 'dist');

// Clean previous dist folders so stale hashed chunks never linger
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true, force: true });
}
fs.mkdirSync(distDir, { recursive: true });
if (fs.existsSync(nodeBackendDist)) {
  fs.rmSync(nodeBackendDist, { recursive: true, force: true });
}

function writePage(destDir, htmlSrcPath, extraNames = []) {
  if (!fs.existsSync(htmlSrcPath)) return;
  for (const name of extraNames) {
    const outPath = path.join(destDir, name);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.copyFileSync(htmlSrcPath, outPath);
  }
}

const indexSrc = path.join(rootDir, 'templates', 'index.html');
const loginSrc = path.join(rootDir, 'templates', 'login.html');
const shareSrc = path.join(rootDir, 'templates', 'share.html');
const overviewSrc = path.join(rootDir, 'templates', 'overview.html');

// 1. Primary static entry (`dist/index.html` & root `index.html`) serves Overview landing experience
if (fs.existsSync(overviewSrc)) {
  writePage(distDir, overviewSrc, ['index.html', 'overview.html', path.join('overview', 'index.html')]);
  fs.copyFileSync(overviewSrc, path.join(rootDir, 'index.html'));
  console.log('Copied templates/overview.html -> dist/index.html, dist/overview/index.html & index.html');
}

// 2. Dashboard flow (`/dashboard` & fallback dashboard HTML)
writePage(distDir, indexSrc, ['dashboard.html', path.join('dashboard', 'index.html')]);
console.log('Copied templates/index.html -> dist/dashboard/index.html');

// 3. Login route (`/login` directory + `.html`)
writePage(distDir, loginSrc, ['login.html', path.join('login', 'index.html')]);
console.log('Copied templates/login.html -> dist/login/index.html');

// 4. Public read-only Share, Model Card, and Test Cases routes
writePage(distDir, shareSrc, ['share.html', path.join('share', 'index.html'), path.join('share', 'demo', 'index.html')]);
writePage(distDir, path.join(rootDir, 'templates', 'model_card.html'), ['model-card.html', path.join('model-card', 'index.html')]);
writePage(distDir, path.join(rootDir, 'templates', 'test_cases.html'), ['test-cases.html', path.join('test-cases', 'index.html')]);
console.log('Copied share.html, model_card.html & test_cases.html to dist/');

// 5. Clean static Logout handler (`/logout` -> clears guest state & returns to Overview)
const logoutHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Signing Out...</title><script>try{localStorage.removeItem('access_token');localStorage.removeItem('agroprofit_static_guest');document.cookie='agroprofit_guest=;path=/;max-age=0';}catch(_){}window.location.replace('/overview?msg=You%20have%20been%20logged%20out.');</script></head><body></body></html>`;
fs.mkdirSync(path.join(distDir, 'logout'), { recursive: true });
fs.writeFileSync(path.join(distDir, 'logout', 'index.html'), logoutHtml);
fs.writeFileSync(path.join(distDir, 'logout.html'), logoutHtml);

// 6. Copy templates/partials -> dist/partials
const partialsSrc = path.join(rootDir, 'templates', 'partials');
const partialsDest = path.join(distDir, 'partials');
if (fs.existsSync(partialsSrc)) {
  copyRecursiveSync(partialsSrc, partialsDest);
  console.log('Copied templates/partials -> dist/partials');
}

// 7. Copy static folder -> dist/static and videos -> dist/videos
const staticSrc = path.join(rootDir, 'static');
const staticDest = path.join(distDir, 'static');
if (fs.existsSync(staticSrc)) {
  copyRecursiveSync(staticSrc, staticDest);
  console.log('Copied static/ -> dist/static/');
  const videosSrc = path.join(staticSrc, 'videos');
  if (fs.existsSync(videosSrc)) {
    copyRecursiveSync(videosSrc, path.join(distDir, 'videos'));
    console.log('Copied static/videos/ -> dist/videos/');
  }
}

// 8. Also copy static files (manifest.json, sw.js) to dist root for direct PWA access
const manifestSrc = path.join(rootDir, 'static', 'manifest.json');
if (fs.existsSync(manifestSrc)) {
  fs.copyFileSync(manifestSrc, path.join(distDir, 'manifest.json'));
}
const swSrc = path.join(rootDir, 'static', 'sw.js');
if (fs.existsSync(swSrc)) {
  fs.copyFileSync(swSrc, path.join(distDir, 'sw.js'));
}

// 9. Duplicate into node_backend/dist in case platform root directory is set to node_backend
if (!fs.existsSync(nodeBackendDist)) {
  fs.mkdirSync(nodeBackendDist, { recursive: true });
}
copyRecursiveSync(distDir, nodeBackendDist);
console.log('Synchronized dist/ -> node_backend/dist/');

console.log('Build completed successfully: dist/ generated with all static and template assets.');
