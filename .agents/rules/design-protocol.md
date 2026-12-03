# STRICT RULE 2: FUTURISTIC UI/UX DESIGN & PENPOT CO-DESIGN PROTOCOL (Milkman Dairy)

> **Reference Handbook & Visual Gallery:** Always read `.agents/references/design-knowledge-base.md` (Categories A–M + 12 reference images in `.agents/references/design-styles/`) before starting any UI/page design or redesign.
> **Priority:** Runs right after **STRICT RULE 0** (Approval Gate) whenever the user asks to design, audit, upgrade, or redesign any UI, page, component, dashboard, or landing experience.

---

## PHASE 0 — MANDATORY PRE-DESIGN RESEARCH & INSPIRATION
1. **Screenshot First Rule:** If the user shares screenshots (Dribbble, Behance, Mobbin, CRED, Apple, Zepto), dissect exact lighting, depth, typography scale, contrast, and spacing directly from pixels before designing.
2. **Browser Research First (`search_web`):** Before creating Penpot screens or writing UI code for a page type (homepage, subscription, checkout, portal), search live modern benchmarks (2025–2026 UI/UX, Awwwards/fintech/quick-commerce leaders) to identify top-tier layout & motion patterns.
3. **Read Reference Gallery:** Consult `.agents/references/design-knowledge-base.md` to pick the right visual direction (`01-dark-premium` through `12-hover-frame-swap`) and proven CSS/JS recipes.

---

## PHASE 1 — PENPOT EDITABLE DESIGN & CO-DESIGN GATE BEFORE CODE (REPLACES FIGMA & STITCHMCP)
- **NEVER jump directly into HTML/CSS coding for any new page or redesign.** Every page design MUST live in **editable Penpot form** first so the user has full manual control over every box, spacing, alignment, padding, typography, color token, and arrangement without any paid MCP limits.
- **How `PenpotMCP` Works (`design.penpot.app` + Unlimited Stream MCP):**
  1. Call `high_level_overview` (once) + `penpot_api_info` as needed before authoring via `execute_code`.
  2. *(Connection Guard: `execute_code` runs against the user's open design project on `https://design.penpot.app`. If it returns `No Penpot instance connected for user token`, pause and ask the user to open the target Penpot design file in Chrome and connect/activate the **MCP Plugin / Connect** toggle inside the Penpot workspace toolbar.)*
- **For New Pages / Redesigns (Editable Variants in Penpot):**
  - Use `execute_code` (`penpot.createPage()`, `penpot.createBoard()`, FlexLayout / GridLayout, semantic layer naming, `createText()`, `createRectangle()`, `createShapeFromSvg()`, design tokens, `await penpot.waitForLayoutUpdate()`) to build **3–4 distinct futuristic variants** as **real editable native CSS Flex/Grid Penpot layers** — NEVER flattened screenshots.
- **For Existing Codebase Pages (Converting Pages to Editable Penpot Form):**
  - Convert existing Milkman pages (`index.html`, `subscription.html`, `account.html`, etc.) into granular **layer-by-layer editable Penpot boards** (`execute_code` / HTML-to-Penpot Flex & Grid mapping) so every card, dot, pill, table cell, calendar day box, modal, and button is individually customizable in Penpot.
- **User Co-Design & Approval Gate:**
  - Visually inspect created boards with **`export_shape`** (`format: "png"`). Fix any container/text overlaps (`await shape.waitForLayoutUpdate()`), share previews/summary, and **WAIT** while the user picks a variant or drags/customizes layers directly inside Penpot.
- **Penpot → Modern Production Code:**
  - Once the user marks the Penpot canvas final, inspect their updated board/shapes with `execute_code` (`penpot.generateMarkup`, `penpot.generateStyle`, live colors/spacing/typography tree) + `export_shape`, then translate accurately into code.
  - *(Figma and StitchMCP are retired as defaults — only use if Penpot MCP is unavailable AND the user explicitly requests them.)*

---

## PHASE 1B — SITUATION-BASED TECH STACK COMBINATIONS (`C1–C7`)
Before writing code, classify the requested website/page type and select the exact rated combination below. **Always state the chosen Combination (`C1–C7`) and its trade-offs in your STRICT RULE 0 report.**

| Combo | Rating | Website / Page Situations | Exact Tech Stack |
|-------|--------|--------------------------|------------------|
| **C1 — Motion Flagship** | `9.8/10` | **Scroll Storytelling, Luxury Flagships, Kinetic Landing Pages** | `React (or Astro Islands) + Vite + TypeScript + Tailwind v4 + GSAP (ScrollTrigger + SplitText) + Lenis + Three.js / GLSL` |
| **C2 — Fullstack Store** | `9.6/10` | **E-Commerce Storefronts, Subscriptions, Auth + Cart + Checkout, SEO Apps** | `Next.js (App Router) + TypeScript + Tailwind v4 + Framer Motion (motion/react)` |
| **C3 — Data Dashboard** | `9.5/10` | **Admin/Staff Portals, Analytics, Fintech Passbooks, Dense Data Views** | `React + Vite + TypeScript + Tailwind v4 + Framer Motion + Inline SVG Micro-Charts` |
| **C4 — Speed + Mascot** | `9.4/10` | **Fast SEO Launch Pages, Editorial Marketing, Hover/Click Mascot Sites** | `Astro + Tailwind v4 + GSAP + Rive (.riv) / Lottie + Isolated React Islands` |
| **C5 — 3D Showroom** | `9.0/10` | **360° 3D Product Configurators, Spatial Floating Islands, Virtual Showroom** | `React + Vite + TypeScript + Three.js (@react-three/fiber) + GLSL + Tailwind v4 + GSAP` |
| **C6 — Lean Reactive** | `8.8/10` | **Compact Micro-SaaS Tools, Interactive Calculators, Lightweight PWAs** | `SvelteKit (or Vue 3 + Vite) + TypeScript + Tailwind v4 + GSAP` |
| **C7 — Zero-Build Hybrid** | `8.3/10` | **Existing No-Build Repos (`milkman.site` live Express files — safe drop-in)** | `Modular Vanilla HTML + Scoped CSS + ES Modules JS + GSAP/Lenis CDN + Inline SVG + Canvas` |

**Selection Rules:**
- **Dashboard banana hai** → pick **`C3`** (or `C7` if patching an existing live `milkman.site` Express page without migration).
- **Motion / Scroll / Luxury page banana hai** → pick **`C1`** (for standalone/modern projects) to replace boxy CSS with GLSL liquid shaders + Lenis/GSAP kinetic typography; pick `C7` with GSAP/Lenis CDN only when no-build constraint applies.
- **Full E-Commerce / Storefront** → pick **`C2`**. Full capability & Pros/Cons details: `.agents/references/design-knowledge-base.md` (Category M).

---

## PHASE 2 — EXECUTION STACK (ZERO BOXY "DABBE-DABBE" UI)
- **Modern Motion & Lighting Stack:** Use modern frameworks/tooling wherever project architecture allows (**GSAP + ScrollTrigger + Lenis Smooth Scroll**, **Framer Motion / React / Tailwind**, or **Three.js / WebGL / GLSL shaders** for silky liquid gradients), combined with `/glassmorphism + /micro-interaction + /svg-animation + image-generator`.
- **Zero Boxy Text Cards ("Dabbe-Dabbe" Ban):** Do NOT wrap hero headlines or key storytelling copy inside heavy opaque `0px` rectangular boxes. Let editorial typography float gracefully in open negative space over soft multi-stop feathered radial/WebGL lighting, reserving subtle frosted **Liquid Glass** (`16–20px` radius, hairline specular rim, SVG refraction on focal hero marks only) for genuinely functional floating HUDs or overlays.
- **Scoped CSS + Contract Safety:** Scope page styles cleanly (e.g., `.subscription-page`), preserve core DOM IDs (`STRICT RULE 4`), maintain modular JS files (`CODING RULE 2A`), and mirror all `website/` ↔ `public/` updates (`STRICT RULE 5`).

---

## PHASE 3 — SPECIALIZED PAGE PROTOCOLS

### 3A. Data-Dense Dashboards & Passbooks (Max Info, Min Space)
- Follow **Tufte Data-Ink Ratio & Glanceability** (2–3 second scan clarity):
  - **KPI Card 3-Line Formula:** `[Big Metric (tabular-nums) + Colored Delta Badge + Inline SVG Sparkline]` → `[11–12px Muted Label + Context]` → `[Optional 4px Progress Bar]`.
  - **Compact Micro-Visuals over Bulky Charts/Tables:** Radial 3-Arc Donuts, 7-column Heatmap Calendars, Linear Bullet Target Graphs, Win/Loss Streak Micro-Bars, and 32–40px compact list rows on mobile (no horizontally scrolling tables).
  - **Progressive Disclosure:** Glance (metric + status dot + sparkline) → Hover/Tap (delta breakdown) → Material 3 Bottom Sheet (receipts/details).
  - **Semantic Color Discipline:** Neutral slate/charcoal base + max 3 semantic colors (`Green #067647`, `Amber #B54708`, `Red #D92D20`, `Blue #0B63F6`). Never decorative.

### 3B. Scroll-Based Storytelling Landing Pages (Cinematic Canvas Scrubbing)
- **Mandatory "Ask for Video First" Rule:** Before building any scroll-storytelling section, ALWAYS ask the user:
  > *"Kya aapke paas iss scene/product ki video hai? Agar aap video provide kar dein, toh hum FFmpeg se chote-chote frame chunks (.webp) mein split karke scroll sections ke hisab se map kar denge; warna main browser reference lekar AI se cohesive sequential frames generate karunga."*
- **Technical Mandate:**
  - **NEVER scrub raw `<video>.currentTime` on scroll** (decoders stutter on reverse/rapid scroll).
  - Render preloaded `.webp` image sequences onto a `position: sticky` `100dvh` `<canvas>` inside a tall track (`300vh–500vh`), driven by `requestAnimationFrame` + smooth lerp / `GSAP ScrollTrigger` (`scrub` + `snap: "frame"`).
  - **Progressive Chunk Preloading:** Preload Chunk 1 (`001–035`) immediately for instant hero paint; background-load remaining chunks; honor `@media (prefers-reduced-motion: reduce)` with static fallback.

### 3C. Hover, Click & Free 3D Animated Characters
- **Path 1 — 2D/3D-Look Multi-Angle Frame Swap (Zero Extra Software):**
  1. Search browser (`search_web`) for pose/art style inspiration first.
  2. Generate **1 Locked Front Master Pose (`0°`)** on clean transparent/neutral background.
  3. Generate directional multi-angle frames (`-60°, -40°, -20°, 0°, +20°, +40°, +60°, up/down`) keeping identical outfit/lighting/face (or `.webp` sprite sheet).
  4. **Smooth Intermediate Frame Stepping:** On desktop `mousemove` **AND** mobile/desktop click/tap (`pointerdown` / `[data-look-frame]`), step cleanly through intermediate frames (`4 → 3 → 2 → 1 → 0`) at `~45–50ms` via `requestAnimationFrame`.
- **Path 2 — 100% Free Cloud 3D + Auto-Rigging (`Hunyuan3D-2 / TRELLIS` + `Adobe Mixamo`):**
  - Generate crisp front T-pose PNG → convert zero-cost to `.glb` on **Hugging Face Spaces** (`Tencent-Hunyuan/Hunyuan3D-2` for PBR textures or `microsoft/TRELLIS` for crisp complex geometry) → auto-rig & attach free motion clips (`Idle`, `Wave`, `Walk`) on **Adobe Mixamo** (`mixamo.com`) → drive in browser with **Three.js `GLTFLoader` + `AnimationMixer` (`C5`)** + cursor bone look-at!
- **Path 3 — Free Avatar & Desktop Rigging (`Ready Player Me` / `VRoid Studio` / `Blender`):**
  - Export `.glb`/`.vrm` free, run automated **Blender Python CLI (`blender --background --python`)** cleanup/merge if Blender is installed, or author procedural stylized mascots directly in Three.js (`C5`).

---

## PHASE 4 — VISUAL CRAFT, MOTION & ANTI-PATTERN BANS
- **Spacing Scale ONLY:** `4, 8, 12, 16, 24, 32px` (mobile touch targets minimum `48px`; app bar `56px`; bottom nav `64px + env(safe-area-inset-bottom)`).
- **Typography:** `Outfit` (or luxury Serif display + clean Sans body), `font-variant-numeric: tabular-nums` on all prices/dates/KPIs, negative heading tracking (`-0.02em`), minimum `10–12px` labels on mobile.
- **Flex/Grid Safety:** `box-sizing: border-box`, `min-width: 0` on flex/grid children, and `min-height` instead of brittle fixed container heights.
- **60fps Motion:** Animate **ONLY compositor properties** (`transform`, `opacity`, SVG `stroke-dashoffset`). Spring curve `cubic-bezier(0.34, 1.56, 0.64, 1)`, feedback `< 100ms`, mobile `:active` `scale(0.97)`, honor `prefers-reduced-motion`.
- **Banned AI Tells:** NO UI emojis (use **Material Symbols Rounded**), NO square boxy text cards over heroes, NO glassmorphism on plain white, NO random `13px/17px` spacing, NO uppercase boilerplate labels, NO pulsing static icons, NO full-page spinners.

---

## PHASE 5 — MANDATORY PUPPETEER SELF-AUDIT BEFORE DELIVERY
1. Capture & inspect screenshots at **`360px, 390px, 412px, 768px, 1366px`** using `puppeteer`.
2. Verify **zero horizontal overflow**, **zero header/rail overlaps**, **equal margins**, **bottom nav clearance**, and **zero console/HTTP errors**.
3. Fix every visual defect first before presenting screenshots to the user.
