# HTTP API reference

Base path: `/api/v1`. All mutating endpoints require a Firebase ID token in the `Authorization: Bearer <token>` header.

## `GET /api/v1/health`

Database connectivity check.

**Response** `200`:
```json
{ "status": "ok", "database": "connected" }
```

**Response** `500`: database unreachable or misconfigured.

---

## `GET /api/v1/products`

List approved products from verified vendors.

**Query params**
| Param | Type | Default | Notes |
|-------|------|---------|-------|
| `category` | string | optional | Filter by product category |
| `limit` | number | 50 | 1..100 |

**Response** `200`:
```json
{
  "products": [
    {
      "id": "uuid",
      "vendorId": "uuid",
      "category": "string",
      "name": { ...jsonb },
      "description": { ...jsonb },
      "priceKes": 0,
      "stock": 0,
      "imageUrl": "string|null",
      "vendorName": "string",
      "vendorCity": "string",
      "vendorBio": { ...jsonb },
      "vendorStatus": "verified",
      "vendorCreatedAt": "timestamp"
    }
  ],
  "deliveryKes": 150
}
```

**Response** `400`: invalid query params.

---

## `GET /api/v1/orders`

List the signed-in buyer's orders. Requires authentication.

**Response** `200`:
```json
{
  "orders": [
    {
      "id": "uuid",
      "vendorId": "uuid",
      "amountKes": 0,
      "deliveryKes": 0,
      "address": { ...jsonb },
      "orderStatus": "placed|preparing|...|cancelled",
      "paymentStatus": "pending|confirmed|failed|refunded",
      "escrowStatus": "none|held|released|refunded",
      "createdAt": "timestamp",
      "lines": [
        { "productId": "uuid", "quantity": 0, "unitKes": 0 }
      ]
    }
  ]
}
```

**Response** `401`: missing or invalid token.

---

## `POST /api/v1/orders`

Create an unpaid order for a single vendor. Requires authentication and buyer role. Idempotent via `Idempotency-Key` header.

**Headers**
| Header | Required | Notes |
|--------|----------|-------|
| `Authorization` | yes | `Bearer <Firebase ID token>` |
| `Idempotency-Key` | yes | Max 128 chars; retries with the same key reuse the existing order |

**Body**
```json
{
  "items": [
    { "productId": "uuid", "quantity": 1 }
  ],
  "address": {
    "name": "string",
    "phone": "string",
    "area": "string",
    "line": "string",
    "city": "string"
  }
}
```

**Response** `201` (new order) or `200` (idempotent reuse):
```json
{ "orderId": "uuid", "amountKes": 0, "deliveryKes": 150, "reused": false }
```

**Error responses**
- `400`: invalid body, missing/long idempotency key, multiple vendors in one order, order total too large.
- `401`: not authenticated.
- `403`: not a buyer account.
- `409`: product unavailable, insufficient stock, or idempotency key reused with different items.
- `429`: rate limited (120 requests/minute).

---

## `POST /api/v1/orders/:id/cancel`

Cancel an unpaid (`placed` + `pending`) order and restore stock. Requires authentication.

**Response** `200`:
```json
{ "orderId": "uuid", "orderStatus": "cancelled" }
```

**Error responses**
- `400`: invalid order ID.
- `401`: not authenticated.
- `404`: order not found or not owned by buyer.
- `409`: only unpaid orders can be cancelled.

---

## `GET /api/v1/users/me`

Current authenticated user profile. Requires authentication.

**Response** `200`:
```json
{ "user": { "id": "uuid", "firebaseUid": "string", "email": "string|null", "displayName": "string|null", "role": "buyer|vendor|operations" } }
```

**Response** `401`: not authenticated.

---

## Notes

- Order creation does not initiate M-Pesa or collect money; orders remain `paymentStatus: pending` and can be cancelled.
- Vendor and operations routes are not exposed because their server-authorized workflows are not implemented.
- `backend/src/lib/api.ts` (`apiRequest`) is the frontend client; it throws `ApiError` with the server's `error` message and HTTP status.

---

## Payments (`/api/v1/payments`)

### `POST /api/v1/payments/stk-push`
Initiate M-Pesa STK Push for an unpaid order. Requires buyer role.

**Body:** `{ orderId: uuid, phone: "254XXXXXXXXX" }`
**Headers:** `Idempotency-Key` (optional, max 128 chars)

**Response** `201`: `{ paymentId, checkoutRequestId, status: "pending", customerMessage }`

### `POST /api/v1/payments/callback`
Daraja payment callback (no auth). Idempotent — duplicate callbacks are no-ops.

**Response** `200`: `{ ResultCode: 0, ResultDesc: "Accepted" }`

### `GET /api/v1/payments/:id`
Payment status. Requires authentication.

---

## Vendors (`/api/v1/vendors`)

### `POST /api/v1/vendors/profile`
Create/update vendor profile. Requires vendor role.

**Body:** `{ displayName, city, bio?: { en, sw } }`

### `GET /api/v1/vendors/me`
Own vendor profile. Requires vendor role.

### `POST /api/v1/vendors/kyc`
Submit KYC note. Requires vendor role.

**Body:** `{ note: string }`

### `GET /api/v1/vendors/products`
List vendor's products. Requires vendor role.

### `POST /api/v1/vendors/products`
Create product (requires verified vendor). Requires vendor role.

**Body:** `{ category, name: { en, sw }, description?, priceKes, stock, imageUrl? }`

### `PATCH /api/v1/vendors/products/:id`
Update product fields. Requires vendor role.

### `GET /api/v1/vendors/orders`
Vendor's orders. Requires vendor role.

### `GET /api/v1/vendors/earnings`
Held/released/refunded totals. Requires vendor role.

---

## Admin (`/api/v1/admin`)

All require `operations` role.

---

## DUKASURE AI (`/api/v1/ai`)

### `POST /api/v1/ai/chat`

Submit a marketplace or buyer-support message. The endpoint supports authenticated Firebase users and guest sessions.

**Headers**
- `Authorization: Bearer <Firebase ID token>` for private tools and authenticated conversation history.
- `x-ai-guest-id: <opaque-session-id>` for an unauthenticated conversation.
- `Accept: text/event-stream` for streamed SSE delivery.

**Body**
```json
{
  "conversationId": "uuid-or-omit",
  "message": "Find me headphones under KES 5000",
  "context": {
    "page": "/explore",
    "productId": "uuid-or-omit"
  }
}
```

The JSON response contains `conversationId`, `message`, real `products`, real `orders`, source references, and executed tool names. SSE emits `delta` events followed by `done`.

### `GET /api/v1/ai/conversations`

List the signed-in user's conversations. Requires authentication.

### `GET /api/v1/ai/conversations/:id`

Retrieve a conversation owned by the authenticated user or matching guest session.

### `DELETE /api/v1/ai/conversations/:id`

Archive a conversation owned by the authenticated user or matching guest session.

### `POST /api/v1/ai/conversations/:id/feedback`

Submit a -1 or 1 message rating and optional feedback. Requires authentication.

### `POST /api/v1/ai/support/escalate`

Create a support ticket.

**Body**
```json
{
  "conversationId": "uuid-or-omit",
  "category": "payment",
  "subject": "Payment status help",
  "description": "My STK Push is pending for order...",
  "orderId": "uuid-or-omit"
}
```

Order references are ownership-checked for authenticated buyers.

### `GET /api/v1/admin/vendors`
Vendor verification queue.

### `PATCH /api/v1/admin/vendors/:id/verify`
Approve/reject vendor. **Body:** `{ status: "verified" | "rejected", note? }`

### `GET /api/v1/admin/listings`
Listing moderation queue.

### `PATCH /api/v1/admin/listings/:id/moderate`
Approve/reject/archive listing. **Body:** `{ status: "approved" | "rejected" | "archived" }`

### `GET /api/v1/admin/transactions`
Payments + escrows (last 100 each).

### `GET /api/v1/admin/audit`
Audit log (last 200 events).

---

## Disputes (`/api/v1/disputes`)

### `POST /api/v1/disputes/orders/:orderId`
Open a dispute (buyer only). Freezes escrow, cancels auto-release.

**Body:** `{ reason, description, evidence?: string[] }`

### `GET /api/v1/disputes/orders/:orderId`
List disputes for an order.

### `PATCH /api/v1/disputes/:id`
Resolve dispute (ops only). **Body:** `{ resolution: "release" | "refund", note }`

---

## Notifications (`/api/v1/notifications`)

### `GET /api/v1/notifications`
List user's notifications.

### `PATCH /api/v1/notifications/:id/read`
Mark notification as read.

### `POST /api/v1/notifications/read-all`
Mark all as read.

---

## Delivery & Auto-Release (orders)

### `POST /api/v1/orders/:id/delivery-otp`
Generate delivery OTP (vendor/ops). Sets order to `out_for_delivery`.

### `POST /api/v1/orders/:id/confirm-delivery`
Confirm delivery with OTP (buyer). Sets `auto_release_at = now() + 72h`. Freezes if dispute open.

**Body:** `{ otp: "123456" }`

### `POST /api/v1/orders/process-auto-releases`
Process expired escrows (ops). Releases funds for orders past deadline with no open dispute.
