# DUKASURE

DUKASURE is a mobile-first marketplace for Nairobi buyers and sellers. The buyer app reads live products and orders from a Node.js API backed by PostgreSQL. Payment processing and vendor/operations workflows are not enabled.

## Run locally

```sh
npm install
npm --prefix backend install
npm run db:migrate
npm test
npm run build
```

Then run `npm run api:dev` and `npm run dev` in separate terminals.

The API requires Node.js 22 or newer and a running PostgreSQL database. The frontend does not contain seeded products or treat browser state as authoritative.

## Firebase Authentication setup

1. Create a Firebase project and register a web app.
2. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** and **Google**. Add your development and production hostnames to **Authentication → Settings → Authorized domains**.
3. Copy `.env.example` to `.env.local` and replace its values with the Firebase web app's `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`, and `measurementId`. Set `VITE_API_BASE_URL` to your API origin; leave it empty to use the Vite `/api` proxy during local development.
4. Restart the Vite server. The sign-in page supports Google popup sign-in, email/password registration and login, and password reset.

Firebase Analytics initializes when the SDK is supported by the browser and a measurement ID is configured. The `VITE_FIREBASE_*` values are client-side Firebase configuration, not service-account credentials. Do not put Firebase Admin SDK keys or other private credentials in frontend environment variables. Firebase Authentication does not grant buyer/vendor/operations permissions; trusted role authorization and access to orders, payments, KYC, and disputes must be enforced by a backend.

## Render deployment

The root `render.yaml` defines an API web service and a private Render PostgreSQL database in Singapore. It uses paid plans; review current Render pricing before creating the Blueprint. Render runs migrations before each deploy and again at API startup as a fallback; the server does not accept requests until pending migrations finish.

1. Connect this repository to Render and create a Blueprint from `render.yaml`.
2. Provide `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `WEB_ORIGIN`, and `COHERE_API_KEY` when prompted. Keep credentials only in Render's secret environment variables; never commit them.
3. Set `VITE_API_BASE_URL` to the deployed API origin in the frontend hosting provider's build environment. The repository's `vercel.json` configures the SPA rewrite required for direct React Router URLs such as `/explore`; configure an equivalent history fallback if using another static host.
4. Optionally set `COHERE_CHAT_MODEL`, `COHERE_EMBED_MODEL`, `AI_MAX_TOKENS`, `AI_TEMPERATURE`, and `AI_RATE_LIMIT`; defaults are documented in `docs/ai-chatbot-deployment.md`.

The database connection is injected through Render's private connection string. For local development, copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL` and `FIREBASE_PROJECT_ID`, and provide either Google Application Default Credentials or `FIREBASE_SERVICE_ACCOUNT_JSON`. Run `npm run db:migrate` before `npm run api:dev`.

The API listens on port 3000 locally. `GET /api/v1/health` checks PostgreSQL, `GET /api/v1/products` returns approved listings from verified vendors, `GET /api/v1/orders` returns the signed-in buyer's orders, and `POST /api/v1/orders` creates an unpaid order after checking current listing status, price, and stock. Creation requires a Firebase bearer token and an `Idempotency-Key`; `POST /api/v1/orders/:id/cancel` cancels an unpaid order and restores its stock reservation.

The demo catalog migrations add 72 clearly labelled listings: 12 in each storefront category. They are approved and assigned to verified demo vendors so the complete catalog UI can be viewed and tested without browser mock data. Demo listings still use the real PostgreSQL/API/stock workflow. Order creation does not initiate M-Pesa or collect money: orders remain pending payment and can be cancelled. Vendor management, operations screens, disputes, delivery updates, and payouts remain unavailable until their trusted API workflows are implemented. Add database changes as new numbered migrations; do not edit migrations already applied to a deployed database.

## Application structure

- `src/app/` contains the buyer, vendor, and operations route shells and page flows.
- `src/components/` contains shared UI and commerce/trust components.
- `src/domain/orderState.ts` defines the order and escrow transition rules independently of the UI.
- `src/lib/api.ts` sends frontend requests to the backend and attaches Firebase ID tokens to protected calls.
- `src/store/AppState.tsx` loads catalog and order data from the API; the cart and delivery form remain transient browser state.
- `backend/src/routes/` contains health, products, orders, users, payments, vendors, admin, disputes, and notifications endpoints.
- `backend/src/lib/daraja.ts` implements M-Pesa Daraja STK Push integration.
- `backend/src/modules/ai/` contains the Cohere provider, allowlisted tools, retrieval, persistence, and support routes.
- `src/components/ai/AIAssistant.tsx` contains the floating DUKASURE AI conversation interface.
- `src/locales/` contains manually maintained English and Kiswahili interface strings.
- `public/manifest.webmanifest` and `public/sw.js` provide the installable PWA shell and static-asset caching.

The application has no client-side role switch. Vendor and operations routes are not exposed because their server-authorized workflows are not implemented. Do not treat an order as paid: the current checkout creates a real unpaid order and offers cancellation, but no payment prompt is sent or money collected.

## Current transaction boundary

- PostgreSQL is authoritative for listings, stock, and orders. The API checks vendor/listing status, price, quantity, and stock inside the order transaction.
- Payment, escrow, fulfilment, disputes, reviews, vendor onboarding, and operations actions are not enabled in the buyer app.
- Unpaid orders reserve stock until the buyer cancels them. Do not enable live sales until a payment provider and an expiry/reconciliation policy are configured.

## Production requirements

Before enabling payment or seller workflows:

1. Integrate M-Pesa server-side, validate provider callbacks, and reconcile duplicate or delayed events.
2. Add expiring inventory reservations and a server-owned ledger before accepting payments.
3. Implement server authorization, audit records, seller onboarding, moderation, dispute handling, and evidence storage before exposing vendor or operations routes.

## PWA notes

The service worker is registered only in production builds. It caches the app shell and same-origin static assets; it does not cache API responses or claim that transactional flows work offline. Test the production build with `npm run build` and `npm run preview`.
