# WorldNest Market Security Specification

## 1. Data Invariants
1. **User Profile Ownership & PII Isolation**: A `users/{userId}` document contains PII (`email`, `phone`, `shippingStreet`, `shippingCity`, `shippingPostalCode`). Only the authenticated verified owner (`request.auth.uid == userId`) can `get`, `create`, or `update` their own profile. Blanket `list` on `/users` is denied.
2. **Wishlist Master Gate**: A `users/{userId}/wishlist/{productId}` document can only exist when the parent `/users/{userId}` document exists and `userId == request.auth.uid`. `productId` must be a valid integer (`>= 1 && <= 100`).
3. **Order Ownership & Terminal State Locking**: An `orders/{orderId}` document can only be `get`, `list`, `create`, or `update`d by the authenticated verified user whose `uid` matches `userId`. Once an order reaches `status == 'delivered'`, further status modifications are permanently locked.
4. **Strict Key & Size Enforcement**: Every collection enforces exact `hasAll` + `hasOnly` key allowlists on creation and `affectedKeys().hasOnly(...)` on update, preventing shadow fields and oversized string injection.
5. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`; `createdAt` and `userId`/`uid` are immutable after creation.
6. **Review Integrity**: Product reviews in `/reviews/{reviewId}` are publicly readable (`get`, `list`), but creation requires a verified signed-in user matching `userId`, rating bounded `1..5`, and deletion restricted to the review author.

## 2. Dirty Dozen Adversarial Payloads
1. **Profile Shadow Field**: Creating `/users/u1` with `{ ..., isAdmin: true }` -> `PERMISSION_DENIED`.
2. **Profile Identity Spoof**: User `u2` creating `/users/u1` or setting `uid: "u1"` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: User `u2` reading `/users/u1` -> `PERMISSION_DENIED`.
4. **Unverified Email Write**: User with `email_verified: false` creating `/users/u1` -> `PERMISSION_DENIED`.
5. **Wishlist Orphan Write**: Creating `/users/u1/wishlist/1` when `/users/u1` does not exist -> `PERMISSION_DENIED`.
6. **Order Identity Spoof**: User `u2` creating an order with `userId: "u1"` -> `PERMISSION_DENIED`.
7. **Order Forged Timestamp**: Creating an order with client-forged `createdAt` != `request.time` -> `PERMISSION_DENIED`.
8. **Order Terminal State Bypass**: Updating an order with `existing().status == 'delivered'` -> `PERMISSION_DENIED`.
9. **Order Unbounded Items Array**: Creating an order with `items.size() > 20` or empty `items` -> `PERMISSION_DENIED`.
10. **Order Query Scraping**: User `u2` listing `/orders` without `where('userId', '==', 'u2')` -> `PERMISSION_DENIED`.
11. **Review Rating Out of Bounds**: Creating a review with `rating: 99` or `rating: 0` -> `PERMISSION_DENIED`.
12. **ID Poisoning**: Creating `/orders/<150-char-invalid-id>` -> `PERMISSION_DENIED`.
