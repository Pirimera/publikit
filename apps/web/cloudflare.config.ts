// Deploy the already tested Astro output with "cf deploy dist" from apps/web.
export default {
  worker: {
    name: 'publikit',
    compatibilityDate: '2026-12-28',
    domains: ['publikit.dev'],
    workersDev: false,
    previewUrls: false,
    assets: { htmlHandling: 'auto-trailing-slash', notFoundHandling: '404-page' },
    observability: { enabled: true, traces: { enabled: true } },
  },
};
