'use strict';

const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const appDir = path.join(__dirname, 'app');

fs.rmSync(appDir, { recursive: true, force: true });
fs.mkdirSync(appDir, { recursive: true });

fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(appDir, 'index.html'));

for (const dir of ['css', 'js', 'vendor', 'icons']) {
  fs.cpSync(path.join(rootDir, dir), path.join(appDir, dir), { recursive: true });
}

console.log('Synced web assets into desktop/app/');
