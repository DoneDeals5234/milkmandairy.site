# 🧠 MILKMAN DESIGN KNOWLEDGE BASE
> Version: 1.0 — Browser Research Se Compiled | Date: 2026-11-27
> Purpose: STRICT RULE 2 (Designing) ka foundation — har page design se pehle yahan se guidance leni hai

---

## 📌 HOW TO USE THIS FILE

Jab bhi koi page design karna ho:
1. **Is file se relevant category padhna** → apni zarurat ke liye points choose karo
2. **Penpot mein editable design & variants banao** (`PenpotMCP`: `high_level_overview`, `execute_code`, `export_shape` on `design.penpot.app` — existing pages ko bhi native Flex/Grid editable layers mein convert karo!)
3. **User manual Penpot tweak + approval lo** → `execute_code` (`generateMarkup` + `generateStyle`) & `export_shape` se implement karo
4. **Puppeteer self-audit** → 360/390/412/768/1366px screenshots
5. **Combo & Motion stack use karo**: GSAP/Lenis/Three.js + `/glassmorphism + /micro-interaction + /svg-animation + image-generator` (zero boxy *"dabbe-dabbe"* text cards!)

---

## 🎨 CATEGORY A — Visual Style Trends (2025–26)

| # | Knowledge Point | Real Example | CSS/Code Hint | Visual Ref |
|---|----------------|--------------|---------------|------------|
| A1 | **Glassmorphism 2.0 / Liquid Glass** — Frosted blur cards jo light refract karein, 1px gradient border, inner shadow se physical thickness feel. Static blur nahi, dynamic + context-aware. | Apple visionOS, iOS 18 | `backdrop-filter: blur(16px); background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15);` | [L.3](#-l3--glassmorphism-20-liquid-glass) |
| A2 | **Bento Grid Layout** — Asymmetric modular blocks, ek bada anchor tile, chote tiles data ke liye. Mobile pe clean vertical stack ho jata hai. | Apple product pages, Linear.app | `display: grid; grid-template-columns: 2fr 1fr 1fr;` with `grid-row: span 2` for anchor | [L.6](#-l6--bento-grid-layout) |
| A3 | **Aurora / Mesh Gradients** — Poori background pe nahi, sirf cards ke peeche localized glow. SVG mesh ya CSS `radial-gradient` from multiple points. | Vercel, Stripe | `background: radial-gradient(ellipse at 20% 50%, #0B63F620, transparent 60%), radial-gradient(ellipse at 80% 20%, #7C3AED20, transparent 60%)` | [L.4](#-l4--aurora--mesh-gradient-ui) |
| A4 | **CRED NeoPOP → Dark Premium** — Deep charcoal/obsidian background (#111318), neon accents sirf CTAs ke liye, serif headline + sans-serif body. | CRED app | Background: `#0D0F14` or `#111318`. Accent sparingly: `#E8F428` (lime), `#7C3AED` (purple) | [L.1](#-l1--dark-premium-cred-style) |
| A5 | **Tonal Elevation (Material 3 Light/Dynamic)** — Shadow nahi, surface ka shade change hota hai depth ke liye. Rounded 16–28dp shapes + bottom sheet + pill bottom nav. | Google Material You | `--surface-1: #F6F7F9; --surface-card: #FFFFFF; --border: #E4E7EC;` | [L.7](#-l7--material-3--light-native-mobile-app) |
| A6 | **Spatial / Floating Islands** — Modular UI blobs jo independently float karein, Z-axis se hierarchy batao. Opaque background ki zarurat nahi. | visionOS apps | `transform: translateZ(0); box-shadow: 0 20px 60px rgba(0,0,0,0.4);` | [L.5](#-l5--spatial-ui--floating-islands-visionos) |
| A7 | **Dark-first Design** — Pure black (#000) avoid karo, deep charcoal use karo. Dark background 80% contrast ka kaam karta hai, neon accent dikhte hain. | CRED, Linear, Vercel | `background: #0D1117` (GitHub dark), `#0D0F14` (CRED dark), `#09090B` (shadcn dark) | [L.1](#-l1--dark-premium-cred-style) / [L.2](#-l2--linear--vercel-minimalist-dark) |
| A8 | **Tactile Card Depth** — Cards ko physical objects treat karo — brushed steel, matte black, holographic foil feel. Layered shadows + specular highlights. | CRED credit card UI | `box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 4px 24px rgba(0,0,0,0.3);` | [L.1](#-l1--dark-premium-cred-style) |
| A9 | **Linear / Vercel Minimalist (Monochrome + 1 Accent)** — Dashboard/data pages pe: neutral charcoal `#09090B` + ek sharp accent color only + zero drop shadow. Data-dense UI mein zyada colors = chaos. | Linear, Vercel analytics | Use `--color-primary` only for active state, CTA, success. Everything else = slates. | [L.2](#-l2--linear--vercel-minimalist-dark) |
| A10 | **Subtle 1px Borders > Heavy Shadows** — Separation ke liye `1px solid rgba(255,255,255,0.08)` use karo, heavy drop shadows nahi. Clean, crisp look. | Linear, Vercel, Notion | `border: 1px solid rgba(255,255,255,0.08)` for dark; `border: 1px solid #E4E7EC` for light | [L.2](#-l2--linear--vercel-minimalist-dark) / [L.6](#-l6--bento-grid-layout) |
| A11 | **Quick-Commerce High-Velocity Grid** — Isolated product thumbnails, urgency micro-badge (`6 AM Fresh`), inline `- 1 +` stepper, sticky floating cart pill. | Zepto, Blinkit, Swiggy | `.stepper { display:inline-flex; gap:8px; background:#067647; color:#fff; border-radius:8px; }` | [L.8](#-l8--quick-commerce-product-grid-zepto--blinkit) |

---

## 📱 CATEGORY B — Mobile-First & Layout Patterns

| # | Knowledge Point | Real Example | Implementation |
|---|----------------|--------------|----------------|
| B1 | **Sticky Bottom Cart/Action Bar** — Thumb-friendly floating pill for primary action, one-tap. Always visible. | Zepto, Blinkit, Swiggy | `position: fixed; bottom: 0; padding-bottom: env(safe-area-inset-bottom);` |
| B2 | **Inline Card Mutation** — `+` button morphs into `- 1 +` counter inside card, NO new page. Smooth transition. | Zepto, Blinkit | CSS: `.counter { animation: scaleIn 150ms spring; }` |
| B3 | **2-Second Scan Rule** — Users scan in 2–3 sec. Hero info (price, status) bold/black; secondary info muted grey. Labels shrink, values pop. | Zepto, Swiggy | Primary: `font-weight: 700; color: #101828`. Secondary: `font-size: 12px; color: #667085` |
| B4 | **Gamified Urgency Micro-copy** — "Only 3 left", "Ordered 45 times nearby" badges inside cards. Urgency = higher conversion. | Blinkit, Zepto | Small badge: `background: #FFF3CD; color: #B54708; border-radius: 4px; padding: 2px 6px; font-size: 10px;` |
| B5 | **Material 3 Window Size Classes** — Compact (<600dp) = bottom nav; Medium (600–840dp) = nav rail; Expanded (>840dp) = side drawer. | Android M3 | CSS breakpoints: `@media (min-width: 600px)` for rail, `@media (min-width: 840px)` for drawer |
| B6 | **Bottom Sheets for Details** — List ya card tap se full modal nahi, bottom sheet slide up karta hai (Material 3 pattern). | Google Maps, CRED | `transform: translateY(100%) → translateY(0)` with `border-radius: 20px 20px 0 0` |
| B7 | **Scroll Snap for Chips/Tabs** — Plan switcher chips horizontal scroll with `scroll-snap-align: start` — native app feel. | Zepto categories | `scroll-snap-type: x mandatory; overflow-x: scroll; scrollbar-width: none;` |
| B8 | **Transparent Product Images** — Product images ka background transparent hona chahiye, uniform bounding box mein. | Zepto, Blinkit | `object-fit: contain; background: transparent;` in fixed 64x64 or 80x80 container |
| B9 | **Press Effects (Mobile)** — Hover effects mobile pe kaam nahi karte. `active:` state pe `scale(0.97)` + background tint use karo. | M3 state layers | `button:active { transform: scale(0.97); background: rgba(0,0,0,0.05); }` |
| B10 | **Bottom Safe Area Padding** — iOS notch/home indicator ke liye `env(safe-area-inset-bottom)` use karo, content hide na ho. | iOS apps | `padding-bottom: calc(16px + env(safe-area-inset-bottom));` |
| B11 | **No Fixed Heights on Containers** — Mobile mein fixed heights overflow karein ya content clip karein. `min-height` use karo. | Rule | `min-height: 48px` not `height: 48px` for containers |
| B12 | **`min-width: 0` on Flex Children** — Flex items overflow karte hain agar `min-width: 0` nahi lagaya, text cut-off hota hai. | Rule | Always: `.flex-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }` |

---

## ⚡ CATEGORY C — Motion & Micro-Interactions

| # | Knowledge Point | Real Example | CSS/JS |
|---|----------------|--------------|--------|
| C1 | **100ms Rule** — Feedback 100ms ke andar aaye warna "laggy" lagta hai. Animation interruptible honi chahiye. Cancel on new interaction. | iOS tap feedback | `transition: all 100ms ease-out;` for instant feedback |
| C2 | **Spring Physics** — Linear/ease-in-out nahi — `mass`, `stiffness`, `damping` parameters se organic bounce, overshoot. | Framer Motion, iOS | CSS: `transition-timing-function: cubic-bezier(0.34, 1.56, 0.64, 1)` (overshoot spring) |
| C3 | **CSS Scroll-Driven Animations** — `animation-timeline: scroll()` / `view()` — compositor thread pe, zero JS, 60fps. No jank. | Chrome 115+, Safari | `@keyframes fadeUp { ... } .card { animation: fadeUp linear both; animation-timeline: view(); }` |
| C4 | **Compositor-Only Properties** — Sirf `transform` aur `opacity` animate karo. `height`, `top`, `margin` animate karna = jank = dropped frames. | Performance rule | ✅ `transform`, `opacity` ❌ `height`, `width`, `top`, `margin`, `padding` |
| C5 | **Shared Element Transitions** — List → Detail transition mein same element morph ho, page cut nahi. Native app feel. | Android Material You | CSS `view-transition-name: card-{id}` + `@view-transition { navigation: auto; }` |
| C6 | **State-Based Animation** — Animation sirf decoration nahi, state change communicate kare (transaction confirm, tier unlock, payment success). | CRED vault animation | Checkmark animation after payment: `stroke-dashoffset: 0 → 100` draw-on effect |
| C7 | **`prefers-reduced-motion`** — WCAG 2.3.3: complex animations ko media query se wrap karo. | WCAG 2.3.3 | `@media (prefers-reduced-motion: reduce) { * { animation-duration: 0.001ms !important; } }` |
| C8 | **`will-change` Sparingly** — Sirf actively animating elements pe use karo. GPU memory waste hota hai zyada use se. | Performance | `will-change: transform` only when transition starts; remove after: `will-change: auto` |
| C9 | **Entrance Animations on Scroll** — Cards jo viewport mein aayein woh `opacity: 0 → 1` + `translateY(20px → 0)` se aayein. | Most modern sites | `IntersectionObserver` ya CSS `animation-timeline: view()` |

---

## 🔤 CATEGORY D — Typography Rules

| # | Knowledge Point | Real Example | CSS |
|---|----------------|--------------|-----|
| D1 | **Extreme Scale Contrast** — Primary info: 24px Bold. Context/Label: 10–11px Medium muted grey. Delta badge: 10px Bold colored. | Zepto, CRED | `.metric { font-size: 24px; font-weight: 700; } .label { font-size: 11px; color: #667085; }` |
| D2 | **Serif + Sans combo** — Premium feel ke liye: headline serif (Playfair, Georgia), body sans-serif. Editorial, magazine-style. | CRED, NYT Cooking | `h1 { font-family: 'Playfair Display', serif; } body { font-family: 'Outfit', sans-serif; }` |
| D3 | **Color-coded Type** — Red/orange = urgency, green = savings/success, black = primary. Psychological triggers without icons. | Blinkit, Swiggy | `.danger { color: #D92D20; } .success { color: #067647; } .warning { color: #B54708; }` |
| D4 | **10px Minimum on Mobile** — Badges, labels 10–12px minimum. Below 10px = inaccessible. | WCAG, M3 | Never go below `font-size: 10px` on mobile. 12px for body. |
| D5 | **Geometric/Grotesque Sans** — Poppins, Inter, Outfit jaise wide-aperture fonts small sizes pe readable rehte hain. | Zepto, Milkman | `font-family: 'Outfit', sans-serif;` — already in Milkman ✅ |
| D6 | **Tabular Numbers for Data** — Monospaced/tabular figures align hote hain vertically — tables, prices, percentages ke liye. | Linear, Vercel | `font-variant-numeric: tabular-nums; letter-spacing: -0.01em;` |
| D7 | **Negative Letter-Spacing on Headings** — Bold large headings ko `letter-spacing: -0.02em` se tight, anchored, premium lagta hai. | Linear, Vercel, shadcn | `.heading { letter-spacing: -0.02em; }` |

---

## 📊 CATEGORY F — Data Density Techniques (Kam Jagah, Zyada Data)

> **Core Principle:** "Glanceability" — 2–3 second mein user ko maximum info mile, bina scroll ya click ke.

### F.1 — Layout Zoning (Information Hierarchy)

```
┌─────────────────────────────────────────────┐
│  TOP BAR: Global filters, date range, status │  ← 40–48px, sticky
├─────────────────────────────────────────────┤
│  HERO ZONE (top 20%): Core KPIs + sparklines │  ← Largest numbers
├──────────────────┬──────────────────────────┤
│  BODY: Dense      │  SIDE: Compact charts,   │  ← Tight 4px/8px grid
│  data table/list  │  radial gauges, heatmap  │
├─────────────────────────────────────────────┤
│  FOOTER: Passbook, history, audit log        │  ← Full width
└─────────────────────────────────────────────┘
```

**Rules:**
- F-shaped ya Z-shaped scanning pattern follow karo
- High-value zones: `padding: 4px–8px`. Low-value zones: more breathing room
- Ek column ya section mein ek type ki information — mix mat karo

---

### F.2 — Micro-Visual Techniques

| Technique | Kya Hai | Kab Use Karo | CSS/SVG Hint |
|-----------|---------|--------------|--------------|
| **Sparklines** | Axis-free word-sized line/bar charts, inline text ke saath | KPI ke neeche 7-day trend | `<svg width="60" height="20">` with polyline, no axes, endpoint dot |
| **Radial / Donut Progress** | Circular arc showing % complete, center mein number | Single metric tracking (goal %, storage, delivery rate) | SVG `<circle>` with `stroke-dasharray` trick |
| **Heatmap Calendar** | Colored squares = activity intensity, GitHub style | Daily delivery history, payment streak | CSS Grid 7 cols, `background: rgba(var(--color), intensity)` |
| **Bullet Graph** — | Horizontal bar: actual vs target vs range | Performance vs goal comparison | SVG: background ranges + primary bar + target marker |
| **Win/Loss Micro-Bars** — | Packed mini columns, green=win red=loss | Binary history (delivered/missed) | `<div style="width:4px; height:16px; background: green">` in flex row |
| **Small Multiples** — | Same chart, different data, same scale | Comparing 12 months/products same axis | CSS Grid + identical SVG sparklines, shared scale |
| **Inline Progress Bars** — | Thin horizontal bar inside list row | Per-item progress, quota used | `height: 4px; border-radius: 2px; background: linear-gradient(...)` |
| **Status Dots / Pulses** — | 8px colored dot + pulse animation | Live status, delivery active | `border-radius: 50%; animation: pulse 2s infinite;` |

---

### F.3 — Table & List Data Density

```
❌ BAD (Wasteful):
┌──────────────┬────────────────────────────┐
│ Date         │ 2 November 2026            │
├──────────────┼────────────────────────────┤
│ Status       │ Delivered ✓                │
├──────────────┼────────────────────────────┤
│ Amount       │ ₹68.00                     │
└──────────────┴────────────────────────────┘

✅ GOOD (Dense List Row):
 2 Nov    Delivered ✓    ₹68   [sparkline]
 1 Nov    Skipped        —
 31 Oct   Delivered ✓    ₹68
```

**Rules:**
- Row height: `32px–40px` (not 60px+)
- Date on left, status middle, amount right — `justify-content: space-between`
- `font-variant-numeric: tabular-nums` for amounts (perfect vertical alignment)
- Hover reveals extra action (edit, details) — not always visible
- Zebra-stripe ya subtle hover-bg instead of heavy borders

---

### F.4 — KPI Cards (Maximum Info, Minimum Space)

```
┌──────────────────────────────────────────┐
│ ₹2,040        ⬆ +12% ▂▃▅▇▆▇  [status]  │
│ Total Billed  This cycle   30-day trend  │
└──────────────────────────────────────────┘
```

**Formula for 1 KPI Card:**
- **Line 1:** Big number (24px Bold) + delta badge (green/red) + sparkline (SVG, 60x20px)
- **Line 2:** Label (11px muted) + context ("This cycle", "vs last month")
- **Optional Line 3:** Inline progress bar or mini donut

**Golden Ratio:** 1 card = 1 primary metric + 1 trend + 1 context label. Never more.

---

### F.5 — Progressive Disclosure (Clean + Deep)

| Level | What User Sees | How to Reveal More |
|-------|---------------|-------------------|
| **Glance** | Number + status dot + sparkline | — |
| **Tap/Hover** | +delta, tooltip, exact date | CSS hover / `title` attr |
| **Bottom Sheet** | Full chart, breakdown, history | `translateY` slide up |
| **Detail Page** | Complete data, export option | Navigation link |

**Key:** Pehla level (Glance) always visible — no click required. Each deeper level adds detail, removes nothing.

---

### F.6 — Color Coding for Data (Semantic Only)

```
Data Status Colors (NEVER decorative):
  ● Green   #067647  — Delivered, Success, Positive delta
  ● Amber   #B54708  — Warning, Paused, Neutral-negative  
  ● Red     #D92D20  — Missed, Failed, Critical
  ● Blue    #0B63F6  — Today, Active, Primary action
  ● Grey    #667085  — Unmarked, Unknown, Muted
```

**Rules:**
- Same color = same meaning, ALWAYS (no "decorative green button")  
- Background fill: 10% opacity. Border: 30% opacity. Text: 100% opacity
- Dark mode: use lighter tints (Green: `#4ADE80`, Red: `#F87171`)

---

### F.7 — The "Tufte Principle" (Data-Ink Ratio)

> *"Every pixel should represent data, not decoration."* — Edward Tufte

Practical rules:
1. **Remove chart borders** — axes tell the story, borders add noise
2. **Remove gridlines** — or make them 10% opacity max
3. **Remove legends** where possible** — use direct labeling on the chart
4. **Remove zero baselines** when all data is similar range
5. **Remove chart titles** if the card label already explains it
6. **Use color sparingly** — grayscale + 1 highlight color per chart

---

### F.8 — Real-World Pattern: Milkman Subscription Page

Applying these for Milkman (actual data we have):

| Data We Have | Best Compact Visualization |
|--------------|--------------------------|
| Delivered / Skipped / Remaining count | **Radial donut** (3 arcs) + center: "X of Y days" |
| Daily delivery status (calendar) | **Heatmap Calendar** — green=delivered, red=missed, grey=unset |
| Payment amount + history | **Sparkline** beside total amount + dense list rows |
| Bill amount vs paid | **Bullet graph** (paid bar inside total bar) |
| 30-day delivery streak | **Win/Loss micro-bars** (packed mini columns) |
| Tomorrow's delivery | **Status dot pulse** + date + cutoff countdown |
| Rate per day | Small text: `₹68/day × 30 = ₹2,040` inline formula |

---

## 🏗️ CATEGORY E — Workflow Protocol (Research → Penpot Editable Co-Design → Code → Audit)

| # | Step | Detail |
|---|------|--------|
| E1 | **Screenshot First Rule** | Dribbble / Behance / Mobbin / CRED / Apple / Zepto ka 1–2 screenshots paste karo → *"Iss exact lighting, depth, typography aur card style mein banao"* → pixels dekh kar AI 10× better output deta hai. |
| E2 | **Mandatory Browser Research First** | Kisi bhi page ko design karne se pehle browser (`search_web`) use karke research karo ki aaj kal world-class market mein iss category ka kya best taste & layout trend chal raha hai. |
| E3 | **Penpot Editable Co-Design Gate (Replaces Figma & StitchMCP)** | Direct HTML/CSS code likhne se pehle `PenpotMCP` (`high_level_overview`, `execute_code`, `export_shape` on `design.penpot.app`) se **real editable Penpot Flex/Grid boards, text layers, shapes, aur design tokens** banao (3–4 variants for new pages, editable layers for existing pages) taaki user khud Penpot mein har box, spacing aur layout edit kar sake. Approval ke baad `penpot.generateMarkup` + `penpot.generateStyle` + `export_shape` se code implement karo. |
| E4 | **Combo & Motion Stack Prompt** | GSAP + ScrollTrigger + Lenis + WebGL/GLSL shaders + `/glassmorphism + /micro-interaction + /svg-animation + image-generator` combo use karo — open typography + fluid light over static boxes. |
| E5 | **Scroll Story → Ask for Video / Chunk Frames** | Scroll-based landing page mein pehle user se pucho: *"Kya aapke paas video hai? Provide karein — FFmpeg se chote frame chunks mein tod kar scroll ke hisab se map kar denge"*, warna cohesive keyframe sequence generate karo ([Category J](#-category-j--scroll-based-storytelling-cinematic-landing-pages)). |
| E6 | **Interactive Character → Browser Ref + Angle Frames** | Hover / Click-to-look character banane ke liye browser se style reference lo, 1 Front Master pose lock karo, aur ussi character ke multi-angle frames (`-60°` to `+60°`, `up/down`) generate karke smooth stepping interpolation use karo ([Category K](#-category-k--hover--click-based-interactive-characters-smooth-frame-swap)). |
| E7 | **Puppeteer Self-Audit (Desktop + Mobile First)** | Implementation ke baad `360px, 390px, 412px, 768px, 1366px` viewports par Puppeteer screenshots + console error check run karo. Har glitch khud fix karke hi user ko screenshots dikhao. |
| E8 | **Scoped CSS + Sync Rule** | `.page-class` selector se scope karo, existing DOM IDs (`#authBtn`, `#cartCount`, etc.) preserve rakho, aur `website/` + `public/` dono ko hamesha sync rakho. |

---

## 🚫 CATEGORY G — Anti-Patterns (Galti Mat Karna)

> These are the things that make designs look "AI-generated" or "basic"

| # | Anti-Pattern | Why Bad | Fix |
|---|-------------|---------|-----|
| G1 | **Purple gradient on everything** | Looks like every AI landing page | Use as localized accent only, not full background |
| G2 | **Glowing blobs / glassmorphism without dark bg** | Glass only works over dark/colorful content | Add dark/gradient background behind glass elements |
| G3 | **Emoji as icons** (🛒, 📦, ✅) | Inconsistent across OS, unprofessional | Use Material Symbols Rounded icon font |
| G4 | **"New ✨" badge on everything** | Looks like template | Use sparingly only for genuinely new features |
| G5 | **Pulsing/bouncing elements everywhere** | Attention fatigue, looks demo-ish | Pulse only for live status dots |
| G6 | **Uppercase tracked labels** (`SUBSCRIPTION STATUS`) | Old-fashioned, over-designed | Sentence case with muted color instead |
| G7 | **Uneven spacing** (13px here, 17px there) | Random, unprofessional | Strictly 4/8/12/16/24/32px only |
| G8 | **Shadow on every card** | Flattens everything, looks same | Use tonal elevation OR border, not both |
| G9 | **Gradient text on body copy** | Hard to read, looks garish | Gradient text only on hero headings, never body |
| G10 | **Full-page loading spinner** | Old pattern, bad UX | Use skeleton loaders (grey shimmer blocks) |
| G11 | **Tables on mobile** | Horizontal scroll = bad UX | Convert to list rows: date left, amount right |
| G12 | **Fixed widths/heights on containers** | Break on different screen sizes | Use `min-height`, `flex`, `clamp()` instead |
| G13 | **Animate `height` or `top`** | Causes jank/60fps drops | Use `transform: scaleY()` or `transform: translateY()` |
| G14 | **Too many colors in one screen** | Visual noise, hierarchy lost | Max 3 semantic colors + greys |
| G15 | **Boxy text cards ("dabbe-dabbe") over hero visuals** | Traps typography in heavy rectangular cages, breaks luxury editorial flow | Let display text breathe over open negative space / feathered WebGL or radial light; reserve rounded Liquid Glass only for small HUDs |

---

## 🔧 CATEGORY H — CSS Power Snippets (Ready to Use)

```css
/* ── Sparkline Container ── */
.sparkline-svg { width: 60px; height: 20px; overflow: visible; }
.sparkline-line { fill: none; stroke: currentColor; stroke-width: 1.5; }
.sparkline-dot { fill: currentColor; r: 2.5; }

/* ── Radial Progress (Donut) ── */
.donut { width: 80px; height: 80px; }
.donut-ring { fill: none; stroke-width: 8; }
.donut-segment { fill: none; stroke-width: 8; stroke-linecap: round;
  transition: stroke-dasharray 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); }

/* ── Status Pulse Dot ── */
.status-dot { width: 8px; height: 8px; border-radius: 50%; background: #22C55E; position: relative; }
.status-dot::after { content: ''; position: absolute; inset: -4px;
  border-radius: 50%; background: #22C55E22; animation: pulse 2s ease-out infinite; }
@keyframes pulse { 0%,100% { transform: scale(1); opacity:1; } 50% { transform: scale(1.8); opacity:0; } }

/* ── Dense Table Row ── */
.data-row { display: flex; justify-content: space-between; align-items: center;
  padding: 10px 0; border-bottom: 1px solid #E4E7EC; min-height: 40px; }
.data-row:last-child { border-bottom: none; }
.data-row .amount { font-variant-numeric: tabular-nums; font-weight: 600; }

/* ── Heatmap Cell ── */
.heatmap-cell { width: 100%; aspect-ratio: 1; border-radius: 3px;
  background: color-mix(in srgb, #067647 var(--intensity), #E4E7EC); }

/* ── Win/Loss Micro Bars ── */
.micro-bar { width: 4px; height: 16px; border-radius: 2px; display: inline-block; }
.micro-bar.win { background: #067647; }
.micro-bar.loss { background: #D92D20; }
.micro-bar.neutral { background: #E4E7EC; }

/* ── Skeleton Loader ── */
.skeleton { background: linear-gradient(90deg, #F0F0F0 25%, #E0E0E0 50%, #F0F0F0 75%);
  background-size: 200% 100%; animation: shimmer 1.5s infinite; border-radius: 4px; }
@keyframes shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

/* ── Glass Card ── */
.glass-card { background: rgba(255,255,255,0.05); backdrop-filter: blur(16px) saturate(180%);
  -webkit-backdrop-filter: blur(16px) saturate(180%);
  border: 1px solid rgba(255,255,255,0.12);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.1), 0 8px 32px rgba(0,0,0,0.2); }

/* ── Spring Animation ── */
.spring-enter { animation: springIn 400ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
@keyframes springIn { from { opacity: 0; transform: scale(0.9) translateY(8px); }
  to { opacity: 1; transform: scale(1) translateY(0); } }

/* ── Scroll-Driven Fade-In ── */
@supports (animation-timeline: view()) {
  .scroll-fade { animation: fadeUp linear both; animation-timeline: view();
    animation-range: entry 0% entry 30%; }
}
@keyframes fadeUp { from { opacity: 0; translate: 0 20px; } to { opacity: 1; translate: 0 0; } }

/* ── Reduced Motion Fallback ── */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.001ms !important;
    transition-duration: 0.001ms !important; }
}
```

---

## 📐 CATEGORY I — Spacing & Sizing Cheatsheet

```
Spacing Scale (STRICT — koi bhi doosri value nahi):
  4px   — Icon gap, badge padding, micro space
  8px   — Component internal padding, row gap  
  12px  — Card internal padding (mobile)
  16px  — Card internal padding (desktop), page side margin (mobile)
  24px  — Section gap, card gap (desktop)
  32px  — Section header to content, page padding (desktop)
  48px  — Minimum touch target height
  56px  — App bar height (mobile)
  64px  — Bottom nav height (mobile)

Font Sizes:
  10px  — Badges, timestamps, footnotes (minimum!)
  12px  — Labels, secondary text
  14px  — Body text
  16px  — Body text (desktop), input text
  18px  — Section titles
  24px  — Page titles, KPI numbers
  32px  — Hero numbers
  40px+ — Display headings

Border Radius Scale:
  4px   — Badges, chips, small buttons
  8px   — Input fields, small cards
  12px  — Buttons (48px height)
  16px  — Cards (standard)
  20px  — Large cards, bottom sheets (top corners)
  9999px — Pill buttons, full-round chips
```

---

*Last Updated: 2026-11-27 | By: Antigravity Research*
*Add more points with: "knowledge base mein add karo: ..."*

---

## 🎬 CATEGORY J — Scroll-Based Storytelling (Cinematic Landing Pages)

> **Concept:** User scroll = animation timeline. Jitna scroll, utna animation aage badhta hai. Page "sticky" rehta hai viewport mein, sirf content andar change hota hai.

### J.1 — How It Works (Architecture)

```
┌─────────────────────────────────────────────────────┐
│  NORMAL SECTION (100vh)                              │
│  "Scroll down to experience the story ↓"             │
└─────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────┐
│  SCROLL CONTAINER (500vh tall — virtual timeline)    │
│  ┌───────────────────────────────────────────────┐  │
│  │  STICKY WRAPPER (100vh — fixed to screen)     │  │
│  │  ┌─────────────────────────────────────────┐  │  │
│  │  │  <canvas> — frame rendered here         │  │  │
│  │  │  Text overlays (fade in/out by scroll%) │  │  │
│  │  └─────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────┘  │
│  (User scrolls through 500vh, canvas shows frames)   │
└─────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────┐
│  OUTRO SECTION — CTA, buy now, etc.                  │
└─────────────────────────────────────────────────────┘

Scroll Position 0%   → Frame #1
Scroll Position 25%  → Frame #30
Scroll Position 50%  → Frame #60
Scroll Position 75%  → Frame #90
Scroll Position 100% → Frame #120
```

### J.2 — The 2 Approaches

| Approach | Method | Smoothness | Complexity | Use When |
|----------|--------|-----------|-----------|---------|
| **Image Sequence (Best)** | Pre-render video → PNG/WebP frames → `<canvas>` draw | ★★★★★ | Medium | Product showcase, character animation, 3D rotation |
| **Video Scrubbing (Avoid)** | `<video>.currentTime = scroll%` | ★★☆☆☆ | Low | Simple cases only — browsers are bad at this |

> ⚠️ **NEVER** use direct `<video>` scrubbing for production. Browser video decoders can't seek frame-accurately on rapid scroll — always use **image sequence on canvas**.

### J.3 — Complete Implementation Code

```html
<!-- HTML Structure -->
<section id="scroll-story" style="height: 500vh; position: relative;">
  <div class="sticky-frame" style="position: sticky; top: 0; height: 100vh; overflow: hidden;">
    <canvas id="story-canvas" style="width:100%; height:100%; object-fit:cover;"></canvas>
    <div class="story-text" style="position:absolute; inset:0; pointer-events:none;">
      <p class="step" data-from="0" data-to="0.3">Pure milk. Every morning.</p>
      <p class="step" data-from="0.35" data-to="0.65">Delivered fresh by 7 AM.</p>
      <p class="step" data-from="0.7" data-to="1.0">Subscribe. Relax. Enjoy.</p>
    </div>
  </div>
</section>
```

```javascript
// Vanilla JS — Canvas Frame Scrubber
const canvas = document.getElementById('story-canvas');
const ctx = canvas.getContext('2d');
canvas.width = 1920; canvas.height = 1080;

const FRAME_COUNT = 120;
const frames = [];

// 1. PRELOAD all frames into memory (zero-lag scrubbing)
const getFrameUrl = i => `./frames/frame_${String(i+1).padStart(4,'0')}.webp`;
let loaded = 0;
for (let i = 0; i < FRAME_COUNT; i++) {
  const img = new Image();
  img.src = getFrameUrl(i);
  img.onload = () => { if (++loaded === FRAME_COUNT) render(0); };
  frames.push(img);
}

// 2. Render frame to canvas
function render(frameIndex) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(frames[frameIndex], 0, 0, canvas.width, canvas.height);
}

// 3. Scroll → Frame mapping (throttled via rAF)
let ticking = false;
window.addEventListener('scroll', () => {
  if (!ticking) {
    requestAnimationFrame(() => {
      const container = document.getElementById('scroll-story');
      const rect = container.getBoundingClientRect();
      const totalScrollable = container.offsetHeight - window.innerHeight;
      const scrolled = Math.max(0, -rect.top);
      const progress = Math.min(scrolled / totalScrollable, 1);
      const frameIndex = Math.min(Math.floor(progress * FRAME_COUNT), FRAME_COUNT - 1);
      render(frameIndex);
      // Fade text steps
      document.querySelectorAll('.step').forEach(step => {
        const from = parseFloat(step.dataset.from);
        const to = parseFloat(step.dataset.to);
        step.style.opacity = (progress >= from && progress <= to) ? 1 : 0;
      });
      ticking = false;
    });
    ticking = true;
  }
});
```

```javascript
// GSAP ScrollTrigger Version (Production Choice — smoother)
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const state = { frame: 0 };
const render = () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(frames[Math.round(state.frame)], 0, 0, canvas.width, canvas.height);
};

gsap.to(state, {
  frame: FRAME_COUNT - 1,
  snap: "frame",           // Always land on whole integer frame
  ease: "none",
  scrollTrigger: {
    trigger: "#scroll-story",
    start: "top top",
    end: "bottom bottom",
    pin: ".sticky-frame",
    scrub: 0.5,            // 0.5s lag = smooth momentum tracking
    onUpdate: () => requestAnimationFrame(render)
  }
});
```

### J.4 — Frame Asset Pipeline (How to Create Frames)

**Option A — From Video (User Provides Video):**
```bash
# FFmpeg: Extract 120 frames from a 4-second video
ffmpeg -i input.mp4 -vf "fps=30,scale=1920:-1" -t 4 frames/frame_%04d.webp
# -vf fps=30  → 30fps × 4sec = 120 frames
# scale=1920  → resize to 1920px wide
# .webp       → smaller than PNG, faster load
```

**Option B — AI Generated Frame Sequence:**
1. Generate frame 1 (front-facing character/object)
2. Generate frame N (rotated/different direction) with **same style/lighting**
3. Generate intermediate frames interpolated between them
4. Use `ffmpeg` or online tool to stitch into sequence

**Option C — 3D Rotation (Best for Products):**
- Use Spline.design / Three.js to render 120 frames of a 3D model rotating
- Export as WebP sequence
- Load into canvas scrubber

### J.5 — Milkman Application

For Milkman homepage scroll story:
```
Chunk 1 (0–30%,   Frames 001–036): Milkman character waking up at farm, dawn sky
Chunk 2 (31–60%,  Frames 037–072): Fresh A2 milk bottles being filled, morning mist
Chunk 3 (61–85%,  Frames 073–102): Delivery bike riding through quiet neighborhood  
Chunk 4 (86–100%, Frames 103–120): Frosted glass bottle at doorstep, sunrise glow

Text overlays synced to chunks:
  0–30%:  "Pure milk, straight from the farm"
  35–65%: "Bottled fresh every morning"
  70–100%: "At your door before 7 AM — every day"
```

### J.6 — Mandatory Agent Protocol: Ask User for Video + Progressive Chunk Loading

Jab bhi user **Scroll-Based Storytelling Landing Page** maange:
1. **Video First Ask (Rule):** Code start karne se pehle user se zaroor pucho:
   > *"Kya aapke paas iss scene/product ki video hai? Agar aap video provide kar dein, toh hum FFmpeg se usko chote-chote frame chunks (WebP) mein split karke scroll progress ke hisab se adjust kar denge; warna main browser reference lekar AI se cohesive sequential frames generate karunga."*
2. **Video → Tiny Section Chunks (`ffmpeg`):**
   ```bash
   # Step 1: High-res frames nikalo at 24fps WebP (small file size)
   ffmpeg -i user-video.mp4 -vf "fps=24,scale=1440:-1" -q:v 82 frames/frame_%04d.webp

   # Step 2 (Mobile Lite Pack): Chote 720px frames mobile users ke liye
   ffmpeg -i user-video.mp4 -vf "fps=20,scale=720:-1" -q:v 75 frames-mobile/frame_%04d.webp
   ```
3. **Chunked Progressive Preloading (Anti-Lag Mobile Rule):**
   - Total 120 frames ko 1 saath block mat karo!
   - **Chunk 1 (`001–040`)** page load hote hi immediate preload karo (Hero renders instantly).
   - **Chunk 2 (`041–080`) & Chunk 3 (`081–120`)** background mein `requestIdleCallback` / sequential promise se load karo jab tak user upar padh raha hai.
   ```javascript
   // Progressive chunk preloader (Zero mobile RAM crash)
   const isMobile = window.innerWidth < 768;
   const folder = isMobile ? './frames-mobile' : './frames';

   async function preloadChunk(start, end) {
     const jobs = [];
     for (let i = start; i <= end; i++) {
       jobs.push(new Promise(res => {
         const img = new Image();
         img.src = `${folder}/frame_${String(i).padStart(4, '0')}.webp`;
         img.onload = img.onerror = () => res();
         frames[i - 1] = img;
       }));
     }
     await Promise.all(jobs);
   }

   // Priority order: First paint first, baaki background mein
   preloadChunk(1, 35).then(() => {
     render(0);
     return preloadChunk(36, 80);
   }).then(() => preloadChunk(81, 120));
   ```
4. **Reduced Motion Fallback:** `@media (prefers-reduced-motion: reduce)` ya low-end hardware par Hero Frame #001 aur Hero Frame #120 clean static cards ki tarah render karo.

---

## 🖱️ CATEGORY K — Hover & Click-Based Interactive Characters (Smooth Frame Swap)

> **Concept:** Character ya object ke multiple directional "poses" generate karo. User jahan **hover kare ya click/tap kare**, character smoothly intermediate frames se guzarta hua uss taraf dekhe ("itna smooth ho ki pta na lage").

### K.0 — Mandatory Browser-First + Locked Base Character Pipeline

2D/3D interactive character bina consistency ke fake lagta hai. Hamesha ye 4-step pipeline follow karo:
1. **Browser Reference Step:** Pehle browser (`search_web`) par reference sites / character art styles dhoondho (e.g., Dribbble mascot, Apple Memojis, Rive avatars, realistic cartoon dairy deliveryman) taaki lighting, proportion, aur vibe real product jaisi ho.
2. **Step 1 — Locked Front Master Pose Generate Karo:** `image-generator` se pehle 1 crisp **Front Facing (`0°`)** master image generate karo on a clean solid/transparent background (fixed uniform, colors, face features, warm studio light).
3. **Step 2 — Directional Angle Frames (Same Style/Seed/Reference):** Ussi master image ko reference maankar directional turns generate karo:
   - Far Left (`-60°`), Left (`-40°`), Slight Left (`-20°`)
   - Center Front (`0°` — default)
   - Slight Right (`+20°`), Right (`+40°`), Far Right (`+60°`)
   - Bonus actions: Looking Up, Looking Down, Pointing Left/Right toward CTA card.
4. **Desktop Hover + Mobile Click Parity:** Desktop par mouse hover track hota hai; **mobile par mouse nahi hota**, isliye card/zone **click ya tap** par character smoothly uss card ya zone ki taraf turn kare!

### K.1 — How It Works

```
Sprite Sheet / Frame Array (9 frames smoothly angled):
┌──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┬──────┐
│ ←←←  │ ←←   │ ←    │  ↖   │ 👤   │  ↗   │    → │   →→ │  →→→ │
│ -60° │ -40° │ -20° │ LookL│Front │LookR │ +20° │ +40° │ +60° │
│ F[0] │ F[1] │ F[2] │ F[3] │ F[4] │ F[5] │ F[6] │ F[7] │ F[8] │
└──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┴──────┘
     ↑                          ↑                            ↑
Click/Hover LEFT          Default Center           Click/Hover RIGHT

Smooth Stepping Rule (Jarring Jump Avoid Karo!):
  Character abhi F[4] (Front) par hai, user LEFT click kare (Target = F[0]):
  ❌ BAD:  F[4] ──instant cut──▶ F[0]  (robotic teleport feel!)
  ✅ GOOD: F[4] → F[3] → F[2] → F[1] → F[0] (50ms/frame = silky smooth turn!)
```

### K.2 — CSS Spritesheet Method (Best for Zero Network Flicker)

```css
/* One frame = 200px × 300px. 9 frames total → sheet = 1800px × 300px */
.character {
  width: 200px;
  height: 300px;
  background-image: url('milkman-sprite.webp');
  background-size: 1800px 300px;  /* total_frames × frame_width */
  background-position: -800px 0;  /* Start at Center frame F[4] */
  background-repeat: no-repeat;
  will-change: background-position;
}
```

```javascript
const zone = document.getElementById('character-zone');
const sprite = document.querySelector('.character');
const TOTAL_FRAMES = 9;
const FRAME_WIDTH = 200;
const CENTER_FRAME = 4;

let currentFrame = CENTER_FRAME;
let targetFrame = CENTER_FRAME;
let lastStepTime = 0;

function smoothTurnLoop(timestamp) {
  if (currentFrame !== targetFrame && timestamp - lastStepTime >= 45) {
    // Har 45ms mein 1 intermediate frame step karo — silky head turn!
    currentFrame += currentFrame < targetFrame ? 1 : -1;
    sprite.style.backgroundPosition = `-${currentFrame * FRAME_WIDTH}px 0px`;
    lastStepTime = timestamp;
  }
  if (currentFrame !== targetFrame) {
    requestAnimationFrame(smoothTurnLoop);
  }
}

function turnCharacterTo(nextTarget) {
  targetFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, nextTarget));
  requestAnimationFrame(smoothTurnLoop);
}

// 1. Desktop Hover Tracking
zone.addEventListener('mousemove', (e) => {
  const rect = zone.getBoundingClientRect();
  const relX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
  const idx = Math.min(Math.floor((relX / rect.width) * TOTAL_FRAMES), TOTAL_FRAMES - 1);
  turnCharacterTo(idx);
});

// 2. Click / Tap Anywhere to Look Toward Click Direction (Desktop + Mobile!)
zone.addEventListener('pointerdown', (e) => {
  const rect = zone.getBoundingClientRect();
  const relX = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
  const idx = Math.min(Math.floor((relX / rect.width) * TOTAL_FRAMES), TOTAL_FRAMES - 1);
  turnCharacterTo(idx);
});

// 3. Click/Hover on Specific UI Cards (e.g., data-look-frame="1" for left CTA card)
document.querySelectorAll('[data-look-frame]').forEach(el => {
  const idx = parseInt(el.dataset.lookFrame, 10);
  el.addEventListener('mouseenter', () => turnCharacterTo(idx));
  el.addEventListener('click', () => turnCharacterTo(idx));
});

// Reset smoothly to Center Front when pointer leaves
zone.addEventListener('mouseleave', () => turnCharacterTo(CENTER_FRAME));
```

### K.3 — Individual WebP Frames Method + Smooth Stepping (Best for AI Realistic Characters)

```javascript
// Better for high-detail AI-generated character images (transparent PNG/WebP cutouts)
const frameUrls = [
  './character/angle_m60_left.webp',   // 0: Far Left
  './character/angle_m40_left.webp',   // 1: Mid Left
  './character/angle_m20_left.webp',   // 2: Slight Left
  './character/angle_front.webp',      // 3: Center Front (DEFAULT)
  './character/angle_p20_right.webp',  // 4: Slight Right
  './character/angle_p40_right.webp',  // 5: Mid Right
  './character/angle_p60_right.webp',  // 6: Far Right
];

// Immediate memory decode so swapping has 0 flicker
const decodedFrames = frameUrls.map(src => {
  const img = new Image();
  img.src = src;
  img.decode?.().catch(() => {});
  return img;
});

const charImg = document.querySelector('.character-img');
let curIdx = 3, tgtIdx = 3, lastTick = 0, animId = null;

function stepFrame(ts) {
  if (curIdx !== tgtIdx && ts - lastTick >= 50) {
    curIdx += curIdx < tgtIdx ? 1 : -1;
    charImg.src = decodedFrames[curIdx].src;
    lastTick = ts;
  }
  if (curIdx !== tgtIdx) animId = requestAnimationFrame(stepFrame);
  else animId = null;
}

function lookAtFrame(target) {
  tgtIdx = Math.max(0, Math.min(frameUrls.length - 1, target));
  if (!animId) animId = requestAnimationFrame(stepFrame);
}
```

### K.4 — How to Generate Frames (AI + Browser Reference Workflow)

**Step 1 — Browser Reference Search:** Real dairy mascot / 3D character poses online dekho (`search_web`) → mood/outfit decide karo.

**Step 2 — Locked Base Image Generate Karo (`image-generator`):**
```
Prompt: "Friendly Indian milkman character holding fresh glass milk bottle, 
studio 3D Pixar-clean style, clean transparent or solid #F6F7F9 background, 
facing camera straight ahead (0 degrees), warm morning rim light, waist-up portrait"
```

**Step 3 — Multi-Angle Consistency Frames Generate Karo:**
```
Prompt: "EXACT same Indian milkman character from reference (identical face, cap, 
blue apron, milk bottle, lighting, plain background), head and shoulders smoothly 
rotated [20 / 40 / 60] degrees to the [LEFT / RIGHT], eyes looking [LEFT / RIGHT]"
```

**Step 4 — Sprite Sheet Pack / Optimize:**
- ImageMagick (`magick +append frame_*.webp spritesheet.webp`) ya `Canvas` offscreen stitcher se ek single `.webp` sprite banao (1 HTTP request instead of 9!).
- Ya React/Vector character chahiye with <100KB footprint? **Rive (`.riv`) State Machine** use karo jisme `cursorX` / `isClicked` inputs directly bone rig ko smoothly rotate karte hain.

### K.5 — Minimum Frames Needed for Smooth Feel

| Rotation Range | Min Frames | Feel | Best Technique |
|---------------|-----------|------|---------------|
| Left ↔ Right only | 5 frames | Noticeable steps | Good with 60ms fade/step |
| Left ↔ Right only | 7–9 frames | Silky smooth turn | **Recommended for Hero AI Character** |
| Left ↔ Right + Up/Down | 9 frames (3×3 grid) | Smooth 2D gaze | Interactive assistant / mascot |
| Full 360° Product Spin | 24–36 frames | Seamless turntable | 3D milk bottle showcase |
| Ultra smooth (Apple hero) | 60–120 frames | Cinematic cinema-grade | Video → FFmpeg WebP chunks |

**Golden Rule:** `frame_count / range_degrees` ≥ 0.3 frames per degree for seamless turn + always step smoothly through intermediate frames!

### K.6 — Advanced: Mouse Eyes Tracking (Zero Frame Generation!)

For instant eye tracking inside an SVG mascot without generating frames:

```javascript
// Make SVG character pupils follow mouse or tap target
document.addEventListener('pointermove', (e) => {
  document.querySelectorAll('.eye').forEach(eye => {
    const r = eye.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const maxTravel = 5;
    eye.querySelector('.pupil').style.transform =
      `translate(${Math.cos(angle) * maxTravel}px, ${Math.sin(angle) * maxTravel}px)`;
  });
});
```

### K.7 — Milkman Application

```
Hover & Click Zones on Milkman Homepage:
  - Hero Milkman Mascot (7–9 WebP frames) → Hover moves gaze; Click on "Explore Plans" looks Left toward card; Click on "Browse Products" looks Right!
  - Fresh A2 Milk Bottle (24-frame scroll/drag spin) → Scroll down to inspect bottle 360° + milk level rising
  - Mobile Behavior → Tapping any feature pill rotates mascot smoothly to point at that feature
```

---

## 📸 CATEGORY L — Design Style Reference Gallery (Visual Proof of Every Type)

> Har design type ke saath reference image attached hai taaki dekhte hi visually difference samajh aaye — code likhne se pehle in 12 visual benchmarks se style pick karo!

---

### L.1 — Dark Premium (CRED-Style Metallic Luxury)
*Deep charcoal `#0D0F14` · Brushed metallic card · Editorial serif headline + crisp tabular sans-serif · High-contrast lime/gold CTA*

![Dark Premium CRED Style](./design-styles/01-dark-premium.jpg)

---

### L.2 — Linear / Vercel Minimalist Dark (Monochrome + 1 Accent)
*Flat obsidian `#09090B` · Zero drop shadows · Razor-thin `1px` translucent borders · Compact table rows + single electric blue accent*

![Linear Vercel Minimalist](./design-styles/02-linear-minimal.jpg)

---

### L.3 — Glassmorphism 2.0 (Liquid Glass)
*`backdrop-filter: blur(16px)` frosted panel · `1px` specular white border · Inner top edge glow · Always requires dark or aurora background behind it*

![Glassmorphism 2.0](./design-styles/03-glassmorphism-2.jpg)

---

### L.4 — Aurora / Mesh Gradient UI
*Deep `#0A0D16` canvas + localized glowing cyan/indigo/violet radial light blobs illuminating translucent cards from behind*

![Aurora Mesh Gradient](./design-styles/04-aurora-mesh.jpg)

---

### L.5 — Spatial UI / Floating Islands (visionOS Style)
*Multi-layered floating islands in 3D Z-axis space · Overhead specular rim highlights · Detached floating nav palette + side telemetry panel*

![Spatial Floating Islands](./design-styles/05-spatial-islands.jpg)

---

### L.6 — Bento Grid Layout (Apple-Style Modular Asymmetry)
*Light clean `#F6F7F9` base · 1 dominant 2×2 anchor hero tile + 4 crisp metric tiles · Clean white `#FFFFFF` + subtle `1px` `#E4E7EC` borders*

![Bento Grid Layout](./design-styles/06-bento-grid.jpg)

---

### L.7 — Material 3 / Light Native Mobile App (Android M3)
*56px sticky top app bar · Scroll-snap filter chips · Tonal surface cards · Bottom sheet interaction · Fixed bottom navigation bar with active pill*

![Material 3 Light App](./design-styles/07-material3-light.jpg)

---

### L.8 — Quick-Commerce Product Grid (Zepto / Blinkit Style)
*High-velocity shopping grid · Isolated crisp product images · `"6 AM Fresh"` urgency pill · Inline `- 1 +` card counter · Sticky floating bottom cart bar*

![Quick Commerce Zepto Style](./design-styles/08-quick-commerce.jpg)

---

### L.9 — Data Density / Sparkline KPI Card
*Minimum footprint, maximum telemetry · `tabular-nums` big figure + green delta badge + inline axis-free SVG sparkline + 1 context footer row*

![Data Density Sparkline](./design-styles/09-data-density-sparkline.jpg)

---

### L.10 — Compact Data Visuals Suite (Donut · Heatmap · Bullet · Win/Loss)
*4 zero-scroll high-density widgets: (1) Radial 3-arc donut ring, (2) 7-column delivery heatmap calendar, (3) Linear bullet target graph, (4) 30-day streak bars*

![Compact Data Visuals Suite](./design-styles/10-compact-data-visuals.png)

---

### L.11 — Scroll Storytelling (Canvas Frame Scrub)
*Sticky 100vh viewport inside tall 500vh track · Video split via FFmpeg into tiny WebP chunks → `<canvas>` draws frame matching scroll %*

![Scroll Storytelling Diagram](./design-styles/11-scroll-storytelling.jpg)

---

### L.12 — Hover & Click Frame Swap (Interactive Character)
*Locked base character → multi-angle frames (`-60°` to `+60°`) → hover OR click/tap steps smoothly through intermediate frames so turns look natural*

![Hover Frame Swap Diagram](./design-styles/12-hover-frame-swap.jpg)

---

## 📊 Quick Comparison Matrix (All 12 Styles Side-by-Side)

| # | Style Name | Background | Surface / Depth | Best Motion | Ideal Milkman Page |
|---|-----------|-----------|----------------|-------------|-------------------|
| L.1 | **Dark Premium** | `#0D0F14` obsidian | Brushed metallic + gold border | Spring hover lift + foil sheen | VIP Membership / Plans |
| L.2 | **Linear Minimal** | `#09090B` matte dark | Flat + crisp `1px` borders | Instant 100ms state snap | Staff / Admin Portal |
| L.3 | **Glassmorphism 2.0** | Dark/Aurora REQUIRED | Frosted `blur(16px)` + rim glow | Light-shift shimmer on hover | Hero Overlays / Popups |
| L.4 | **Aurora Mesh** | `#0A0D16` + color blobs | Translucent dark glass | Ambient slow aurora drift | Brand Homepage Sections |
| L.5 | **Spatial Islands** | Deep soft ambient | Z-axis parallax floating glass | Gaze tilt + Z elevation | Interactive Delivery Tracker |
| L.6 | **Bento Grid** | `#F6F7F9` crisp light | Asymmetric `#FFF` tiles + `1px` border | Scroll `fadeUp` stagger | Homepage Feature Overview |
| L.7 | **Material 3 Light** | `#F6F7F9` clean light | Tonal surfaces + rounded 16dp | Bottom sheet + press ripple | Mobile Subscription App |
| L.8 | **Quick-Commerce** | `#FFFFFF` bright clean | High-contrast cards + `- 1 +` pill | Button-to-stepper morph | Dairy Products Catalog |
| L.9 | **Data Dense KPI** | Neutral slate / light | Ultra-tight `8px` grid + `tabular-nums` | Sparkline SVG draw-on | Financial / Billing Summary |
| L.10 | **Compact Visuals** | `#FFFFFF` clean light | Donut + Heatmap + Bullet + Micro-bars | Stroke-dashoffset + tap sheet | Delivery Calendar & Cycle Stats |
| L.11 | **Scroll Storytelling** | Full-bleed dark/cinema | Sticky `<canvas>` + fade text overlays | Scrubbed FFmpeg WebP chunks | Cinematic Brand Hero Story |
| L.12 | **Hover/Click Character** | Any clean hero canvas | Locked master pose → multi-angle frames | 45ms smooth intermediate stepping | Mascot Greeting & Interactive CTA |

---

## 🧩 CATEGORY M — Website Archetypes & Rated Tech-Stack Combinations (`C1–C7`)

> Har website requirement ke liye best rated tech combination choose karo — condition ke hisab se Pros & Cons hamesha user ko Rule 0 report mein batao.

### M.1 — All 7 Rated Combinations Matrix

| ID | Stack Combination | Rating | Can Build? | Best Website / Page Types |
|----|------------------|--------|-----------|---------------------------|
| **C1** | `React (or Astro Islands) + Vite + TypeScript + Tailwind v4 + GSAP (ScrollTrigger + SplitText) + Lenis + Three.js / GLSL Shaders` | **9.8 / 10** | **Yes (100%)** | Cinematic Scroll Storytelling, Luxury Flagships, Awwwards Motion Pages |
| **C2** | `Next.js (App Router) + TypeScript + Tailwind v4 + Framer Motion (motion/react)` | **9.6 / 10** | **Yes (100%)** | Fullstack E-Commerce Storefronts, Subscriptions, Auth + Cart Apps |
| **C3** | `React + Vite + TypeScript + Tailwind v4 + Framer Motion + Custom SVG Micro-Charts` | **9.5 / 10** | **Yes (100%)** | Data-Dense Dashboards, Staff/Admin Portals, Fintech Passbooks |
| **C4** | `Astro + Tailwind v4 + GSAP + Rive (.riv) / Lottie + Isolated React Islands` | **9.4 / 10** | **Yes (Conditional `.riv`)** | Ultra-Fast SEO Launch Pages + Interactive Mascot Hero Sites |
| **C5** | `React + Vite + TypeScript + Three.js (@react-three/fiber) + GLSL + Tailwind v4 + GSAP` | **9.0 / 10** | **Yes (Conditional `.glb`)** | 360° 3D Product Configurators, Spatial Islands UI, Virtual Showrooms |
| **C6** | `SvelteKit (or Vue 3 + Vite) + TypeScript + Tailwind v4 + GSAP` | **8.8 / 10** | **Yes (100%)** | Lightweight Micro-SaaS Utilities, Interactive Tools, Lean PWAs |
| **C7** | `Modular Vanilla HTML + Scoped CSS + ES Modules JS + GSAP/Lenis CDN + Inline SVG + Canvas` | **8.3 / 10** | **Yes (100%)** | Zero-Build Legacy Drop-Ins (`milkman.site` current Express repo safe updates) |

### M.2 — Pros & Cons Breakdown (Strict Honesty)

1. **`C1` (Motion Flagship):**
   - *Pros:* Silky GLSL liquid gradients, zero boxy text cards, butter Lenis+GSAP scroll choreography, Penpot Flex/Grid token parity.
   - *Cons:* Requires Vite build step; heavy GPU shaders need `prefers-reduced-motion` and mobile budget-device frame guards.
2. **`C2` (Fullstack E-Commerce):**
   - *Pros:* Top Google SEO (SSR/ISR), seamless Framer `AnimatePresence` / `layoutId` drawers & steppers, unified TS backend+frontend.
   - *Cons:* Requires Node/Edge hosting and migration for static repos; less suited for extreme raw WebGL timelines without wrappers.
3. **`C3` (SaaS / Fintech Dashboard):**
   - *Pros:* Fluid Framer `layout` reordering, TypeScript data safety, ultra-sharp lightweight SVG sparklines/donuts/bullet bars.
   - *Cons:* Client SPA isn't SEO-indexed cleanly (best for authenticated portals/dashboards).
4. **`C4` (SEO + Mascot Islands):**
   - *Pros:* `0 KB` idle JS, 99–100 Lighthouse speed, interactive mascot island < 100 KB.
   - *Cons:* Cross-page cart/auth state less seamless than Next.js; bespoke `.riv` binary animations need Rive Studio or SVG/angle-frame fallback.
5. **`C5` (3D Spatial Showroom):**
   - *Pros:* Real-time PBR metallic/gemstone reflections + cursor/scroll 3D interaction.
   - *Cons:* Heavy `.glb` assets (`2–8 MB`) need loading states & image fallbacks on slow networks; sculpted character `.glb` requires Free Hunyuan3D/TRELLIS + Mixamo or Blender.
6. **`C6` (Lean Svelte / Vue):**
   - *Pros:* Smallest runtime bundle, built-in sleek transitions.
   - *Cons:* Smaller community UI kit ecosystem compared to React/Next.
7. **`C7` (Zero-Build Drop-In):**
   - *Pros:* Zero build tooling risk on `milkman.site` Express server; preserves Auth/DB/Cart safety cleanly; GSAP/Lenis still loadable via CDN.
   - *Cons:* No React Framer `layoutId`, Tailwind v4 compiler, or `.tsx` component architecture.

### M.3 — 100% Free 3D Animated Character Pipelines (Zero Paid Credits)

- **Path 1 — Free Cloud AI Image-to-3D (`Hunyuan3D-2.0` / `TRELLIS` on Hugging Face Spaces + `Adobe Mixamo`):**
  1. Generate crisp Front T-Pose master image using `image-generator`.
  2. Upload to free Hugging Face Space (`Tencent-Hunyuan/Hunyuan3D-2` for photorealistic PBR textures OR `microsoft/TRELLIS` for crisp complex geometry) → export **`.glb`**.
  3. Upload to **Adobe Mixamo** (`mixamo.com` — 100% free) → auto-rig skeleton + download `Idle`, `Wave`, `Walk` animation clips.
  4. Load & trigger in browser via **Three.js `GLTFLoader` + `AnimationMixer` (`C5`)** on scroll/hover/click (with cursor bone head-tracking!).
- **Path 2 — 100% Free Avatar Tools (`Ready Player Me` / `VRoid Studio`) + `Blender` (`blender.org`):**
  - Build stylized or human avatars free -> export `.glb`/`.vrm` -> clean/combine animations via free **Blender** (`blender --background --python ...` CLI scriptable by agent!) -> Three.js web render.
- **Path 3 — Zero 3D Asset Fallback (Instant Web Ready):**
  - Stylized procedural **Three.js** mascot OR 3D-rendered multi-angle `.webp` frame-swap (`Category K`, `~45ms` smooth stepping).

---

*Knowledge Base Updated: 2026-11-29 | Categories A–M Complete (Penpot Co-Design + C1–C7 Tech Matrix + Free 3D Character Pipeline)*