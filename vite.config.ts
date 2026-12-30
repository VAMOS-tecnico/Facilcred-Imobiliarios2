import { licensePlugin } from './license-plugin.mjs';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cloudflare } from '@cloudflare/vite-plugin';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const publicFiles = existsSync('public') ? readdirSync('public', { recursive: true, encoding: 'utf8' }) : [];
const customClient = readdirSync('src', { withFileTypes: true }).some((file) =>
  file.isFile() && /^client(?:\.(?:ts|js|mts|mjs|tsx|jsx))?$/.test(file.name),
);
// O SSR é compilado depois do cliente. O Tailwind não deve ler os bundles de .cloudflare/output/.
const excludeBuildOutput = {
  name: 'arpoflow:tailwind-sources',
  enforce: 'pre' as const,
  transform(css: string, id: string) {
    const [file, query] = id.split('?');
    if (!file.endsWith('.css') || new URLSearchParams(query).has('raw')) return;
    if (!/@import\s+['"]tailwindcss['"]/.test(css)) return;
    const exclude = (path: string) => relative(dirname(file), resolve(path)).replaceAll('\\', '/');
    return css + ['dist', '.cloudflare/output'].map(path => '\n@source not "' + exclude(path) + '";').join('');
  },
};
// Yoga embute o WASM como data URL. Entregue-o pelo mesmo diretório do JS
// para preservar connect-src 'self' na página e na prévia privada.
const localRuntimeAssets: import('vite').Plugin = {
  name: 'arpoflow:local-runtime-assets',
  apply: 'build' as const,
  enforce: 'pre' as const,
  transform(code: string, id: string) {
    if (this.environment.name !== 'client') return;
    if (!id.endsWith('/node_modules/yoga-layout/dist/binaries/yoga-wasm-base64-esm.js')) return;
    const inline = code.match(/data:application\/octet-stream;base64,(AGFzbQ[A-Za-z0-9+/=]+)/);
    if (!inline) this.error('Verifique o runtime WASM de Yoga.');
    const source = Buffer.from(inline[1], 'base64');
    const file = 'yoga-' + createHash('sha256').update(source).digest('hex').slice(0, 16) + '.wasm';
    this.emitFile({ type: 'asset', fileName: 'assets/' + file, source });
    return code.replace(inline[0], file);
  },
};
// Os componentes copiados para projetos antigos preservam suas APIs.
// A escolha é por módulo, permitindo misturar componentes novos e antigos.
const oldTables = new Set<string>();
const oldCalendars = new Set<string>();
const legacyCalendarId = '\0arpoflow:calendar6';
const legacyComponents: import('vite').Plugin = {
  name: 'arpoflow:legacy-components',
  enforce: 'pre',
  transform(code, id) {
    if (id.includes('/node_modules/')) return;
    if (/\buseReactTable\b/.test(code)) oldTables.add(id); else oldTables.delete(id);
    if (code.includes('@fullcalendar/daygrid')) oldCalendars.add(id); else oldCalendars.delete(id);
  },
  resolveId(source, importer) {
    if (!importer) return;
    if (source === '@tanstack/react-table' && oldTables.has(importer)) return this.resolve('@tanstack/react-table-v8', importer);
    if (source === '@fullcalendar/daygrid') return this.resolve('@fullcalendar/react/daygrid', importer);
    if (source === '@fullcalendar/react' && oldCalendars.has(importer)) return legacyCalendarId;
  },
  load(id) {
    if (id !== legacyCalendarId) return;
    return `
      import { createElement } from 'react';
      import Calendar from '@fullcalendar/react';
      import theme from '@fullcalendar/react/themes/classic';
      import '@fullcalendar/react/skeleton.css';
      import '@fullcalendar/react/themes/classic/theme.css';
      import '@fullcalendar/react/themes/classic/palette.css';
      export * from '@fullcalendar/react';
      export default function LegacyCalendar({ buttonText, buttonIcons, buttonHints, plugins = [], ...rest }) {
        const buttons = Object.fromEntries(Object.keys(buttonText ?? {}).map(key => [key, { text: buttonText[key], hint: buttonHints?.[key] }]));
        return createElement(Calendar, { buttons, buttonDisplay: buttonIcons === false ? 'text' : 'auto', ...rest, plugins: [theme, ...plugins] });
      }
    `;
  },
};
export default defineConfig({
  environments: { client: { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'three-core', test: /\/node_modules\/three\/build\/three\.core\.js$/ }] } } } } } },
  define: { __ARPOFLOW_PUBLIC_IMAGES__: JSON.stringify(publicFiles.filter((path) => /\.(?:png|jpe?g|webp)$/i.test(path)).map((path) => '/' + path.replaceAll('\\', '/'))) },
  resolve: { alias: [{ find: /^arpoflow-image-jsx\/jsx-(?:dev-)?runtime$/, replacement: fileURLToPath(new URL('./arpoflow-jsx.mjs', import.meta.url)) }] },
  plugins: [licensePlugin(publicFiles), localRuntimeAssets, legacyComponents, cloudflare(), tanstackStart(customClient ? {} : { client: { entry: '../arpoflow-client.tsx' } }), react({ jsxImportSource: 'arpoflow-image-jsx' }), excludeBuildOutput, tailwindcss()],
});
