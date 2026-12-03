# Safe Development Rules for Milkman Dairy

## STRICT RULE 0: NO DIRECT CODING — REPORT & APPROVAL FIRST PROTOCOL
- NEVER modify or edit files directly when the user requests a change or reports a problem.
- ALWAYS provide a 4-step report first:
  1. User Needs List
  2. Proposed Changes & Impacted Files
  3. Pros & Cons (Fayde aur Nuksan)
  4. Mandatory Question: "Kya main ye changes shuru kar doon?"
- Wait for user confirmation before editing any files.

## Rule 1: Zero Regression
- NEVER touch or rewrite working core systems (Auth, WhatsApp OTP, Session, Checkout, DB sync).

## STRICT RULE 2: Futuristic UI/UX Design, Penpot Co-Design & Situation Stack Matrix
- Full rule: `.agents/rules/design-protocol.md` | Visual Handbook & `C1–C7` Matrix: `.agents/references/design-knowledge-base.md`.
- NEVER code UI directly without: Screenshot First + Browser Research → **Penpot Editable Design Gate** (`PenpotMCP` `high_level_overview` + `execute_code` + `export_shape` on `design.penpot.app` for Flex/Grid editable layers on all new & existing pages → User Manual Customization & Approval → `generateMarkup` + `generateStyle` + `execute_code` to code) → **Situation Stack Picker (`C1` Motion/Luxury, `C2` Storefront, `C3` Dashboard, `C4` SEO+Mascot, `C5` 3D Showroom, `C6` Lean PWA, `C7` Legacy Milkman Drop-In)** → Zero Boxy "Dabbe-Dabbe" UI → Scroll/Character/Free 3D Rules → Puppeteer 360/390/412/768/1366px Audit.

## Coding Rule 2A: Modular Architecture
- Separate concerns into isolated files (`auth.js`, `products.js`, `slider.js`, `main.js`).

## STRICT RULE 3: Smart Debugging, Human-User QA & Syntax Verification
- Full rule: `.agents/rules/debug-protocol.md` | Reference Handbook: `.agents/references/debug-knowledge-base.md`.
- Step 1: Test live UI like a real human (`360–1366px`, `INP < 100–150ms`, `CLS < 0.1`, text overflow/AABB overlap checks, unhappy paths, Chrome DevTools LCP/Lighthouse/isolated session, backend logs).
- Step 2: Discuss root cause + 2–3 fix options + Pros/Cons before non-trivial fixes (**Tier 1** micro CSS overflow auto-heal only on active approved UI tasks vs **Tier 2** mandatory Rule 0 confirmation). Always run `node --check` on updated `.js` files.

## Rule 4: Preserve Contracts
- Never alter existing IDs or Hash routing rules (`#login`, `#cart`).

## Rule 5: Keep Website & Public in Parity
- Mirror all frontend changes across both directories.
