// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import preact from '@astrojs/preact';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { articleLastmodByPath, parseArticlesFile } from './src/lib/articles/schema.ts';
import { GESTIUNE_METODE_GUIDE_LAUNCH_ISO } from './src/lib/ghid/gestiune-metode-launch.ts';
import { anafCuiDevProxyPlugin } from './src/lib/cui-anaf/vite-dev-proxy.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));
const articlesRaw = JSON.parse(readFileSync(join(__dirname, 'src/lib/kb/articles.json'), 'utf8'));
const articleLastmod = articleLastmodByPath(parseArticlesFile(articlesRaw));
// Datecs per-error pages (/ghid/erori-datecs/<slug>/): lastmod = verified_on of the data file.
const datecsPages = JSON.parse(readFileSync(join(__dirname, 'src/lib/kb/datecs-error-pages.json'), 'utf8'));
for (const p of datecsPages.pages) articleLastmod.set(`/ghid/erori-datecs/${p.slug}`, datecsPages.verified_on);
articleLastmod.set('/ghid/declarare-punct-de-lucru-anaf', '2026-11-25');
articleLastmod.set('/ghid/opme-ordin-de-plata-multiplu-electronic', '2026-12-14');
articleLastmod.set('/ghid/firma-inactiva-fara-cont-bancar', '2026-12-09');
articleLastmod.set('/ghid/erori-datecs/bon-deschis', '2026-11-25');
articleLastmod.set('/unelte/grafic-temperatura-frigider', '2026-11-25');
articleLastmod.set('/ghid/casa-de-marcat-obligatorie', '2026-11-13');
articleLastmod.set('/unelte/generator-nir', '2026-11-11');
articleLastmod.set('/unelte/fisa-de-magazie', '2026-12-30');
articleLastmod.set('/unelte/proces-verbal-predare-primire', '2026-11-30');
articleLastmod.set('/unelte/verificare-firma-inactiva', '2026-11-30');
articleLastmod.set('/unelte/verificare-tva-la-incasare', '2026-11-30');
articleLastmod.set('/unelte/inventar-anual', '2026-12-02');
articleLastmod.set('/unelte/ordin-de-deplasare', '2026-12-07');
articleLastmod.set('/unelte/verificare-vies', '2026-12-07');
articleLastmod.set('/unelte/model-imputernicire', '2026-12-07');
articleLastmod.set('/unelte/evidenta-gestiunii-deseurilor', '2026-12-14');
articleLastmod.set('/program-casa-de-marcat-magazin-alimentar', '2026-11-16');
articleLastmod.set('/comparatie/smartbill-vs-oblio-casa-de-marcat', '2026-12-08');
articleLastmod.set('/ghid/declaratia-f4109', '2026-12-14');
articleLastmod.set('/ghid/stare-declaratii-anaf-recipisa', '2026-12-24');
articleLastmod.set('/comparatie/cel-mai-bun-program-casa-de-marcat', '2026-12-09');
articleLastmod.set('/tapselo-pe-scurt', '2026-12-29');
articleLastmod.set('/ghid/gestiune-cantitativ-valorica-vs-global-valorica', GESTIUNE_METODE_GUIDE_LAUNCH_ISO);

// https://astro.build/config
export default defineConfig({
  site: 'https://tapselo.com',
  output: 'static',
  integrations: [
    // compat aliases react/react-dom to preact/compat so page-mascot runs unchanged.
    preact({ compat: true }),
    sitemap({
      // Shopper pages (store sign-up, store privacy, confirm, unsubscribe) are noindex.
      filter: (page) => !/^\/(c|p|g|o|r|confirmare|dezabonare)\//.test(new URL(page).pathname),
      serialize(item) {
        const path = new URL(item.url).pathname.replace(/\/$/, '') || '/';
        const lastmod = articleLastmod.get(path);
        if (lastmod) {
          return { ...item, lastmod: new Date(lastmod) };
        }
        return item;
      },
    }),
  ],
  vite: {
    plugins: [
      tailwindcss(),
      anafCuiDevProxyPlugin(),
      // Bundle page-mascot in every server environment (ssr + Astro's prerender env, which
      // ignores `vite.ssr`) so the preact/compat alias for `react` applies there too.
      // CI installs with --legacy-peer-deps, so page-mascot's react peer is never installed.
      {
        name: 'page-mascot-no-external',
        configEnvironment(name) {
          if (name !== 'client') return { resolve: { noExternal: ['page-mascot'] } };
        },
      },
    ],
    optimizeDeps: {
      exclude: ['xmllint-wasm'],
    },

    assetsInclude: ['**/*.wasm'],
  }
});
