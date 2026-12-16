# Venue Access

**Every event teaches the next one.** Venue Access turns verified accessibility issues from past events into practical, source-linked checks for future event teams.

**Stack:** Next.js · React · TypeScript · Hindsight Cloud · Google OAuth · optional Resend

[Problem and solution](#problem-statement-and-solution) · [Screenshots](#mobile-screenshots) · [Architecture](#architecture) · [Working flow](#end-to-end-workflow) · [Run locally](#run-locally) · [Verification](#verification-and-limitations)

## Problem statement and solution

Volunteer teams rotate, and an important observation, such as a locked accessible entrance, can disappear into a shift note. Copying the old workaround is also risky: the alternate route may not be open today.

Venue Access connects staffing, incident verification and next-event planning. A volunteer reports what happened within an assigned shift. The event organizer verifies the observed outcome. The system retains the verified report in a **venue-specific Hindsight bank**. When a later event is planned, it recalls that venue's records, filters candidates by event context, and uses Hindsight to rank eligible source IDs. Relevant memories become actionable rechecks. **Access Replay** explains the source and distinguishes the past outcome from today's task.

**Example:** If the east entrance was locked at a Saturday event and staff confirmed that a different route worked, a later matching Saturday checklist adds an entrance recheck. It does not tell staff that the alternate route is currently accessible. Another venue does not get the Harbor report.

## Mobile screenshots

Captured from the running Venue Access app at a **390 px mobile browser viewport**. The organizer, volunteer and checklist screens use synthetic demo data. These are web screenshots, not a claim that the Android APK was run.

| 1. Mobile sign-in | 2. Organizer calendar |
| :---: | :---: |
| <img src="docs/screenshots/01-mobile-sign-in.png" alt="Venue Access mobile sign-in with cursive wordmark, an orange backdrop, a translucent card, and a Google sign-in button" width="300"> | <img src="docs/screenshots/02-organizer-calendar.png" alt="Organizer mobile workspace with the event calendar and role-specific navigation" width="300"> |
| Approved white opening settles onto the glass sign-in screen. | View separate venue events, staffing, reports, and checklists. |

| 3. Volunteer report | 4. Memory checklist and Access Replay |
| :---: | :---: |
| <img src="docs/screenshots/03-volunteer-report.png" alt="Volunteer mobile screen showing the Entry zone, a reported entrance issue, and personal report history" width="300"> | <img src="docs/screenshots/04-checklist-access-replay.png" alt="Next-event checklist showing one historical entrance check and the expanded source report in Access Replay" width="300"> |
| Report an issue within an accepted shift and assigned zone. | A verified sample incident adds a recheck at the next event. This screenshot uses local demo memory; Hindsight Cloud is supported separately. |

## Architecture

```mermaid
flowchart TB
  O["Organizer"] --> UI["Responsive Next.js / React workspace"]
  V["Volunteer"] --> UI
  Android["Android launcher / Custom Tab"] --> UI
  UI --> API["Same-origin API routes"]
  API <--> Auth["Google OAuth / verified email"]
  API --> Roles["Session and role checks"]
  Roles --> Data["Single-server operations store"]
  Roles --> Notice["In-app inbox / optional Resend"]
  Roles --> Policy["Verified-report and checklist rules"]
  Policy --> Adapter{"Memory mode"}
  Adapter -->|Cloud| H["Hindsight: one bank per venue"]
  Adapter -->|Local| L["Separate local demo memory"]
  Policy --> Replay["Checklist and Access Replay"]
```

**System boundaries.** The app owns session identity, event and invite authorization, report verification, and safety rules. Hindsight stores and recalls eligible venue observations; it does not grant access or certify accessibility. Email and Hindsight credentials stay on the server. The Android project launches the same web workspace rather than duplicating the backend.

## End-to-end workflow

1. **Organizer:** Sign in, add a venue (name and city), create an event (start and end), and set its capacity. Real accounts start with an empty calendar. Filter by venue when several events share a date. Add custom zones such as Registration Desk or Accessible Parking.
2. **Roster:** Export Google Forms responses from Sheets as CSV and paste the email list into the volunteer import. The app does not automatically connect to Forms. Set the volunteer's zone and shift and send an in-app invitation. If configured, send a notification email from the pending invitation.
3. **Volunteer:** Sign in with the exact verified email. Open the account inbox, accept or decline, then view only their confirmed shift, assigned checks and own reports. Refresh the inbox to load updates. Organizer staffing shows open, pending and confirmed counts. Overlapping assignments are blocked; only the organizer can adjust capacity.
4. **Event operations:** Report a problem under the assigned zone. The organizer sees it under Needs attention, confirms the observed outcome and chooses Verify and save. Unverified reports never go to Hindsight.
5. **Next event:** Generate a new checklist. For a matching event, **Access Replay** links the historical report to today's recheck. Tasks completed in the previous event stay completed only in that event.

```mermaid
sequenceDiagram
    actor O as Organizer
    actor V as Volunteer
    participant A as Venue Access
    participant H as Hindsight
    O->>A: Create venue and event, then assign shift and zone
    A-->>V: Deliver account-bound invitation
    V->>A: Accept invite with matching verified identity
    V->>A: Report accessibility issue in assigned zone
    Note over A: Unverified report stays in workspace
    O->>A: Verify the observed outcome
    A->>H: Retain verified report in venue bank
    O->>A: Generate later event checklist with memory enabled
    A->>H: Recall venue history; rank eligible source IDs
    H-->>A: Return ranked source IDs
    A-->>O: Standard checks, source-linked rechecks and Access Replay
```

### Memory policy

1. **Retain:** Only a verified outcome qualifies. Keep a source ID so retries can refer to the same report.
2. **Recall:** Read from the current venue's bank only. No historical checks are applied when memory is off.
3. **Match and rank:** Apply event timing and role/zone context before ranking eligible records.
4. **Explain:** Present the original evidence and an instruction to recheck, never a guarantee that a former workaround still works.

### What makes this workflow different

| Design choice | Why it matters |
| --- | --- |
| Verified reports only | A volunteer can capture what they saw immediately, but a draft is not trusted as venue memory until the organizer records the confirmed outcome. |
| Event-specific assignments and venue-specific memory | A volunteer's assignment belongs to one shift and event. A verified venue lesson can carry forward without leaking into another venue. |
| Explainable rechecks | Access Replay shows which incident triggered a check and why staff should verify it again, instead of presenting an unexplained recommendation. |
| Memory on/off comparison | Standard checks remain available when memory is off. This makes it easy to see which extra checks came from earlier observations. |
| Credential-free local mode | Review the full workflow with synthetic data before setting up Google, Hindsight Cloud, or optional email. |

### Expected outcomes

| Scenario | Expected outcome |
| --- | --- |
| Harbor, later Saturday, memory off | Standard checks only. |
| Harbor, later Saturday, memory on | Standard checks plus the verified Harbor entrance report. |
| Cedar, memory on | Harbor report is not recalled into Cedar's checklist. |
| Volunteer report awaiting verification | Not eligible for retention or future checklists. |
| A new volunteer or event | New assignments and task status; only eligible venue lessons carry forward. |

## Run locally

Requires **Node.js 22+** and **npm**. Verify your installation with `node --version` and `npm --version`.

Clone the project with Git:

```shell
git clone https://github.com/Chanikya-Sanapala/VenueAccess.git
cd VenueAccess
```

Or choose **Code → Download ZIP** on GitHub, extract it, and open a terminal in the folder containing `package.json`. Then install the locked dependencies and start the development server:

```shell
npm ci
npm run dev
```

Open <http://localhost:3000>. The opening screen has no event fixtures. Choose **Open local workspace** for synthetic accounts, or **Try the memory walkthrough** for the isolated retain/recall example. Use different browser profiles or switch between demo accounts. Demo mode is localhost-only and must not be exposed publicly.

```shell
npm run typecheck
npm run build
npm test
npm run check:release
npm run audit:release
```

## Configure a real workspace

Copy `.env.example` to `.env.local` and use your own server-side credentials. Never commit the local file or paste secrets into a form submission. You do not need to deploy to exercise the local project.

| Setting | Purpose |
| --- | --- |
| `ACCESSLOOP_AUTH=google` | Enables verified Google accounts and hides synthetic accounts and fixtures. |
| `ACCESSLOOP_ORIGIN` | Exact app origin; for example, `http://localhost:3000` locally or your HTTPS URL. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth Web client credentials. Register `<origin>/api/google` as the exact redirect URI. |
| `ACCESSLOOP_ORGANIZERS` | Comma-separated Google-verified organizer emails. Each organizer manages their own venues and events. |
| `ACCESSLOOP_SESSION_SECRET` | Random session-signing secret, at least 32 characters. |
| `ACCESSLOOP_DATA_KEY` | A different randomly generated 32-byte key in 64-character hexadecimal for encrypting operations data. |
| `ACCESSLOOP_MODE=hindsight` | Enables the Hindsight adapter instead of the local memory file. |
| `HINDSIGHT_API_KEY`, `HINDSIGHT_BASE_URL`, `HINDSIGHT_BANK_PREFIX` | Server-side Hindsight credentials and bank namespace. The existing `accessloop-demo` prefix works with prepared Harbor and Cedar fixtures. For the real workspace, use a dedicated prefix. |
| `RESEND_API_KEY`, `ACCESSLOOP_EMAIL_FROM` | Optional email delivery from a verified sender; the in-app invitation works without it. |
| `ACCESSLOOP_OPS_FILE` | Optional path on durable storage for the encrypted workspace. |

Generate the two application secrets locally using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`, once per key. Restart Next.js after changing environment variables. See [Google OAuth documentation](https://developers.google.com/identity/protocols/oauth2/web-server), [Hindsight bank provisioning](https://docs.hindsight.ai/api-reference/create-or-update-bank/) and [Resend](https://resend.com/docs/api-reference/emails/send-email).

**Email identity:** A volunteer signs in with Google, and the server requires Google's `email_verified` flag before it grants a session. The email must match the invitation. There is no separate password or email OTP. Sending an invite email does not grant access, and forwarding the link does not let another Google account accept it.

## Stack and storage

- **Next.js App Router, React, TypeScript** for the frontend and Node.js route handlers.
- **CSS and inline SVG** for the handwritten Venue Access wordmark, translucent surfaces, and opening reveal. Plus Jakarta Sans is self-hosted under OFL; its license is in public/fonts. A tap-friendly navigation dock links the organizer and volunteer sections on phones. A white wipe leads into the handwritten wordmark and staggered sign-in content. No resizing splash or animation library. Supports reduced motion and reduced transparency.
- **Google OAuth with PKCE**, HMAC-signed session cookies and verified-email invite ownership.
- **Hindsight Cloud REST** for venue-specific retain, recall and reflect. Application filters decide eligibility before reflect ranks source IDs.
- **Resend** for optional, organizer-triggered email. Provider acceptance is not a delivery receipt.
- **Filesystem persistence on a single server:** AES-256-GCM-encrypted workspace records in Google mode; separate local data for testing. There is no public database or password table.
- **Node test runner:** HTTP tests exercise validation, authorization, invite ownership, memory isolation and mocked Cloud behavior.

### Source map

| File | Responsibility |
| --- | --- |
| `app/page.tsx`, `app/brand.tsx`, `app/style.css` | Landing, brand and shared visual system |
| `app/operations/page.tsx` | Organizer and volunteer interfaces |
| `app/walkthrough/page.tsx` | Opt-in local memory walkthrough |
| `app/api/google/route.ts`, `lib/session.ts` | OAuth, state/PKCE and signed sessions |
| `app/api/operations/route.ts`, `lib/operations.ts` | Invite, venue and event workflow, role rules and persistence |
| `lib/memory.ts` | Verified report handling, per-venue bank, matching, and checklist citations |
| `next.config.ts`, `lib/throttle.ts`, `SECURITY.md` | Browser headers, local throttles, and deployment boundaries |

### Opening motion and glass

The latest opening uses an orange-and-white palette. Custom SVG pen strokes write **Venue** and then **Access**. A full-viewport soft white wipe, based on the supplied ICOMAT motion reference, starts on the orange backdrop. The first pen stroke begins as the white wipe clears. The card transition overlaps the closing signature rather than holding on a blank screen. The glass card is translucent with restrained warm tint. The label, wordmark, description, and sign-in action then fade in as separate stages; the card never zooms. The combined sequence settles around 5 seconds. Keyboard navigation or Escape skips the introduction; reduced-motion preferences bypass it.

## Android Studio launcher

Open [android/README.md](android/README.md) for a local device/emulator walkthrough, SDK setup, Gradle commands and HTTPS configuration. Android reuses the Venue Access web UI in a browser-backed Custom Tab; it is not a separate native implementation of the server or dashboard. A release APK and emulator run were not verified.

## Verification and limitations

- **Local application:** Release checks exercised seven test suites, and a mobile-width browser run covered organizer invitation, volunteer acceptance and checklist behavior. The screenshot gallery uses synthetic data.
- **Hindsight Cloud:** The live Harbor and Cedar walkthrough on December 16, 2026 demonstrated same-venue recall and no Harbor recall in Cedar. Repeating that test on this checkout requires your own credentials.
- **Integration boundaries:** Google sign-in and email are tested with substitutes; live Google sign-in and actual email delivery were not verified for this build. No public deployment is bundled.

Past observations inform verification; they do **not** certify that a route is currently accessible. Do not enter attendee names, medical information or contact details in reports. Report text can be sent to Hindsight; volunteer identities remain in the workspace store. A single durable server is required with this storage design. For larger deployments, use private transactional storage, distributed rate limits, monitoring and backups. Read [SECURITY.md](SECURITY.md) before hosting.

See [RELEASE.md](RELEASE.md) for verification commands and release checks, and [SECURITY.md](SECURITY.md) for data handling and hosting boundaries. [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) informed UI consistency and accessibility; [ICOMAT](https://www.icomat.co.uk/) was a motion reference. The branding, SVG and layouts are original to Venue Access.
