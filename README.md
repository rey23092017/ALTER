# ALTER AI v0.4 — Full-stack starter

ALTER is an AI avatar and portrait SaaS prototype. This package includes a responsive browser frontend and a Node.js API that sends uploaded images to fal.ai for image-to-image generation.

## Included

- 8 portrait styles: Studio, Cinematic, Anime, 3D Avatar, Watercolor, Fantasy, Professional, Minimal
- Photo upload and preview (JPG, PNG, WEBP; maximum 10 MB)
- Optional prompt customization
- Backend-only fal.ai API key handling
- Basic API rate limiting, CORS allowlist, Helmet headers and upload validation
- Local browser history (not a cloud account/history system)
- Optional Supabase schema and authenticated history endpoint

## Requirements

- Node.js 20 or newer
- A fal.ai account and API key with available credits for real image generation
- Supabase is optional; it is not required for a first local generation test

## Run locally

1. Open a terminal in `backend/`.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env`.
4. Put your fal.ai key in `FAL_KEY` inside `backend/.env`.
5. Start the API: `npm run dev`
6. Open a second terminal in `frontend/` and serve the folder with a static server (for example, VS Code Live Server).
7. Visit the frontend URL. The default API URL is `http://localhost:3000` in `frontend/config.js`.
8. Check `http://localhost:3000/api/health` to confirm the API is running and generation is configured.

Never paste API keys into chat, frontend files, or GitHub. Keep `.env` out of version control.

## fal.ai image generation

The API uses the `@fal-ai/client` SDK and the `fal-ai/flux-pro/kontext` model endpoint. The backend uploads the image to fal storage and submits the image URL plus prompt to the model. Confirm the model's current input schema, availability, and pricing in the fal.ai model documentation before production use. Generation is paid usage; it is not unlimited or guaranteed free.

## Optional Supabase setup

1. Create a Supabase project.
2. Run `backend/supabase/schema.sql` in the Supabase SQL editor.
3. Add `SUPABASE_URL` and a server-side `SUPABASE_SECRET_KEY` to the backend environment.
4. The history endpoint requires a valid Supabase user access token. This starter does not yet include a sign-in UI.

Never expose `SUPABASE_SECRET_KEY` in frontend code.

## Deploy overview

- Deploy `backend/` as a Node.js web service on a host that supports Node processes.
- Deploy the `frontend/` folder as a static site.
- Set `FAL_KEY`, `ALLOWED_ORIGINS`, and optional Supabase variables in the backend host's secret/environment settings.
- Update `frontend/config.js` so `window.ALTER_API_BASE` is the deployed backend URL.
- Set `ALLOWED_ORIGINS` to the exact frontend origin(s), comma-separated.
- Verify `/api/health`, then test one generation using a small permitted image.

Do not commit `.env`, API keys, or private user images.

## Not production-ready yet

Before accepting customers or payments, add authentication and account management, server-enforced quotas, payment verification, abuse prevention/CAPTCHA, private image storage with expiry/deletion, privacy policy and terms, monitoring, backups, and operational error handling. Add tests and review the provider's data-retention terms. Generative image models can change facial details; exact pixel-level identity preservation cannot be promised.

## Project structure

```text
ALTER_AI_v0_4/
├── frontend/
│   ├── index.html
│   └── config.js
├── backend/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── supabase/schema.sql
└── README.md
```
