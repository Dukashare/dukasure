# DUKASURE AI tool allowlist

The backend exposes only these read-only or explicitly gated tools to Cohere. All arguments are parsed with strict Zod schemas. Tool usage and authorization denials are logged with tool name, role, and outcome only; arguments and personal/financial data are never logged.

## Public tools

| Tool | Data access |
|---|---|
| `search_products` | Approved listings from verified vendors; includes approved grade prices, stock, and MOQ |
| `get_product_details` | One approved listing and its approved grades |
| `compare_products` | Up to five approved listings |
| `search_vendors` | Verified public vendor profiles |
| `get_public_vendor_profile` | One verified public profile and approved listing count |
| `get_marketplace_policy` | Public and role-appropriate approved knowledge |
| `search_marketplace_faq` | Public and role-appropriate approved knowledge |

## Buyer-only tools

| Tool | Authorization |
|---|---|
| `get_my_orders` | `role = buyer`; filters by the authenticated buyer ID |
| `get_order_status` | `role = buyer`; filters by order ID and authenticated buyer ID |
| `get_payment_status` | Same ownership constraint; read-only payment/escrow state |
| `get_delivery_status` | Same ownership constraint; read-only order state |
| `create_support_ticket` | Buyer role, owned conversation/order, and explicit human-support request |

## Vendor-only tools

| Tool | Authorization |
|---|---|
| `get_vendor_profile` | `role = vendor`; profile selected by authenticated owner ID |
| `get_vendor_listings` | `role = vendor`; listings selected by authenticated owner ID |
| `get_vendor_orders` | `role = vendor`; vendor ownership join; buyer identifiers omitted |
| `get_vendor_earnings` | `role = vendor`; escrow totals selected by authenticated owner ID |
| `create_support_ticket` | Vendor role, owned conversation/order, and explicit human-support request |

## Not allowlisted

There are no tools for administrative operations, arbitrary SQL/HTTP/shell, order creation or cancellation, payment initiation/state changes, refund, escrow release/freeze, payout, delivery confirmation, dispute resolution, vendor approval, role changes, or listing/inventory mutation. Operations users receive HTTP 403 for AI chat and no AI tools.
