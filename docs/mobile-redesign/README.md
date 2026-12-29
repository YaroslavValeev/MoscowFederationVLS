# FVLS Mobile — 01, 02, 08. Local overlay, NOT deployed

**Base**: `9ab6c54c08685c2e6093aa7d719ea5f80ea4eb2d` (MoscowFederationVLS main, checked 29.12.2026).
README of the product identifies `dist/` as export of ChatGPT Sites v47, original source SHA `464f11f79248aaddbceec369d924cfaf57dc2742`. Site v47 verified; current GitHub dist also contains subsequent manual M02 changes. No editable upstream checked out in this clone. This is a local CSS prototype, not an approved or deployed source build. No original files changed.

## Proposed treatment
- **01 homepage**: white header with existing brand / menu, original sports photo via `assets/slalom-mobile.webp`, dark text area with white contrast-safe copy; existing CTA in deep blue; overlapping rounded warm panel with white compact discipline cards. Existing discipline image assets and document links unchanged. 
- **01 roster**: white header, warm main, deep blue introductory backdrop, one readable profile per row, 4:3 portrait slot with `object-fit:contain`, same mark, labels, tabs, ranking and original photo-consent rule; no extra photo/address/source fetch.
- **02 calendar**: current dates, status, event ID, data attributes preserved. Warm section, transparent date semantics with date block, compact white event cards, existing type label remains visible on mobiles, real season/month/date controls. Calendar buttons 44px height and selected state has outline, fill and bold text. Preliminary and period events retain original data and wording. No duplication with Event App.
- **08 media**: existing news image preserved, white inset and rounded interior photo panel. M02 spectator card and both existing articles use warm background, clean hierarchy, status/links and unchanged test subscription. Existing standalone Media Center not confirmed. No player, new service, subscriptions, tracking or QR created.

## Local comparison without touching production
From repo root (Python 3, no deps for local server):
```sh
python docs/mobile-redesign/preview_server.py 18271
```
Open on same PC:
- http://127.0.0.1:18271/compare/360/index.html
- http://127.0.0.1:18271/compare/390/team.html
- http://127.0.0.1:18271/compare/430/m02-2027.html
- http://127.0.0.1:18271/compare/1280/index.html

`/before/` or `/after/` selects original or overlay. `/after/index.html#calendar` and `#news` preserve links. Compare frame widths are actual responsive widths. No automatic action, no real subscriptions.

Optional existing Playwright + browser installation only, no new deps in this work:
```sh
python docs/mobile-redesign/check_preview.py --chromium /path/to/installed/chromium --output /absolute/path/evidence
```
The runner freezes date, blocks external requests, checks actual clicks, captures pairs at 360×800, 390×844, 430×932, 1280×800, reports horizontal overflow, compares business results and tests synthetic email input without submitting. Existing photos hosted externally will remain unavailable during this offline run. The first cloud run was blocked by browser absence; Windows Edge verification subsequently completed using a compatible bounded runner. See QA-REPORT.md for current results and exact limitations.

## Source handoff
After finding editable Sites source, apply equivalent declarations LAST to that project's own styles (only mobile breakpoint ≤767 px), maintain page scopes and existing component classes. Do not replace or publish dist by hand. Compare current GitHub calendar and M02 additions to Sites original before building. The source must stay authoritative for future exports and retain M02's post-v47 changes. User approval required for merging, release creation or production publication. 

## Actual checks (29.12.2026)
- Git export baseline: exact SHA above.
- `dist/`, `deploy/`, data, JS, deployment: clean and identical to baseline.
- `python -m unittest discover -s deploy/tests -v`: **13 PASS** (existing tests).
- `node --test deploy/tests/site-interactions.test.cjs`: **2 PASS** (calendar separates dated events from plans; minor photo consent remains mandatory).
- Python runner and server syntax checks, referenced original assets, CSS brace balance: PASS.
- Initial cloud browser comparison (superseded by Windows QA in QA-REPORT.md): **NOT RUN**. Cloud Playwright package exists, but OS Chromium binary absent behind the installed wrapper (`/usr/lib/chromium/chromium: not found`). Cloud local preview server starts but separate browser reports connection refused. Desktop connection retried twice; PowerShell returns no output, so editable local source and installed browser are unconfirmed. No screenshot faked. No package installed. 
- Initial cloud status (superseded): touch coverage, zoom and visual overflow NOT VERIFIED in cloud. Use provided runner and visual inspection on a working local browser; fix findings before acceptance.
- Media standalone: **not confirmed**; only existing news and M02 articles treated.
- Production/staging: **NOT TOUCHED**.


## Windows Edge update
See QA-REPORT.md: final mobile smoke checks passed at 360, 390, 430 in 100% and 200% text size; 1280 desktop unchanged by mobile breakpoint. The overlay remains a local mockup and is not deployed.
