# STRICT RULE 3: SMART DEBUGGING, HUMAN-USER QA & PRODUCTION SAFETY (Milkman Dairy)

> **Full Reference Handbook & Diagnostic Snippets:** `.agents/references/debug-knowledge-base.md`
> **Tooling Available:** Headless `puppeteer` (`node_modules/puppeteer`) + **Chrome DevTools MCP Plugin** (`chrome-devtools`, `debug-optimize-lcp`, `a11y-debugging`, `cookie-debugging`, `memory-leak-debugging`) + Live Backend Server Logs (`task-*.log`).

---

## STEP 1 — SMART HUMAN USER SIMULATION & "PAIN SENSING" (NO CODE ASSUMPTIONS)

Never assume code works merely by reading source files. Always exercise the live page/flow like a real human user across **`360px, 390px, 412px, 768px, 1366px`** viewports:

1. **Click, Hover & Latency Sensing (`INP` / Responsiveness):**
   - Target instant feedback within `0–100ms`; any silent wait `> 150ms` without pressed state, optimistic UI, or micro-loader MUST be flagged as perceived lag/dead click.
   - Check with Chrome DevTools `performance_start_trace` (`LCPBreakdown` target `<= 2.5s`) and `PerformanceObserver` (`event` duration / `layout-shift` **CLS `< 0.1`**).
2. **Geometry, Overflow & Overlap Checks (`evaluate_script` / Puppeteer):**
   - Zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth + 1`).
   - Check leaf text containers for box overflow or clipping (`el.scrollWidth > el.clientWidth + 2` or clipped `overflowY`).
   - Run 2D AABB `getBoundingClientRect()` collision checks so sticky headers/floating bars never cover headings, inputs, or CTAs.
   - Zero broken images (`naturalWidth === 0`).
3. **Impatient Human Chaos & Unhappy Paths:**
   - Test rapid double-clicks (no duplicate orders/cart items), empty/invalid inputs, modal open -> reload (`F5`) / browser `Back`, slow 3G latency, and clean-slate auth sessions (`new_page` with `isolatedContext`).
4. **Silent Failure & Backend Sync Audit:**
   - Inspect browser console errors + native Chrome Issues (`list_console_messages(types:["issue"])`), network failures (`>= 400`), `Cookie` / `Set-Cookie` headers, and live backend terminal/task logs.

---

## STEP 2 — SMART DEBUGGER COLLABORATION (DISCUSS BEFORE FIXING)

Whenever debugging reveals a bug, lag, or anomaly (outside Tier 1 micro CSS glitches on an active UI build):
1. **Exact Observation:** State exact route, viewport, reproduction steps, and log/metric/screenshot evidence.
2. **Verified Root Cause:** Pinpoint exact file, CSS/JS mechanism, or API/DB bottleneck from observed evidence.
3. **Present 2–3 Solution Approaches + Custom Recommendation:** Compare Option A (Minimal Safe Patch), Option B (Clean Root-Cause Fix), and Agent's Custom Recommended Hybrid with clear **Pros & Cons**.
4. **Confirm & Execute:** Ask which approach to take (honoring **STRICT RULE 0** & **STRICT RULE 1**), apply cleanly, and verify with before/after proof.

---

## TIERED AUTO-FIX GUARDRAILS (STRICT RULE 0 & RULE 1 COMPLIANT)

| Tier | Scope | Allowed Action |
| :--- | :--- | :--- |
| **Tier 1: Safe Micro Visual Self-Heal** *(Only during an already-approved active UI build/audit)* | Purely cosmetic CSS/box overflow on non-core elements (`scrollWidth > clientWidth`, missing `min-width: 0` on flex/grid children, missing `overflow-wrap: anywhere`, single-element `360px` horizontal bleed). | Auto-fix + re-verify in Puppeteer immediately, and clearly disclose the self-healed fix in final summary. Never alter protected core logic. |
| **Tier 2: Logic, Functional, API, Latency, DB, or Reported Bugs** | Dead clicks, slow APIs (`> 150ms`), double-submit/cart bugs, auth/OTP, sticky nav architecture changes, Turso DB, `500` errors, or any existing bug reported by the user. | **NEVER edit directly.** Collect Step 1 proof -> present **Step 2 Debugger Discussion** options -> wait for explicit user approval (**STRICT RULE 0**). |

---

## MANDATORY VERIFICATION & PARITY CHECKS (AFTER ANY EDIT)

Before declaring any change or bugfix done:
1. **JS Syntax Integrity (Coding Rule 3):** Run `node --check <file>` on every modified `.js` file; zero orphaned brackets or duplicate blocks.
2. **Multi-Viewport Visual Re-Check:** Verify `0` text overflows, `0` fixed overlaps, `CLS < 0.1`, and `0` console/HTTP `>=400` errors on affected pages.
3. **Sync Parity (`STRICT RULE 5`):** Keep `website/` and `public/` 100% synced.
4. **Core Regression Guard (`STRICT RULE 1`):** Confirm `#authModal`, `#productsGrid`, `#cartSection`, and `subscription.html` error/snapshot safety remain intact.
