import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';

const target = 'assets/third-party-licenses.txt';
const embedded = new Map([
  ['@lottiefiles/dotlottie-web', 'dotlottie-player.wasm'],
  ['@rive-app/canvas', 'rive.wasm'],
  ['maplibre-gl', 'maplibre-gl-worker.mjs'],
  ['yoga-layout', 'yoga.wasm'],
]);
const licenseFile = /^(?:licen[cs]es?|copying|notice|third[-_]party[-_]licenses?)(?:[._-][a-z0-9_-]+)*$/i;

// Aceite apenas a raiz dos pacotes instalados pelo npm. O piloto liga
// node_modules por symlink, por isso compare também o caminho real.
function packageDir(id, roots) {
  if (id.includes('\0')) return;
  const path = resolve(id.split('?')[0]);
  const root = roots.find(dir => path.startsWith(dir + sep));
  if (!root) return;
  const parts = relative(root, path).split(sep);
  const start = parts.lastIndexOf('node_modules') + 1;
  const end = start + (parts[start]?.startsWith('@') ? 2 : 1);
  if (parts.length <= end) return;
  return resolve(root, ...parts.slice(0, end));
}

function notices(directories, root) {
  const extra = JSON.parse(readFileSync('license-supplements.json', 'utf8'));
  const entries = new Map();
  for (const dir of directories) {
    if (!realpathSync(dir).startsWith(root + sep)) throw new Error('Dependência fora do diretório instalado.');
    const { name, version } = JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'));
    const key = name + '@' + version;
    const files = readdirSync(dir, { withFileTypes: true })
      .filter(entry => entry.isFile() && licenseFile.test(entry.name))
      .map(entry => entry.name).sort();
    const texts = files.map(file => readFileSync(resolve(dir, file), 'utf8').trim());
    if (Object.hasOwn(extra, name)) texts.push(extra[name].trim());
    if (!texts.some(Boolean)) throw new Error('Licença ausente: ' + key);
    if (embedded.has(name)) texts.unshift('Bundled resource: ' + embedded.get(name));
    entries.set(key, [...new Set(texts)].join('\n\n'));
  }
  return [...entries.keys()].sort().map(key => '=== ' + key + ' ===\n' + entries.get(key)).join('\n\n') + '\n';
}

// O Start grava o cliente antes do servidor. Ambos contribuem para o
// inventário, inclusive CSS, WASM e o worker local importados por URL.
export function licensePlugin(publicFiles) {
  const root = realpathSync('node_modules');
  const roots = [root, resolve('node_modules')];
  const packages = new Set();
  let client;
  return {
    name: 'arpoflow:licenses',
    apply: 'build',
    sharedDuringBuild: true,
    buildStart() {
      if (publicFiles.some(file => file.split(sep).join('/').toLowerCase() === target) || existsSync(resolve('public', target))) this.error('Caminho reservado: ' + target);
      if (this.environment.name === 'client') {
        packages.clear();
        // O plugin do Tailwind incorpora CSS sem expor um módulo no chunk.
        packages.add(resolve(root, 'tailwindcss'));
        packages.add(resolve(root, 'tw-animate-css'));
        client = resolve(this.environment.config.build.outDir, target);
      }
    },
    outputOptions(options) {
      return { ...options, comments: { legal: true } };
    },
    transform(_, id) {
      if (!id.split('?')[0].endsWith('.css')) return;
      const dir = packageDir(id, roots);
      if (dir) packages.add(dir);
    },
    writeBundle(_, bundle) {
      for (const output of Object.values(bundle)) {
        const ids = output.type === 'chunk' ? Object.keys(output.modules) : output.originalFileNames ?? [];
        for (const id of ids) {
          const dir = packageDir(id, roots);
          if (dir) packages.add(dir);
        }
      }
      if (this.environment.name !== 'ssr') return;
      if (!client) this.error('Compilação do cliente ausente.');
      mkdirSync(dirname(client), { recursive: true });
      writeFileSync(client, notices(packages, root), { flag: 'wx' });
    },
  };
}
