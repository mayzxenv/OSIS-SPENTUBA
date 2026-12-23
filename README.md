## OSIS Connect

Portal interaktif OSIS - Pusat kegiatan, aspirasi, dan kolaborasi siswa.

To run the devserver:
```
npm install
npm run dev
```

To deploy to Vercel:
```
npm install
npm run build
vercel deploy --prod
```

Apply new D1 migrations before deploying the Worker:
```
npx wrangler d1 migrations apply osis-connect-v3 --remote
npx wrangler deploy
```

For Vercel deployments, set this environment variable to your site's origin so API
requests go through the same-origin rewrite in `vercel.json`:
```
VITE_API_BASE_URL=https://YOUR-DOMAIN
```

Set your production domain for automatic SEO files (`public/robots.txt` and `public/sitemap.xml`) during build:
```
SEO_SITE_URL=https://YOUR-DOMAIN
```

Quick runtime override (without changing Vercel env):
open your site once with query param below, then refresh normally.
```
https://YOUR-DOMAIN/?api_base_url=https://YOUR-CLOUDFLARE-WORKER-URL
```

The project includes `vercel.json` to route API and share-preview requests to the Worker
and SPA requests to `index.html`.
