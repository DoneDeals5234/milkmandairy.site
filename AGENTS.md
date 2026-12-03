# PROJECT CODING RULES & SAFETY PROTOCOLS (Milkman Dairy)

## 🛑 STRICT RULE 0 (HIGHEST PRIORITY): NO DIRECT CODING — REPORT & APPROVAL FIRST PROTOCOL
- **NEVER modify or edit files directly** when the user reports a problem or asks for a change/feature.
- Every single time the user presents a requirement or issue, the agent MUST follow this exact 4-step protocol before touching ANY code:
  1. **Needs List (Aapki Needs):** Break down and list the user's requirements clearly in bullet points.
  2. **Proposed Changes (Kaunse Changes Honge):** Specify exactly which files, functions, or UI elements need to be changed to achieve the goal.
  3. **Pros & Cons / Impact Analysis (Fayde & Nuksan):** Clearly explain the recommended benefits, potential risks, and any trade-offs of the proposed approach.
  4. **Mandatory Confirmation Gate:** End the turn by explicitly asking: *"Kya main ye changes shuru kar doon?"* and **WAIT** for the user's explicit approval. Do NOT edit, create, or touch any files until the user gives confirmation.

## 🛡️ STRICT RULE 1: ZERO REGRESSION & DO NOT TOUCH WORKING CODE
- **NEVER** modify, refactor, or delete working core systems unless the user EXPLICITLY requests changes to that specific system.
- Specifically protected systems:
  1. **Authentication & Session** (`backend/auth.js`, frontend `auth.js`, WhatsApp OTP, Login modal, and session checks).
  2. **Product Loading & Database Sync** (`backend/server.js`, Turso DB queries, `/api/products`).
  3. **Order & Cart State** (`localStorage.milkmanCart`, checkout flows, WhatsApp notifications).
- If asked to add a new feature (such as a slider, banner, animation, or extra field), do NOT rewrite or tamper with existing functions.

## 🎨 STRICT RULE 2: FUTURISTIC UI/UX DESIGN & PENPOT CO-DESIGN WORKFLOW
Full specification: `.agents/rules/design-protocol.md` | Visual Handbook & 12 Style References: `.agents/references/design-knowledge-base.md`
- **NEVER write HTML/CSS directly for any new page or redesign before editable Penpot design & user visual approval.**
- **Mandatory Design Flow:**
  1. **Screenshot First & Browser Research:** Inspect user screenshots (if any) and run `search_web` for current top-tier layout/motion trends for that page type.
  2. **Penpot Editable Design Gate (Replaces Figma & StitchMCP — 100% Free Unlimited):** Using **`PenpotMCP`** (`high_level_overview`, `penpot_api_info`, `execute_code`, `export_shape` via `design.penpot.app`), build **real editable Penpot Flex/Grid boards, text layers, shapes & design tokens** (3–4 variants for new designs, or editable forms of existing pages) so the user can manually drag, adjust spacing, and customize every box in Penpot. Share `export_shape` previews, wait for approval, then translate exact Penpot structure/CSS (`generateMarkup`, `generateStyle`, `execute_code`, `export_shape`) into production code. *(Figma/StitchMCP are retired fallback only if Penpot MCP is unavailable.)*
  3. **Situation-Based Stack Combinations (`C1–C7`):** Select and declare the rated stack in Rule 0 reports: Motion/Scroll Luxury = **`C1`** (`React/Astro + Vite + TS + Tailwind v4 + GSAP + Lenis + Three.js/GLSL`), Storefront/App = **`C2`** (`Next.js + TS + Tailwind v4 + Framer Motion`), Dashboard/Portal = **`C3`** (`React + Vite + TS + Tailwind + Framer Motion + SVG Charts`), SEO+Mascot = **`C4`** (`Astro + Rive/Lottie + GSAP`), 3D Showroom = **`C5`** (`React + R3F/Three.js + GLSL`), Lean PWA = **`C6`** (`SvelteKit/Vue`), Zero-Build `milkman.site` Drop-In = **`C7`** (`Vanilla + GSAP/Lenis CDN + Canvas`).
  4. **Zero Boxy "Dabbe-Dabbe" UI:** Avoid boxing hero typography inside heavy rectangular cards — keep open editorial flow and fluid depth with `/glassmorphism + /micro-interaction + /svg-animation + image-generator`.
  5. **Data Density (Dashboards):** Maximize info per square inch using Tufte ratio, inline sparklines, radial donuts, heatmap calendars, bullet graphs, `tabular-nums`, compact mobile list rows, and bottom sheets.
  6. **Scroll Storytelling Pages:** **Always ask user to provide a video clip first** (to split via FFmpeg into WebP chunks mapped to scroll sections); render `<canvas>` preloaded frame chunks — never `<video>.currentTime`.
  7. **Hover, Click & Free 3D Characters:** Prefer 100% free setups: (a) Procedural Three.js / locked-master-pose multi-angle `.webp` frames (`~45–50ms` smooth stepping on hover & click/tap), (b) HuggingFace **Hunyuan3D-2 / TRELLIS** image-to-3D `.glb` + **Adobe Mixamo** free auto-rig + `Three.js AnimationMixer`, or (c) **Ready Player Me / VRoid / Blender** rigs wired to scroll/cursor events.
  8. **Tokens, Motion & Anti-Slop:** Strictly `4/8/12/16/24/32px` spacing, `min-width: 0` flex safety, Material Symbols Rounded (no UI emojis), compositor-only `transform`/`opacity` animations (`100ms` instant feedback, spring physics, `prefers-reduced-motion`).
  9. **Puppeteer Multi-Viewport Self-Audit:** Capture and fix `360, 390, 412, 768, 1366px` screenshots (zero horizontal scroll, zero overlapping rails/headers, zero console errors) before presenting work.

## 📦 CODING RULE 2A: MODULAR ARCHITECTURE (ISOLATED FILES)
- Do NOT dump new features into a monolithic file like `main.js`.
- Respect and maintain the modular directory structure:
  - `website/js/auth.js` & `public/js/auth.js`: Handles strictly Login, Signup, OTP, Session verification, and Logout.
  - `website/js/products.js` & `public/js/products.js`: Handles strictly product catalog fetching, product cards, and Cart additions.
  - `website/js/slider.js` & `public/js/slider.js`: Handles strictly image carousel, photo gallery, and bottom sheet image switching.
  - `website/js/main.js` & `public/js/main.js`: Core orchestrator, hash routing (`#login`, `#cart`, etc.), and global popup.
- Any completely new feature must be created in its own isolated file (e.g. `reviews.js`, `referral.js`) and loaded via `<script>` tag.

## 🩺 STRICT RULE 3: SMART DEBUGGING, HUMAN-USER QA & SYNTAX VERIFICATION
Full specification: `.agents/rules/debug-protocol.md` | Reference Handbook & Diagnostic Scripts: `.agents/references/debug-knowledge-base.md`
- **Step 1 — Simulate Real Human Pain Points (Puppeteer + Chrome DevTools MCP):** Always test live UI flows across `360, 390, 412, 768, 1366px` for `>100–150ms` click/INP lag, `CLS < 0.1`, text box overflow (`scrollWidth > clientWidth`), sticky header/CTA AABB overlaps, `naturalWidth === 0` images, rapid double-clicks, dirty inputs, reload persistence, isolated auth context, Chrome DevTools `LCPBreakdown` (`<= 2.5s`), network `>=400`, and live backend logs.
- **Step 2 — Smart Debugger Discussion Before Fixing Non-Trivial Bugs:** Report exact reproduction + observed root cause + 2–3 fix options with Pros/Cons + Custom Recommended Hybrid -> confirm with user before editing (**STRICT RULE 0** & **STRICT RULE 1**).
- **Tiered Auto-Fix Matrix:** **Tier 1** micro CSS overflow fixes found during an already-approved UI task (`min-width: 0`, `overflow-wrap: anywhere`, single-element `360px` bleed) may be auto-fixed, re-verified, and disclosed; **Tier 2** logic, API, DB, auth, cart, latency, or user-reported bugs MUST go through Step 2 approval first.
- **Syntax Integrity Check:** Before finishing any edit to a JavaScript file, **always verify syntax integrity** using `node --check <file>` or static checks. Never leave orphaned brackets, unclosed templates, or duplicated blocks.

## 🔗 STRICT RULE 4: PRESERVE DOM IDS, CLASSES & HASH ROUTES
- Never remove or change existing element IDs (such as `#authBtn`, `#authModal`, `#productsGrid`, `#cartSection`, `#customPopupOverlay`).
- Maintain existing hash routes (`#login`, `#cart`, `#plans`, `#home`, `#verify-otp`).

## 🪞 STRICT RULE 5: KEEP `website/` AND `public/` IN SYNC
- Both `website/` and `public/` directories serve frontend assets depending on hosting environment (Vercel, Node, etc.).
- When making frontend changes to HTML, CSS, or JS, always mirror the changes to both `website/` and `public/`.
