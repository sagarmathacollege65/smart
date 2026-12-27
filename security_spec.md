# Security Specification — Citizen Services Firestore RBAC

## 1. Data Invariants
1. **Identity Integrity**: Every document in `citizenApplications` MUST have `applicantUid == request.auth.uid` on `create`. `applicantUid`, `createdAt`, `refId`, `categoryId`, `serviceId`, `requiresMunicipality`, and `isDemoData` are immutable after creation.
2. **State Machine Integrity**:
   - Citizens may only create applications with `status == 'submitted'` and `contributionPointsAwarded == 0`.
   - Citizens may only update their own application when `existing().status == 'correction_requested'`, transitioning strictly back to `'submitted'`, and may only modify `notes`, `locationDetails`, `formFields`, `checkedDocuments`, `uploadedDocuments`, `status`, and `updatedAt`.
   - Ward Officers (or Admin) may transition `submitted` / `ward_reviewing` → `ward_reviewing`, `correction_requested`, `forwarded_to_municipality`, or `approved` (only when `existing().requiresMunicipality == false`, or admin override).
   - Municipality Officers (or Admin) may transition `forwarded_to_municipality` → `approved` or `rejected` (or `correction_requested`).
   - Terminal states (`approved`, `rejected`) are locked against further non-admin updates.
3. **Role-Based Access Control (Zero Self-Elevation)**:
   - Nobody can write to `/admins/{uid}`, `/wardOfficers/{uid}`, or `/municipalityOfficers/{uid}` except a verified Admin (`coordinator.sagarmatha@gmail.com` with `email_verified == true` or existing `/admins/{uid}` doc).
   - Citizens cannot modify `contributionPoints` on `/citizenProfiles/{uid}` or `contributionPointsAwarded` on `/citizenApplications/{id}`.
4. **Strict Size & Payload Bounds**:
   - Every string field enforces `.size()` limits; no base64 binary blobs allowed in Firestore documents.
   - `checkedDocuments.size() <= 15`, `uploadedDocuments.size() <= 10`, `formFields.size() <= 15`.
   - Every document ID path parameter is validated with `isValidId()`.
5. **PII Isolation & Query Enforcement**:
   - `citizenApplications` has no blanket `isSignedIn()` reads or lists: citizens can only `get`/`list` where `resource.data.applicantUid == request.auth.uid`. Ward/Municipality officers and admins can read queues required for verification.
   - `citizenNotifications` can only be `get`/`list` where `resource.data.recipientUid == request.auth.uid` (or officer/admin).
   - `citizenProfiles` stores no email or phone number, and reads are restricted to owner or officers/admins.
6. **Temporal Integrity**:
   - `createdAt == request.time` on `create` and immutable on `update`.
   - `updatedAt == request.time` on `create` and `update`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: Citizen sets `applicantUid: "other-user-uid"`. -> Expected: `PERMISSION_DENIED`.
2. **Pre-Approved Status Injection**: Citizen creates application with `status: "approved"`. -> Expected: `PERMISSION_DENIED`.
3. **Self-Awarded Contribution Points on Create**: Citizen creates application with `contributionPointsAwarded: 50`. -> Expected: `PERMISSION_DENIED`.
4. **Shadow/Ghost Field on Create**: Citizen adds `"isVerified": true` or `"adminBypass": true`. -> Expected: `PERMISSION_DENIED`.
5. **Citizen Self-Elevating to Ward Officer**: Citizen calls `setDoc(/wardOfficers/{ownUid}, ...)`. -> Expected: `PERMISSION_DENIED`.
6. **Citizen Mutating Contribution Points Directly**: Citizen updates `/citizenProfiles/{ownUid}` setting `contributionPoints: 999`. -> Expected: `PERMISSION_DENIED`.
7. **State Shortcutting by Citizen**: Citizen updates own `submitted` application directly to `approved`. -> Expected: `PERMISSION_DENIED`.
8. **Terminal State Mutation**: Ward officer tries to change an already `approved` application back to `rejected`. -> Expected: `PERMISSION_DENIED`.
9. **Spoofed Admin Email (Unverified)**: Request has `email: "coordinator.sagarmatha@gmail.com"` with `email_verified: false`. -> Expected: `PERMISSION_DENIED`.
10. **ID Poisoning**: Creating document with 200-char ID or invalid characters (`../bad$id`). -> Expected: `PERMISSION_DENIED`.
11. **Value Poisoning / Resource Exhaustion**: Setting `notes` to a 5,000-character string or `uploadedDocuments` to 20 items. -> Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Non-officer citizen executes `list` query on `citizenApplications` without `where('applicantUid', '==', uid)`. -> Expected: `PERMISSION_DENIED`.

## 3. Red Team Audit Checklist
- Master Gate / Default-Deny catch-all present: YES.
- `isValid[Entity]` called on BOTH `create` and `update` (wrapping entire `update` block): YES.
- `request.resource` / `incoming()` never used in `read` or `delete`: YES.
- Every `string` checked with `.size()`: YES.
- Every `allow list` checks `resource.data` or trusted RBAC helper: YES.
- Every `email` admin check verifies `request.auth.token.email_verified == true`: YES.
- `affectedKeys().hasOnly(...)` on every action branch: YES.
- `request.time` enforced on `createdAt` / `updatedAt`: YES.
