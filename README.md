# Discipline waitlist website

An app-matched promotional site for the Discipline launch waitlist: source-supported benefits, actual component development previews, and one intentional email form. No build step, external fonts, analytics, browser storage, service worker or third-party runtime assets. See [RESEARCH.md](RESEARCH.md) for the research, claim and screenshot boundaries, and [VERIFICATION.md](VERIFICATION.md) for current qualification.

**Promotional revision deployed and verified, 27 November 2026:** `https://teejay.dev/discipline-website/`, GitHub Pages `main:/` with HTTPS enforced. Executable commit `fe95de61398bfb4a09087430d794dfd732117f48` was read back as built. Public HTML/CSS/tokens/JavaScript/icons/previews matched local qualified bytes; actual hosted mobile/desktop screenshots were inspected. The current controlled signup/duplicate/private-readback/removal evidence is in `VERIFICATION.md`.

Initial backend qualification, before this promotional revision, exercised the actual public form twice with one controlled reserved-domain address, verified exactly one private `discipline` record, independent Clarity enrollment, source/consent/365-day retention and persistence across service restart. Only controlled test rows were removed through the correct private CLI, then read back absent. Live exact CORS allow/deny, wrong-source rejection, direct-origin denial and sandbox/private-mode checks passed. Evidence is outside public source at `/home/hermes/workspace/product-sites-evidence/2026-11-27/`. These hosted checks are separate from the fixture-only local suite; no confirmation/launch email sending is implemented or activated.

## Pages and files

- `index.html` — identity, short pitch, planned Android/iOS labels and one email form.
- `privacy/index.html`, `support/index.html` — full waitlist policy and public support contact.
- `404.html` — project-prefix-safe recovery page.
- `tokens.css`, `assets/site.css` — locked app palette, native system type, ink controls and 10px control corners. Green is for focus and confirmed signup only.
- `assets/waitlist.js` — intentional signup handler; no automatic submission or retries.
- `assets/icon.png` — full official Discipline artwork resized, not the proof/contact sheet.
- `assets/android.svg`, `assets/apple.svg` — locally served platform marks, beside accessible text labels.
- `.nojekyll` — plain GitHub Pages output. No Actions workflow is required or included.
- `tests/smoke.test.mjs` — local Chromium tests and screenshots; all API responses are fixtures.

## Hosting paths

Canonical site: `https://teejay.dev/discipline-website/`.

Every local URL starts with `/discipline-website/`, including the CSS, JavaScript, icon, secondary links and 404 recovery. Publish the repository root as the GitHub Pages artifact. No CNAME or root-domain redirect is included.

For a manual loopback-only preview from the parent directory:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/discipline-website/`. Do not preview as `file://`; the site intentionally uses project-prefixed URLs. The preview command serves the parent directory, so do not expose it beyond loopback.

## Signup contract

The script sends one JSON `POST` to:

```text
https://clarity-api.tjagent.cc/discipline/v1/waitlist
```

```json
{"email":"test@example.com","source":"discipline","consent":true,"website":""}
```

Only exact HTTP `200` with JSON `accepted === true` is confirmation. A 12-second deadline covers both headers and body, even if abort is ignored. Requests use `credentials: 'omit'`, `redirect: 'error'`, `cache: 'no-store'` and `referrerPolicy: 'no-referrer'`. Duplicate submissions are locked while pending; nothing retries automatically. Uncertain outcomes say that the address may already have been added. A later explicit retry is allowed. An operation completing after the deadline cannot overwrite the displayed result.

The email and submit button are disabled in the HTML and are enabled only after the handler is attached. With JavaScript absent or unsupported, the page explains that signup is unavailable and cannot silently claim a saved address. No email is sent while typing. No browser persistence or offline queue is used.

The adjacent consent sentence applies only to Discipline launch emails. There is no checkbox or confirmation email. The supplied backend policy is a private waitlist database with 365-day expiry and removal by the published contact; the static site does not implement or prove those backend operations.

Before enabling public signups, verify API acceptance, CORS for the actual published origin, rejection/rate-limit behavior, private database access, retention/removal and that the privacy policy matches the deployed service. No live signup was submitted during local testing.

## Local checks

Node.js and a local Chromium/Chrome installation are needed only for tests:

```sh
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --ignore-scripts --no-audit --no-fund
npm run check
CHROME_PATH=/usr/bin/google-chrome npm test
```

`playwright` is pinned in the lockfile; no browser download is needed. To reuse an existing installation, set `PLAYWRIGHT_MODULE` to its absolute module path. `CHROME_PATH` selects the executable and defaults to `/usr/bin/google-chrome`.

Screenshots and a JSON browser report go **outside this repository** to `../discipline-website-evidence/2026-11-27/`; override with `EVIDENCE_DIR`. The tests bind an ephemeral loopback server and shut it down afterward. They block unexpected external requests and fixture the API: no production signup or deployment is exercised.

Coverage includes real 320/375/414/768/1440 CSS-pixel viewports, keyboard focus, local invalid input, exact payload, duplicate-submit locking, pending/success/error states, malformed/negative responses, uncertain network failures, rate limiting, explicit retry, held headers/body deadlines, ignored abort, late response isolation, no-JavaScript mode, secondary routes, enlarged text and project-prefixed asset resolution.

## Asset provenance

- App icon: the owner-supplied `discipline/design/app-icon/discipline-official-source.jpg`, verified against SHA-256 `ea5b2c2c63e52553b2e1c8f255fc3d84df740e235ad0a615c6b65b1572842bd6`. The entire 2560px artwork was resized to 256px; it was not cropped, recolored or redrawn. The original contact sheet is not shipped.
- Platform marks: Font Awesome Free 7.x brand SVGs from the upstream FortAwesome/Font-Awesome repository (`svgs/brands/android.svg` and `svgs/brands/apple.svg`). Exact path geometry is preserved; fill is changed to Discipline ink. The upstream attribution is preserved in each SVG and the upstream license is included as `assets/fontawesome-LICENSE.txt`. Icons are CC BY 4.0; brand rights remain with their owners. These are planned-platform labels, not store badges or download links.
- No remote requests are needed to display any of these assets.

The app repository was treated as read-only. This site does not change app code, platform availability, release settings, backend services or financial behavior.
