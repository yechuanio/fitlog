/* 把 src 打包成一个可单发 HTML 文件 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const src = path.join(root, 'src');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');

const css = fs.readFileSync(path.join(src, 'app.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="app.css">', '<style>\n' + css + '\n</style>');

html = html.replace(/<script src="([^"]+)"><\/script>/g, (m, f) => {
  const p = path.join(src, f);
  const js = fs.readFileSync(p, 'utf8');
  return '<script>\n/* ' + f + ' */\n' + js + '\n</script>';
});

const outDir = path.join(root, 'docs');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, '练记.html');
fs.writeFileSync(out, html, 'utf8');
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log('OK ' + out + '  ' + (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
