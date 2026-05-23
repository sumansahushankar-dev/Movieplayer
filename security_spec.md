# AnimeVerse Security Specification

## 1. Data Invariants

- **Ownership Locking**: A user can only write or modify their own user document, except for an authorized `admin` document query.
- **Strict User Role Mutability**: A standard user cannot alter their own `role` field on update or set it to anything other than `user` during creation. Role promotions/demotions are strictly restricted to admin lookups or internal database operations.
- **Secure Comments Input**: Creating a comment scales within an authenticated bounds checker. Users must match their author UID, and comment size is strictly bounded (<1000 characters).
- **System Announcements**: Modifiable strictly by identified and authenticated root-level admins (checking the relational user role).

## 2. The "Dirty Dozen" Threat Payloads (Red Team Scenarios)

1. **Self-Promotion Exploit**: User updates their profile with `"role": "admin"`.
   - *Result*: `PERMISSION_DENIED` - standard profile updates restrict affected keys, preserving immutable roles.
2. **Comment Impersonation**: Signed-in user modifies a comment but supplies another user's `userId`.
   - *Result*: `PERMISSION_DENIED` - creation validates that `userId == request.auth.uid`.
3. **Admin Panel Scraping**: Reading other users' PII data.
   - *Result*: `PERMISSION_DENIED` - reads to `/users/` are bounded to self or active authenticated admins.
4. **Anomalous Document Injections**: Adding undefined giant fields to a profile document.
   - *Result*: `PERMISSION_DENIED` - key bounds require `keys().size() <= 10`.
5. **Anime Meta Manipulation**: Unauthenticated or normal user attempts to publish a new Anime on the streaming list.
   - *Result*: `PERMISSION_DENIED` - write is gated behind root `isAdmin()` check.
6. **Trailer Deletion Attempt**: Normal viewer attempts to delete an anime.
   - *Result*: `PERMISSION_DENIED` - write is gated behind root `isAdmin()` check.
7. **Phantom Episodes insertion**: Standard user posts an episode URL maliciously.
   - *Result*: `PERMISSION_DENIED` - write requires `isAdmin` privilege.
8. **Comment spam injection**: Modifying historical messages of other commentators.
   - *Result*: `PERMISSION_DENIED` - update matches on author ID or admin privileges.
9. **Announcement hijack**: A user creates custom announcements.
   - *Result*: `PERMISSION_DENIED` - restricted to `isAdmin()`.
10. **ID Poisoning Attack**: Passing a corrupt 128KB string as an document ID.
    - *Result*: `PERMISSION_DENIED` - ID validation logic or database size limits lock this down.
11. **Bypassing App Logic via Direct Writes**: Bypassing client UI forms to directly set `"favorites": []` on someone else's document.
    - *Result*: `PERMISSION_DENIED` - restricted to matching authentic owner.
12. **Malicious Role Purge**: Standard user attempts to delete their user document to bypass user profile limits.
    - *Result*: `PERMISSION_DENIED` - deletion restricted to admin lookup.
