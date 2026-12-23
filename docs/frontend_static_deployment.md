# Deploy the frontend as a static site

The frontend is a React single-page application built with Vite. It can be hosted on a static hosting service such as Netlify, Vercel, Cloudflare Pages, or another provider that supports SPA rewrites. The backend remains a separate service.

## 1. Get the deployed backend URL

Use the public HTTPS origin of your deployed backend, for example:

```text
https://your-backend.example.com
```

Do not use `http://localhost:5000` in production. You can check that the backend is reachable by opening `https://your-backend.example.com/health`.

## 2. Configure the static site

In your hosting provider's project settings, configure:

| Setting | Value |
| --- | --- |
| Root/base directory | `frontend` |
| Build command | `npm run build` |
| Publish/output directory | `dist` |

Add this build environment variable in the hosting provider:

| Variable | Value |
| --- | --- |
| `VITE_API_URL` | The deployed backend origin, such as `https://your-backend.example.com` |

If the frontend build you are deploying uses Google sign-in, also set `VITE_GOOGLE_CLIENT_ID` to your public Google OAuth web client ID. Add the deployed frontend origin (for example, `https://your-site.example.com`) to the authorized JavaScript origins in Google Cloud Console.

Vite embeds `VITE_*` values into the built browser files. Set them in the hosting provider before building, and rebuild/redeploy after changing them. These values are public: never put passwords, API secrets, database URLs, or other private credentials in frontend environment variables.

## 3. Allow the frontend in backend CORS

Set the backend's `FRONTEND_URL` environment variable to the exact deployed frontend origin, with no path or trailing slash:

```text
FRONTEND_URL=https://your-site.example.com
```

If the backend needs to allow more than one frontend origin, separate the origins with commas:

```text
FRONTEND_URL=https://your-site.example.com,https://preview-your-site.example.com
```

Update the backend deployment's environment settings and restart/redeploy it for the change to take effect. Keep backend secrets only in the backend deployment's secret/environment settings.

## 4. Configure single-page-app routing

The app uses React Router. Configure the static host to serve `index.html` for requests to frontend routes that do not match an existing file. Otherwise, a page may load from the home page but show a 404 when refreshed or opened directly at a route such as `/properties` or `/login`.

For Netlify or Cloudflare Pages, you can add `frontend/public/_redirects` with:

```text
/* /index.html 200
```

Vite copies files from `public` into the build output. For other providers, configure the equivalent SPA fallback/rewrite to `/index.html` in the provider's settings.

## 5. Build and verify

From the repository root, you can verify the production build locally:

```powershell
npm ci --prefix frontend
npm run build --prefix frontend
npm run preview --prefix frontend
```

The deployable static files are generated in `frontend/dist`. After deployment, open the site and verify that:

- The home page and a nested route both load, including after a refresh.
- Sign-in and property data requests reach the deployed backend.
- Browser developer tools show no CORS errors and no requests to `localhost`.
- Images served by the backend load over HTTPS.

For backend database setup and backend configuration, see [database_setup.md](../backend/database_setup.md).
