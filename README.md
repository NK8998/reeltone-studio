# ReelTone Studio

ReelTone's editorial workspace for movies, television, series membership, and media processing. Studio owns its brand images, catalog fixtures, and demo playback clip.

## Run locally

Use Node.js 24.

```sh
npm ci
npm run dev
```

Open `http://localhost:3103`. With no Live configuration, the home route opens the Demo catalog. Use the header switch to open Live, or enter a mode directly at `/demo/titles` or `/live/titles`. Demo edits persist in browser storage. Demo uploads, jobs, and publishing simulate the editorial flow, and the preview player uses the bundled sample.

`npm run demo:prepare` refreshes the technical asset fixtures from `references/data/mock_data.csv`. The generated fixtures keep the IDs, dates, and encodings. Demo uses artwork in `public/artwork` and the local MPEG-DASH package in `public/demo`.

## Docker Compose

Run Studio by itself from this directory.

```sh
docker compose up --build -d --wait
```

For Fast Refresh and source mounts, use the development overlay.

```sh
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build -d --wait
```

Studio is available on `http://localhost:3103`. Use `STUDIO_LOCAL_PORT` to change its host port, for example when the shared stack is also running. The standalone service loads `.env.local` when present. For Live access from Docker, use API and Auth transport URLs reachable from the container and register the actual browser callback URL. The [shared Compose stack](../reeltone-util/README.md#local-development) supplies the internal server addresses automatically.

## Live configuration

Copy `.env.example` to `.env.local` and set the values for the Studio origin, ReelTone Auth, and ReelTone Server. Register the external callback `/api/auth/callback` on the Studio OIDC client using authorization code flow with PKCE and client secret basic. Give Studio editors the corresponding server permission. Use the same `STUDIO_SESSION_SECRET` across Studio instances.

Studio's server forwards authenticated requests to ReelTone Server. Set `STUDIO_AUTH_INTERNAL_URL` when the server should reach the issuer through a private network address. The browser still uses `STUDIO_AUTH_ISSUER` for sign-in. Add the Studio origin to the Azure Blob CORS rules for direct video uploads and playback. Published preview uses the Stream playback endpoint. Ready encode preview uses the authenticated job result and the configured `STUDIO_PLAYBACK_BASE_URL` for the current public Azure delivery container. Set an HTTPS base without a query string. Private delivery requires a server-signed preview contract.

The current server supports poster and backdrop URLs. File-based artwork uploads are available in Demo. The Live Jobs view lists the latest job for each playable across the 50 most recently added titles. Complete history requires a global server listing endpoint.

## Source layout

The App Router under `src/app` owns navigation and request handlers. Feature components are grouped under `src/features`. The Live and Demo adapters in `src/data` share one contract. Studio authentication lives in `src/server/auth`.

`npm run typecheck` and `npm run build` verify the app. Run `npm start` to serve the standalone build locally. Build the Dockerfile for a standalone Node deployment on port 3103 and supply the Live configuration at runtime.
