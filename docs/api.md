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
