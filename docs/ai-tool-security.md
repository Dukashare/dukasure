# DUKASURE AI tool security

**Boundary:** AI tools are read-only for orders and finances. Refunds, payouts, escrow release, dispute decisions and order changes remain in controlled marketplace workflows.

## Tool groups and current exposure

| Group | Exposed tools | Authorization |
|---|---|---|
| Public marketplace | `search_products`, `get_product_details`, `compare_products`, `get_marketplace_policy`, `search_marketplace_faq` | Only approved listings from verified vendors; policy results audience-filtered. |
| Authenticated buyer | `get_my_orders`, `get_order_status`, `get_payment_status`, `get_delivery_status` | Buyer role required in executor; private queries constrain by `buyer_id = req.user.id`. |
| Vendor | None | No vendor assistant tools. |
| Admin/operations | None | No admin assistant tools. |
| Mutations | None | No model tool for order or financial mutation. Human support escalation is a separate explicit API route/UI action. |

## Enforcement layers

1. API validates bounded chat input, optional Firebase identity and conversation ownership.
2. Cohere receives only a fixed tool schema; strict tool mode is enabled.
3. Executor uses a server-side switch allowlist. Unknown tool names fail closed.
4. Each tool parses JSON and applies a strict Zod object schema before database access.
5. Buyer data queries scope by authenticated buyer ID; caller/model arguments cannot supply a buyer ID.
6. SQL values are parameterized and result projections omit buyer address/contact and payment secrets.
7. Tool and user content are treated as untrusted prompt context. No SQL, HTTP, filesystem or code-execution tools exist.

Strict Cohere schemas must each declare at least one `required` field. The regression test checks this invariant. Server validation remains necessary even with Cohere strict output. See [Cohere structured tool constraints](https://docs.cohere.com/v2/docs/tool-use-parameter-types).

## Conversations, deletion, and user-supplied instructions

Conversation reads, chat continuation and deletion require matching user ownership or the guest-session header. A guest ID is caller-chosen and stored in browser session storage; it is a weak pseudonymous boundary, not authentication. Do not put private order data into a guest chat. Authenticated buyers are required for private data tools.

Delete performs a database `DELETE`; conversation messages and feedback cascade-delete, while a support ticket remains with a null conversation reference. No retention expiry job exists yet. Prompt injection cannot grant a new tool or alter SQL authorization, but the model can still produce incorrect prose; answers must remain grounded in tool output and policies.

## Prohibited operations

The assistant cannot execute or decide refunds, payouts, escrow release/freeze, dispute outcomes, vendor verification, account permission changes, or order creation/cancellation. It may explain persisted payment/order status, explain approved policy, and direct the user to the appropriate workflow or explicit human-support action.

## Remaining security verification

Run disposable PostgreSQL/Firebase tests for unauthenticated private-tool calls, buyer A/B cross-ownership, vendor/admin access, guessed conversation IDs, guest isolation, delete cascade, invalid/extra tool properties, prompt injection, database failure, and rate-limit behavior. Review the support route's independent abuse limits and guest-session risk before public launch.
