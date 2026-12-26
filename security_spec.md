# ScanMakan Firestore Security Specification

## 1. Data Invariants

1. **Owner Authorization**: Only the verified restaurant owner (`katrin2361@gmail.com` with `email_verified == true`) can create/update/delete `/menu`, `/promos`, `/settings`, create/delete `/tables`, list `/orders`, update order statuses, delete orders, or reset the system.
2. **Public QR Catalog Read**: Guests scanning a table QR code without logging in may read `/settings/outlet`, `/tables`, `/menu`, and active `/promos` (`resource.data.active == true`).
3. **Order Integrity & Privacy**:
   - Guests can `create` a new `/orders/{orderId}` only with valid schema, bounded `items` array (`1..30`), non-negative monetary values, `total >= 0`, `status == 'baru'` (or `'diproses'` only if auto-confirm is enabled on `/settings/outlet`), and `createdAtServer == request.time`.
   - Guests CANNOT `list` `/orders` (preventing scraping of other diners' orders or names).
   - Guests can `get` a single order only by knowing its unguessable document ID (for live status tracking on their phone).
   - Guests CANNOT update or delete orders after creation.
4. **Table Scan & Occupancy Sync**:
   - Guests may only update `/tables/{tableId}` to either: (a) increment `scans` by exactly `1`, OR (b) set `occupied == true` and `orderId` to an order created in the same atomic batch (`existsAfter`).
5. **Terminal Order Locking**: Once an order reaches `status == 'selesai'`, non-admin edits are impossible; only `isAdmin()` can manage/delete it.
6. **Strict Keys & Size Limits**: Every document write validates `hasAll`, `hasOnly`, data types, string lengths, and bounded list sizes (`<= 30`). No shadow fields allowed.

## 2. Dirty Dozen Adversarial Payloads

1. Unauthenticated `list` on `/orders` -> **DENIED**
2. Unauthenticated `create` on `/orders` with `status: "selesai"` (skipping kitchen queue) -> **DENIED**
3. Unauthenticated `create` on `/orders` with extra ghost field `isAdmin: true` -> **DENIED**
4. Unauthenticated `create` on `/orders` with `items: []` (empty order) -> **DENIED**
5. Unauthenticated `create` on `/orders` with `total: -50000` -> **DENIED**
6. Unauthenticated `create` on `/orders` with forged `createdAtServer` (not `request.time`) -> **DENIED**
7. Unauthenticated `update` on `/orders/{orderId}` changing `status` -> **DENIED**
8. Unauthenticated `create` on `/menu/{menuId}` -> **DENIED**
9. Unauthenticated `delete` on `/tables/{tableId}` -> **DENIED**
10. Unauthenticated `update` on `/tables/{tableId}` changing `area` or `active` -> **DENIED**
11. Authenticated user with matching email but `email_verified: false` attempting admin write -> **DENIED**
12. Path variable ID poisoning (1,500-char document ID or invalid characters) -> **DENIED**
