import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export async function buildStandalone() {
  const html = await readFile(path.join(root, 'web/index.html'), 'utf8');
  const tokens = await readFile(path.join(root, 'web/styles/tokens.css'), 'utf8');
  const styles = await readFile(path.join(root, 'web/styles/app.css'), 'utf8');
  const help = await readFile(path.join(root, 'web/help.json'), 'utf8');
  let script = await readFile(path.join(root, 'web/js/app.js'), 'utf8');

  script = script.replace(/sessionStorage\.setItem\('zofcc-auth', '1'\);/g, '');
  script = script.replace(
    "if (sessionStorage.getItem('zofcc-auth') === '1') gate.classList.add('hide');",
    "gate.classList.add('hide');"
  );

  let output = html
    .replace('<link rel="stylesheet" href="./styles/tokens.css" />', '<style>' + tokens + '</style>')
    .replace('<link rel="stylesheet" href="./styles/app.css" />', '<style>' + styles + '</style>')
    .replace('<link rel="manifest" href="./manifest.json" />', '')
    .replace(
      '<script>window.ZOF_CC_CONFIG = { apiBase: \'/api\', appHost: location.host };</script>',
      '<script>window.ZOF_CC_CONFIG = { appHost: \'sell.gabochie.com\' };</script><script>window.ZOF_HELP_ARTICLES = ' + help + ';</script>'
    )
    .replace('<script src="./js/app.js"></script>', '<script>' + script + '</script>');

  output = output.replace(/<!-- reviewer demo login gate -->[\s\S]*?(?=<!-- top bar -->)/, '');

  await writeFile(path.join(root, 'open-me.html'), output);
  await writeFile(path.join(root, 'review.html'), output);
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildStandalone();
  console.log('open-me.html rebuilt');
}
