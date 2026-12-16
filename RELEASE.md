# Release checks and rollout

The approved white opening is unchanged in this security release. The source archive includes the web app and the Android Studio launcher; it is not a hosted deployment or an APK.

## Reproduce the checks

```bash
npm ci
npm run check:release
npm run build
npm test
npm run audit:release
```

The source check rejects local credential files and common credential patterns without printing matched values. It does not inspect Git history or guarantee that every secret format can be recognized. The dependency audit uses the npm vulnerability advisory registry. A packaged CI workflow runs these checks after pushing to GitHub, plus a debug Android build.

## What's protected

| Concern | This build |
|---|---|
| Account identity | Google OAuth code flow, PKCE, state check, and verified email. Passwords are not stored by this app. |
| Session cookie | Signed, HttpOnly, SameSite=Lax, expires after eight hours; Secure on HTTPS. Clearing the cookie logs out this browser. Review token revocation and short session TTLs before a broad rollout. |
| Roles and response scope | Event ownership on the server, recipient-only invites, verified report gate, volunteer-only data, and separate Hindsight banks. |
| Request tampering | Exact origin checks, strict per-action allowed fields/types, bounded JSON body, and server-side validation for capacities, date/time, zone and resource scope. |
| Browser hardening | Per-request script nonce, no arbitrary inline scripts in production, restricted origins, no framing, content-type and referrer protections, no-store document responses, and HTTPS policy for a configured public origin. Inline CSS is allowed for framework styles. |
| Data protection | In Google mode, workspace records, locally persisted memory and the security event log are encrypted with AES-GCM. Separate keys derived from the data key protect the new memory and audit record formats. Demo-mode data remains plain test data on localhost. |
| Audit and rate limits | Local security events avoid raw keys, passwords, tokens, report text, and raw user email. Actor labels are keyed hashes where applicable. Authorization rules and rate limits apply before relevant mutations. Throttling is per server process, not a public bot-defense guarantee. |
| SQL and uploads | No SQL database or file-upload endpoint is included. CSV import is bounded text, and rendered report text is escaped by React. If a database is added, use parameterized queries and least-privilege access. |
| Hindsight | Only staff-verified incident notes are retained. Records are scoped before ranking. A report uses its incident ID as the retention ID, so a retry does not create a second local memory record. Don't include attendee identity or medical details in reports. |

Keep `.env.local`, app data, Android `local.properties`, and signing keys outside source control and outside submission archives. If a secret was ever shared or committed, revoke it at the issuer; deleting it from the current file is insufficient.

## Before a public deployment

1. Configure an HTTPS origin, a durable volume, strong independent session/data secrets, edge rate limiting and monitoring. Deploy as **one Node server** with the included file store; use shared transactional storage and distributed limits before deploying replicas.
2. Save the same encryption key across restarts. Back up encrypted files securely. Prior demo data is not automatically copied into the live workspace. When changing from a prior live local-memory plaintext file, keep the old file private; this version defaults to a separate encrypted file and does not silently migrate it.
3. Test a real Google OAuth organizer and volunteer with their corresponding verified emails. Confirm a real email reaches the approved test inbox. Set a verified Resend sender and use the shortest practical access/retention settings.
4. Verify that Hindsight is configured with its production prefix and scoped credentials, then repeat the verified-recheck test across two venues.
5. Build the Android launcher in Android Studio with API 35 and run it on an emulator/device against the intended server. See [Android instructions](android/README.md). Do not advertise a tested APK before this succeeds.
6. Review the actual hackathon submission form on the day of submission, then attach the source/archive and other requested materials. No submission has been made by this project.

Live Hindsight retention, recall and separate-venue behavior were observed on the earlier build configured by the owner. The latest suite tests Hindsight and Google/Resend integrations against local provider substitutes. No real email was sent during the tests. An Android SDK/Gradle download was not available in the cloud environment; Android source and setup instructions are included.
