# DUKASURE

DUKASURE is a mobile-first marketplace prototype for Nairobi buyers and sellers. It demonstrates product discovery, role-specific workspaces, escrow/order states, vendor verification, listing moderation, and human-reviewed disputes.

## Run locally

```sh
npm install
npm run dev
npm test
npm run build
```

The current project is a React, TypeScript, and Vite frontend. The marketplace data uses local seed data and browser `sessionStorage`; Firebase Authentication provides account sign-in when configured, but there is no production marketplace API.

## Firebase Authentication setup

1. Create a Firebase project and register a web app.
2. In Firebase Console, enable **Authentication → Sign-in method → Email/Password** and **Google**. Add your development and production hostnames to **Authentication → Settings → Authorized domains**.
3. Copy `.env.example` to `.env.local` and replace its values with the Firebase web app's `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`, and `measurementId`.
4. Restart the Vite server. The sign-in page supports Google popup sign-in, email/password registration and login, and password reset.

Firebase Analytics initializes when the SDK is supported by the browser and a measurement ID is configured. The `VITE_FIREBASE_*` values are client-side Firebase configuration, not service-account credentials. Do not put Firebase Admin SDK keys or other private credentials in frontend environment variables. Firebase Authentication does not grant buyer/vendor/operations permissions; trusted role authorization and access to orders, payments, KYC, and disputes must be enforced by a backend.

## Backend API and PostgreSQL

The initial backend is a separate TypeScript/Express service under `backend/`. It verifies Firebase ID tokens with the Firebase Admin SDK, stores trusted user roles and marketplace data in PostgreSQL, and keeps payment processing out of scope.

1. Install backend dependencies with `npm --prefix backend install`.
2. Create a PostgreSQL database and copy `backend/.env.example` to `backend/.env`. Set `DATABASE_URL` and `FIREBASE_PROJECT_ID`.
3. Configure Google Application Default Credentials for the Firebase project (for local development, set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account JSON file kept outside the repository).
4. Run `npm run db:migrate`, then start the API with `npm run api:dev`.

The backend requires Node.js 22 or newer.

The API listens on port 3000 by default. `GET /api/v1/health` checks the database, `GET /api/v1/products` returns approved products from verified vendors, `GET /api/v1/users/me` returns the authenticated profile, and `POST /api/v1/orders` creates a pending-payment order after checking vendor/listing status, price, and stock. Order creation requires a Firebase bearer token and an `Idempotency-Key` header. Roles default to `buyer`; elevated roles must be assigned through a trusted administrative process, never from client input. The first migration is `backend/src/db/migrations/001_initial_schema.sql`; add future schema changes as new numbered migrations rather than editing applied migrations.

The API does not process M-Pesa payments, hold/release funds, or yet replace the frontend demo state. Do not treat order creation as payment confirmation.

## Application structure

- `src/app/` contains the buyer, vendor, and operations route shells and page flows.
- `src/components/` contains shared UI and commerce/trust components.
- `src/domain/orderState.ts` defines the order and escrow transition rules independently of the UI.
- `src/data/` contains illustrative catalog, vendor, and order seed data.
- `src/store/AppState.tsx` provides the local demo state and session persistence.
- `backend/` contains the REST API, Firebase ID-token middleware, PostgreSQL connection, and SQL migrations.
- `src/locales/` contains manually maintained English and Kiswahili interface strings.
- `public/manifest.webmanifest` and `public/sw.js` provide the installable PWA shell and static-asset caching.

Role switching is a preview convenience, not authorization. Vendor and operations routes are not protected by a trusted identity provider. Payment callbacks, OTPs, payouts, refunds, delivery maps, evidence uploads, and audit records are simulated or local-only. Never use this prototype to collect payments or identity documents.

## Financial and trust invariants

- The prototype's domain model uses a unified order status and marks financial audit events separately. Keep order fulfillment and payment/escrow statuses as distinct server-side fields in production.
- A payment is only confirmed by the simulated callback event; initiating checkout does not mark it paid.
- Buyer delivery confirmation and automatic release use the published deadline. An open dispute blocks automatic release.
- Only verified vendors and approved listings are eligible for marketplace checkout. The client store checks those conditions as well as the UI.
- Held funds are not withdrawable. The frontend does not execute money movement.
- Product reviews submitted through the demo require a released order containing the product and are marked as verified purchases.

## Production integration boundary

Keep all trusted decisions and sensitive operations on a backend. The intended production boundary is a Node.js REST API backed by PostgreSQL:

1. Authenticate with Firebase Authentication and verify Firebase ID tokens on the API. Grant buyer, vendor, and operations permissions server-side on every protected request; optional Kenyan phone OTP verification should also be completed and verified by a trusted service.
2. Load catalog, seller verification, inventory, orders, and review eligibility from the API; do not treat seed data or browser state as authoritative.
3. Create an order on the server after rechecking listing approval, vendor verification, stock, price, delivery details, and idempotency.
4. Initiate M-Pesa STK Push server-side through Safaricom Daraja. Accept provider callbacks only on the backend, validate their authenticity, and reconcile delayed/duplicate callbacks idempotently before changing financial state.
5. Keep held balances, release deadlines, refunds, and payouts in a server-owned ledger. Enforce the 72-hour release policy on the backend and suspend it while a dispute is open.
6. Store KYC documents and dispute evidence in private object storage. Give authorized reviewers short-lived access; never expose document URLs or full national ID numbers in general-purpose responses.
7. Require explicit permission, a reason, and an immutable audit record for operations decisions and financial actions.
8. Use a configured Google Maps integration for address capture, while storing validated address details—not API credentials—in the frontend.

The UI should call typed API services and use server responses as the source of truth. Replace demo callbacks and local mutations incrementally; do not substitute client-side role checks or status flags for backend authorization and payment verification.

## PWA notes

The service worker is registered only in production builds. It caches the app shell and same-origin static assets; it does not cache API responses or claim that transactional flows work offline. Test the production build with `npm run build` and `npm run preview`.
