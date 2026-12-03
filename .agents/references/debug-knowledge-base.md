# STRICT RULE 3 HANDBOOK — Smart Debugging, Human-Behavior QA & Self-Healing Protocol

> **[STATUS: ACTIVE REFERENCE HANDBOOK — STRICT RULE 3]**
> Full operational companion to `.agents/rules/debug-protocol.md`. Covers real-user pain sensing, automated Puppeteer diagnostics, installed Chrome DevTools MCP deep audits, collaborative root-cause debugging, tiered self-healing guardrails, and Milkman Dairy verification checklists.

---

## 🎯 Core Philosophy: "Code Padhna Kaafi Nahi, Real Human User Bankar Feel Karna Zaroori Hai"

Aam AI agent sirf source code padhkar assume kar leta hai ki sab sahi chal raha hai. Real human user ko sirf **screen par dikhta hua result aur feel hone wali speed/clarity** dikhti hai:
- Button dabane ke `100ms` ke andar kuch na ho toh insaan usey *"dead / hang"* samajhta hai.
- Mobile `360px` par text box se bahar kat jaye ya sticky header headline chhupa de toh user turant trust kho deta hai.
- Slow internet par user agar 2 baar Pay/Order dabaa de aur 2 orders ban jayein, toh business aur trust dono toot-te hain.

Isiliye **STRICT RULE 3** do-step + tiered self-healing system par kaam karta hai:
1. **Step 1 — Smart Human User Simulation & Pain Sensing**
2. **Step 2 — Smart Debugger Discussion & Collaborative Fix Selection**
3. **Tiered Auto-Fix Guardrails (Safe Micro Visual Self-Heal vs Rule 0 Approval Gate)**

---

## 1. Step 1: Human User Simulation & "Pain Sensing" Playbook

Kisi bhi feature, page, ya component ko test karte waqt agent code ko blind trust nahi karega — woh live browser + server logs par in **5 human angles** se test karega:

### 1.1 Real Click, Hover & Latency Sensing (`INP` / Responsiveness Feel)
- Page ke har interactive element (CTA buttons, tabs, nav links, modals, drawers, quantity steppers, form submits) ko **real browser click/tap** karke test karo.
- **Perceived Latency Thresholds:**
  - `0 – 100ms`: Instant natural human feel (Target).
  - `100ms – 150ms`: Noticeable delay — UI par immediate pressed state / optimistic UI / micro-loader hona chahiye.
  - `> 150ms` bina visual feedback ke: **Lag / Dead-Click Bug** flag karo.
- Check karo ki action complete hone ke baad user ko clear feedback (toast, popup, updated count, disabled spinner) mil raha hai ya nahi.

### 1.2 Scroll Feel & Visual Stability (`CLS` / Sticky Traps)
- Page ko upar se neeche slowly aur fast scroll karo:
  - **Cumulative Layout Shift (`CLS`) Target `< 0.1`:** Images, fonts, ya async API cards load hone par button ya text niche khisakna nahi chahiye (warna user galat jagah click kar dega).
  - **Sticky / Fixed Overlay Check:** Fixed header, bottom navigation, ya floating action button kisi heading, input field, ya button ko dhak toh nahi raha?
  - **Scroll Lock Trap Check:** Modal/drawer khulne aur band hone ke baad page wapas smoothly scroll ho raha hai ya freeze ho gaya?

### 1.3 Mobile & Multi-Viewport Geometry (`360px` to `1366px`)
- Real user mobile par aata hai: kam se kam `360px`, `390px`, `412px`, `768px`, aur `1366px` viewports check karo.
- Verify karo:
  - Zero horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth`).
  - Tap targets mobile par thumb-friendly hon (`>= 44–48px` effective tap zone) aur keyboard open/bottom bar se overlap na hon.
  - Text apni card/pill/button boundary ke andar cleanly fit ho — koi overflow, awkward mid-word cut, ya box overlap na ho.

### 1.4 Unhappy Paths & "Impatient Human" Chaos Checks
Sirf ideal path ("happy path") test mat karo. Real insaan yeh galti/harkatein karta hai:
- **Rapid Double Click:** Submit/Checkout/OTP button par `2x–3x` jaldi tap — duplicate API call ya double cart item toh nahi ban raha?
- **Dirty Inputs:** Khali form submit, sirf spaces `"   "`, galat phone number, special characters.
- **Mid-Flow Interruption:** Modal kholkar browser `Back` dabana, page refresh (`F5`) karna cart/state change ke baad (data persist hota hai ya udd jata hai?).
- **Slow Network / Offline Check:** Throttled latency (`Slow 3G` / delayed API) par loading state cleanly dikhti hai ya silent crash hota hai?

### 1.5 Backend, Logs & Cross-Portal Truth Sync
- Sirf frontend UI par green toast dekh kar mat rukna:
  - Live backend console / task logs (`task-*.log`, Express stdout/stderr) check karo ki koi silent `500`, unhandled rejection, CORS warning, ya DB timeout toh nahi aaya.
  - Network tab / API response status inspect karo (`4xx` / `5xx` = failure flag).
  - Agar data doosre screen/portal (e.g., Cart -> Checkout -> `staff.html` ya Reload -> `subscription.html`) ko affect karta hai toh wahan jakar confirm karo.

---

## 2. Automated Diagnostics: Puppeteer Geometry Script + Chrome DevTools MCP

> Project mein **double debugging engine** available hai:
> 1. **Puppeteer (`node_modules/puppeteer`)** — Automated headless 5-viewport (`360/390/412/768/1366px`) batch audit script ke liye.
> 2. **Chrome DevTools Plugin (`chrome-devtools-plugin`)** — Live interactive debugging, CSS cascade inspection, Performance trace (`LCPBreakdown`), Lighthouse a11y audit, Cookie/Session inspection, aur isolated fresh-user testing ke liye.

### 2A. Puppeteer "Human Eyes & Geometry" Batch Harness

```js
// Rule 3 Diagnostic Snippet — Multi-Viewport Geometry, Overflow, CLS, Latency & Error Sensor
// Viewports: [360, 390, 412, 768, 1366]

async function runHumanDiagnostics(page) {
  await page.evaluateOnNewDocument(() => {
    window.__rule3Metrics = {
      cls: 0,
      maxClickLatencyMs: 0,
      slowInteractions: []
    };

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) {
            window.__rule3Metrics.cls += entry.value;
          }
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch {}

    try {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'click' || entry.name === 'pointerdown') {
            const delayMs = Math.round(entry.processingStart - entry.startTime);
            if (delayMs > window.__rule3Metrics.maxClickLatencyMs) {
              window.__rule3Metrics.maxClickLatencyMs = delayMs;
            }
            if (delayMs > 100) {
              window.__rule3Metrics.slowInteractions.push({
                type: entry.name,
                delayMs,
                target: entry.target?.tagName || 'unknown'
              });
            }
          }
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    } catch {}
  });
}

async function inspectDomPainPoints(page) {
  return page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isVisible = (el) => {
      const style = getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const horizontalOverflow = document.documentElement.scrollWidth > vw + 1;

    const textOverflows = [];
    for (const el of document.querySelectorAll('h1,h2,h3,h4,p,span,a,button,label,div,td,th,li')) {
      if (!isVisible(el) || !el.innerText?.trim()) continue;
      if (el.children.length > 3) continue;
      const style = getComputedStyle(el);
      const clipsX = ['hidden', 'clip', 'ellipsis'].includes(style.overflowX) || style.textOverflow === 'ellipsis';
      const clipsY = ['hidden', 'clip'].includes(style.overflowY);

      if (el.scrollWidth > el.clientWidth + 2) {
        textOverflows.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
          issue: clipsX ? 'horizontal-text-clipped' : 'horizontal-text-overflow',
          scrollW: el.scrollWidth,
          clientW: el.clientWidth,
          sample: el.innerText.trim().slice(0, 40)
        });
      } else if (clipsY && el.scrollHeight > el.clientHeight + 2) {
        textOverflows.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          className: typeof el.className === 'string' ? el.className.slice(0, 60) : '',
          issue: 'vertical-text-clipped',
          scrollH: el.scrollHeight,
          clientH: el.clientHeight,
          sample: el.innerText.trim().slice(0, 40)
        });
      }
    }

    const fixedEls = [...document.querySelectorAll('header, nav, [class*="sticky"], [class*="fixed"], button')]
      .filter((el) => {
        if (!isVisible(el)) return false;
        const pos = getComputedStyle(el).position;
        return pos === 'fixed' || pos === 'sticky';
      })
      .map((el) => ({ el, rect: el.getBoundingClientRect() }));

    const overlaps = [];
    const targets = [...document.querySelectorAll('h1, h2, input, textarea, button, a.cta')].filter(isVisible);
    for (const f of fixedEls) {
      for (const t of targets) {
        if (f.el.contains(t) || t.contains(f.el)) continue;
        const tr = t.getBoundingClientRect();
        if (tr.bottom < 0 || tr.top > vh) continue;
        const overlapX = Math.max(0, Math.min(f.rect.right, tr.right) - Math.max(f.rect.left, tr.left));
        const overlapY = Math.max(0, Math.min(f.rect.bottom, tr.bottom) - Math.max(f.rect.top, tr.top));
        if (overlapX > 12 && overlapY > 6) {
          overlaps.push({
            fixed: f.el.tagName.toLowerCase() + (f.el.id ? '#' + f.el.id : ''),
            covered: t.tagName.toLowerCase() + (t.id ? '#' + t.id : ''),
            overlapPx: { x: Math.round(overlapX), y: Math.round(overlapY) },
            textSample: (t.innerText || t.placeholder || '').trim().slice(0, 35)
          });
        }
      }
    }

    const brokenImages = [...document.querySelectorAll('img')]
      .filter((img) => img.complete && img.naturalWidth === 0)
      .map((img) => img.getAttribute('src'));

    return {
      viewport: { vw, vh },
      horizontalOverflow,
      cls: Number((window.__rule3Metrics?.cls || 0).toFixed(4)),
      maxClickLatencyMs: window.__rule3Metrics?.maxClickLatencyMs || 0,
      slowInteractions: window.__rule3Metrics?.slowInteractions || [],
      textOverflows: textOverflows.slice(0, 15),
      overlaps: overlaps.slice(0, 10),
      brokenImages
    };
  });
}
```

### 2B. Chrome DevTools Plugin Deep-Inspection Playbook

Jab bug subtle ho (slow loading, CSS override, cookie/session redirect fail, ya accessibility issue), tab **Chrome DevTools MCP** ke yeh built-in tools use honge:

1. **DOM, Accessibility Tree & Deterministic Clicking (`chrome-devtools`):**
   - `take_snapshot` se poori page ki Accessibility Tree (`uid`s ke saath) check karo; `get_css_styles` se exact CSS cascade, overridden rules, aur CSS variables verify karo.
   - `evaluate_script` se runtime DOM geometry (`scrollWidth > clientWidth`, bounding-box collisions) directly live tab mein run karo.
   - `list_console_messages` (`types: ["issue"]`, `includePreservedMessages: true`) se native Chrome browser issues (missing ARIA labels, low contrast warnings, third-party/SameSite cookie warnings) pakdo.
2. **Speed & LCP Bottleneck Trace (`debug-optimize-lcp`):**
   - `performance_start_trace` (`reload: true, autoStop: true`) + `performance_analyze_insight` (`LCPBreakdown`, `DocumentLatency`, `RenderBlocking`, `LCPDiscovery`) chalao.
   - **LCP Target:** `<= 2.5s` (Good), `2.5–4.0s` (Needs Improvement), `> 4.0s` (Poor).
3. **Fresh User / Auth / Cookie Session Testing (`cookie-debugging`):**
   - Login/OTP/Session check karte waqt `new_page` with `isolatedContext` use karo taaki clean-slate first-time user experience test ho sake bina active cookies kharab kiye.
   - `list_network_requests` + `get_network_request` se outgoing `Cookie` aur response `Set-Cookie` (`HttpOnly`, `SameSite`, `Path`, `Domain`, `Secure`) inspect karo.
4. **Lighthouse & Keyboard Accessibility (`a11y-debugging`):**
   - `lighthouse_audit` (`mode: "navigation"`) se automated scores check karo.
   - `press_key` (`Tab`, `Shift+Tab`) + `take_snapshot` se keyboard focus movement aur modal focus trap test karo; interactive tap targets `>= 48x48px` (per web.dev) verify karo.
5. **Memory Leaks (`memory-leak-debugging`):**
   - Modal/tab open-close ko `10x` repeat karke heap snapshots compare karne ka workflow (when `--memoryDebugging` flag is enabled in MCP server config).

---

## 3. Step 2: Smart Debugger Collaboration Format

Jab bhi Step 1 mein koi bug, delay, ya ajeeb behaviour mile (except Tier 1 micro CSS glitches during active implementation), agent user se **conversational debugger format** mein baat karega:
1. **Kya Feel Hua / Kya Error Mili:** Exact route, viewport, reproduction steps, screenshot/metric/log proof.
2. **Asli Root Cause:** Verified file, function, CSS rule, ya API/DB query bottleneck.
3. **Thik Karne Ke Tareeke (2–3 Options + Custom Recommended Way):** Minimal patch vs Clean structural fix + Pros & Cons.
4. **Approval Gate:** *"Bhai, inme se konsa tareeka use karun — approval milte hi isse fix karke dobara live verify karta hoon?"*

---

## 4. Tiered Auto-Fix Matrix (Rule 0 & Rule 1 Safe Guardrails)

| Category | Examples | Agent Action | Rule 0 / Rule 1 Alignment |
| :--- | :--- | :--- | :--- |
| **Tier 1: Safe Micro Visual Self-Heal** *(Sirf active approved UI work/verification ke dauran)* | • Text box/card overflow (`scrollWidth > clientWidth`)<br>• Flex child `min-width: 0` missing overflow<br>• `overflow-wrap: anywhere` missing<br>• Single non-core badge horizontal bleed on `360px` | **Auto-fix + re-verify in Puppeteer**, aur final reply mein clearly disclose karo. | Protected core (`auth`, `products`, `cart`, DB) untouched rehta hai. |
| **Tier 2: Logic, Latency, API, DB, ya Existing Bug Report** | • Dead click / slow API (`> 150ms`)<br>• Double-submit / Cart state bug<br>• Sticky header/navigation rewrite<br>• Backend `500` / Turso DB / Auth / OTP<br>• Any user-reported existing bug | **NEVER edit directly.** Complete Step 1 diagnosis -> present **Step 2 Discussion Format** -> wait for user choice. | 100% compliant with **STRICT RULE 0** & **STRICT RULE 1**. |

---

## 5. Milkman Critical Flows & Parity Checklist

Fix ya feature deploy karne se pehle pakka verify karein:
1. **Auth & Session (`#authModal`, `#authBtn`):** Invalid phone error handling, OTP verification, session persistence on reload.
2. **Plans, Custom Builder & Cart (`#plans`, `#productsGrid`, `#cartSection`):** Double-tap protection, `localStorage.milkmanCart` reload persistence, `#checkoutForm` reveal.
3. **Subscription & Live Khata (`subscription.html`):** Empty vs Error state (`#subErrorView` never fakes empty on server failure), `#subTabsWrapper` switcher, `#togglePauseBtn` cut-off handling, `#youpiTestModal` payment flow.
4. **Syntax, Sync & Logs:** `node --check <js-file>`, `website/` <-> `public/` byte parity (Strict Rule 5), `0` console/HTTP `>=400` errors, clean backend stdout (`task-*.log`).
