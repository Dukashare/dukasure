# DUKASURE AI permissions matrix

| Capability | Guest | Buyer | Vendor | Operations/admin |
|---|---:|---:|---:|---:|
| Approved product search, details, comparison, quality grades | Yes | Yes | Yes | No AI access |
| Verified public vendor search/profile | Yes | Yes | Yes | No AI access |
| Public policy and FAQ search | Yes | Yes | Yes | No AI access |
| Buyer own orders, payment, delivery | No | Own account only | No | No AI access |
| Vendor profile, listing, inventory, orders, earnings | No | No | Own vendor only | No AI access |
| Create a support ticket | No | Explicit request; own account/order | Explicit request; own account/order | No AI access |
| Read another user's or vendor's private data | No | No | No | No AI access |
| Change payment, escrow, order, delivery, dispute, verification, role, or financial state | No | No | No | No AI access |
| Administrative tools or database operations | No | No | No | Not implemented |

Authorization is based on the `ApiUser` populated by Firebase token verification and the database role, never on a role claimed in chat. Tool definitions are filtered before each Cohere request and `executeAiTool` repeats the role check before dispatch.

Buyer order queries constrain by `buyer_id = authenticated user ID`. Vendor queries constrain through `vendors.owner_user_id = authenticated user ID`; vendor order results omit buyer identifiers. Support tickets require an owned conversation, and an attached order must belong to that buyer/vendor.
