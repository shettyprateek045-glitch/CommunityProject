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

// 1. Copy templates/index.html -> dist/index.html
const indexSrc = path.join(rootDir, 'templates', 'index.html');
const indexDest = path.join(distDir, 'index.html');
if (fs.existsSync(indexSrc)) {
  fs.copyFileSync(indexSrc, indexDest);
  console.log('Copied templates/index.html -> dist/index.html');
}

// 2. Copy templates/login.html -> dist/login.html
const loginSrc = path.join(rootDir, 'templates', 'login.html');
const loginDest = path.join(distDir, 'login.html');
if (fs.existsSync(loginSrc)) {
  fs.copyFileSync(loginSrc, loginDest);
  console.log('Copied templates/login.html -> dist/login.html');
}

// 2b. Copy templates/share.html -> dist/share.html
const shareSrc = path.join(rootDir, 'templates', 'share.html');
const shareDest = path.join(distDir, 'share.html');
if (fs.existsSync(shareSrc)) {
  fs.copyFileSync(shareSrc, shareDest);
  console.log('Copied templates/share.html -> dist/share.html');
}

// 2c. Copy templates/overview.html -> dist/overview.html
const overviewSrc = path.join(rootDir, 'templates', 'overview.html');
const overviewDest = path.join(distDir, 'overview.html');
if (fs.existsSync(overviewSrc)) {
  fs.copyFileSync(overviewSrc, overviewDest);
  console.log('Copied templates/overview.html -> dist/overview.html');
}

// 2c. Copy templates/partials -> dist/partials
const partialsSrc = path.join(rootDir, 'templates', 'partials');
const partialsDest = path.join(distDir, 'partials');
if (fs.existsSync(partialsSrc)) {
  copyRecursiveSync(partialsSrc, partialsDest);
  console.log('Copied templates/partials -> dist/partials');
}

// 3. Copy static folder -> dist/static
const staticSrc = path.join(rootDir, 'static');
const staticDest = path.join(distDir, 'static');
if (fs.existsSync(staticSrc)) {
  copyRecursiveSync(staticSrc, staticDest);
  console.log('Copied static/ -> dist/static/');
}

// 4. Also copy static files (manifest.json, sw.js) to dist root for direct PWA access
const manifestSrc = path.join(rootDir, 'static', 'manifest.json');
if (fs.existsSync(manifestSrc)) {
  fs.copyFileSync(manifestSrc, path.join(distDir, 'manifest.json'));
}
const swSrc = path.join(rootDir, 'static', 'sw.js');
if (fs.existsSync(swSrc)) {
  fs.copyFileSync(swSrc, path.join(distDir, 'sw.js'));
}

// 5. Duplicate into node_backend/dist in case platform root directory is set to node_backend
if (!fs.existsSync(nodeBackendDist)) {
  fs.mkdirSync(nodeBackendDist, { recursive: true });
}
copyRecursiveSync(distDir, nodeBackendDist);
console.log('Synchronized dist/ -> node_backend/dist/');

console.log('Build completed successfully: dist/ generated with all static and template assets.');
