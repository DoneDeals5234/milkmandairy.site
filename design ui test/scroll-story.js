/**
 * Aurelia Heritage — Scroll Storytelling & Interactive Vault Engine
 * Purely isolated inside design ui test/ (Zero external repo code touched)
 * Techniques: Progressive Chunk WebP Preloading + Smooth Lerp Canvas Scrub +
 *             Scroll-Linked SVG Facets + 2.2x Optical Loupe + M3 Bottom Sheet
 */

(() => {
  'use strict';

  const TOTAL_FRAMES = 90;
  const FRAME_DIR = './assets/frames';
  const PIECES = {
    ring: {
      id: 'ring',
      name: 'The Sovereign Solitaire',
      alloy: '24K Fairmined Gold',
      carat: '4.02 ct',
      clarity: 'D / Flawless',
      price: '₹11,85,000',
      status: 'Available',
      statusType: 'ok',
      img: './assets/ring.jpg',
      dossier: 'GIA #74920194 • Laser-inscribed 57-facet round brilliant suspended in cold-hammered brushed gold.'
    },
    collar: {
      id: 'collar',
      name: 'Celestial Filigree Collar',
      alloy: '18K Yellow Gold',
      carat: '14.80 tcw',
      clarity: 'D / VVS2',
      price: '₹26,40,000',
      status: 'Available',
      statusType: 'ok',
      img: './assets/necklace.jpg',
      dossier: '380 atelier hours • Individual hand-claw-set marquise & pear diamonds without adhesive backing.'
    },
    bangle: {
      id: 'bangle',
      name: 'Chiseled Helios Bangle',
      alloy: '24K Hammered Gold',
      carat: '6.15 tcw',
      clarity: 'E / VVS1',
      price: '₹7,35,000',
      status: 'Numbered 03/05',
      statusType: 'warn',
      img: './assets/bangle.jpg',
      dossier: 'Molten volcanic hand-chiseled cuff inlaid with precision baguette diamond channels.'
    },
    nightfall: {
      id: 'nightfall',
      name: 'Vendôme Emerald Cut',
      alloy: 'Platinum 950',
      carat: '5.50 ct',
      clarity: 'F / IF',
      price: '₹18,90,000',
      status: 'In Salon',
      statusType: 'warn',
      img: './assets/ring.jpg',
      dossier: 'Hall-of-mirrors step-cut emerald diamond flanked by tapered shield baguettes in Geneva Pt950.'
    }
  };

  /* ── State ── */
  const vaultSet = new Set();
  const frames = new Array(TOTAL_FRAMES);
  let targetProgress = 0;
  let smoothProgress = 0;
  let lastRenderedIdx = -1;
  let lastScrollY = window.scrollY;
  let rafActive = false;

  /* ── DOM Elements ── */
  const canvas = document.getElementById('storyCanvas');
  const ctx = canvas.getContext('2d');
  const storySection = document.getElementById('scroll-story');
  const chapterCards = Array.from(document.querySelectorAll('.chapter-card'));
  const frameReadouts = Array.from(document.querySelectorAll('[data-frame-readout]'));
  const scrubPct = document.getElementById('scrubPct');
  const scrubThumb = document.getElementById('scrubThumb');
  const scrubJumps = Array.from(document.querySelectorAll('.scrub-jump'));
  const facetPaths = Array.from(document.querySelectorAll('.facet-path'));
  const opticalAngleLabel = document.getElementById('opticalAngleLabel');
  const scrollCue = document.getElementById('scrollCue');
  const chunkBar = document.getElementById('chunkLoaderBar');
  const chunkFill = document.getElementById('chunkLoaderFill');
  const siteHeader = document.getElementById('siteHeader');

  /* ========================================================================
     1. PROGRESSIVE CHUNK FRAME PRELOADER (Category J.6 — Mobile Friendly)
     ======================================================================== */
  const frameUrl = (indexZeroBased) =>
    `${FRAME_DIR}/frame_${String(indexZeroBased + 1).padStart(4, '0')}.webp`;

  let loadedCount = 0;
  function loadChunk(startIdx, endIdx) {
    const jobs = [];
    for (let i = startIdx; i <= endIdx; i++) {
      jobs.push(new Promise((resolve) => {
        const img = new Image();
        img.src = frameUrl(i);
        img.onload = img.onerror = () => {
          frames[i] = img;
          loadedCount++;
          const pct = Math.min(100, Math.round((loadedCount / TOTAL_FRAMES) * 100));
          if (chunkFill) chunkFill.style.width = `${pct}%`;
          if (i === 0 && img.complete && img.naturalWidth > 0) drawFrame(0);
          if (loadedCount >= TOTAL_FRAMES && chunkBar) chunkBar.classList.add('is-done');
          resolve();
        };
      }));
    }
    return Promise.all(jobs);
  }

  // Priority Chunk 1 (0..29) for immediate hero canvas paint, then Chunks 2 & 3
  loadChunk(0, 29)
    .then(() => loadChunk(30, 59))
    .then(() => loadChunk(60, TOTAL_FRAMES - 1));

  /* ========================================================================
     2. CANVAS DRAW ENGINE (Cover-Fit Scaling + Nearest Loaded Fallback)
     ======================================================================== */
  function findNearestReadyFrame(idx) {
    if (frames[idx] && frames[idx].complete && frames[idx].naturalWidth > 0) return frames[idx];
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      if (idx - offset >= 0 && frames[idx - offset]?.naturalWidth > 0) return frames[idx - offset];
      if (idx + offset < TOTAL_FRAMES && frames[idx + offset]?.naturalWidth > 0) return frames[idx + offset];
    }
    return null;
  }

  function drawFrame(idx) {
    const img = findNearestReadyFrame(idx);
    if (!img) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  function updateUIForProgress(p) {
    const frameIdx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(p * (TOTAL_FRAMES - 1))));
    if (frameIdx !== lastRenderedIdx) {
      drawFrame(frameIdx);
      lastRenderedIdx = frameIdx;
    }

    // Chapter overlays
    chapterCards.forEach((card) => {
      const min = parseFloat(card.dataset.min);
      const max = parseFloat(card.dataset.max);
      card.classList.toggle('is-active', p >= min && p < max);
    });

    const fLabel = `FRAME ${String(frameIdx + 1).padStart(2, '0')} / ${TOTAL_FRAMES}`;
    frameReadouts.forEach((el) => { el.textContent = fLabel; });

    // Right-edge brutalist scrub rail
    if (scrubPct) scrubPct.textContent = `${String(Math.round(p * 100)).padStart(2, '0')}%`;
    if (scrubThumb) {
      const trackHeight = scrubThumb.parentElement ? scrubThumb.parentElement.clientHeight : 112;
      const maxTravel = Math.max(20, trackHeight - 24);
      scrubThumb.style.setProperty('--scrub-y', `${(p * maxTravel).toFixed(1)}px`);
    }

    const activeChapterIdx = p < 0.34 ? 0 : p < 0.68 ? 1 : 2;
    scrubJumps.forEach((btn, idx) => btn.classList.toggle('is-current', idx === activeChapterIdx));

    // Only keep fixed scrub-rail visible while inside the Scroll Storytelling stage
    const scrubRail = document.querySelector('.scrub-rail');
    if (scrubRail && storySection) {
      const storyRect = storySection.getBoundingClientRect();
      const insideStory = storyRect.bottom > window.innerHeight * 0.42;
      scrubRail.classList.toggle('is-story-active', insideStory);
    }

    // Scroll-linked SVG facet stroke draw-on & angle readout
    const dashOffset = Math.max(0, 0.85 - p * 0.85);
    facetPaths.forEach((path) => path.style.setProperty('--facet-offset', dashOffset.toFixed(3)));
    if (opticalAngleLabel) {
      const deg = String(Math.round(p * 360)).padStart(3, '0');
      opticalAngleLabel.textContent = `ORBIT ${deg}° • SCINTILLATION`;
    }

    if (scrollCue) scrollCue.classList.toggle('is-hidden', p > 0.08);
  }

  function computeScrollProgress() {
    const rect = storySection.getBoundingClientRect();
    const totalScrollable = Math.max(1, storySection.offsetHeight - window.innerHeight);
    const scrolled = Math.max(0, -rect.top);
    return Math.min(1, Math.max(0, scrolled / totalScrollable));
  }

  function scrubTick() {
    const diff = targetProgress - smoothProgress;
    if (Math.abs(diff) > 0.0008) {
      smoothProgress += diff * 0.18; // Smooth velocity damping
      updateUIForProgress(smoothProgress);
      requestAnimationFrame(scrubTick);
    } else {
      smoothProgress = targetProgress;
      updateUIForProgress(smoothProgress);
      rafActive = false;
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.addEventListener('scroll', () => {
    // Collapsing Header Direction Logic (Desktop)
    const curY = window.scrollY;
    if (siteHeader) {
      siteHeader.classList.toggle('is-hidden', curY > 120 && curY > lastScrollY);
    }
    lastScrollY = curY;

    targetProgress = computeScrollProgress();
    if (reducedMotion) {
      updateUIForProgress(targetProgress);
      return;
    }
    if (!rafActive) {
      rafActive = true;
      requestAnimationFrame(scrubTick);
    }
  }, { passive: true });

  // Jump-to-chapter triggers
  document.querySelectorAll('[data-jump]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetP = parseFloat(btn.dataset.jump);
      const totalScrollable = Math.max(0, storySection.offsetHeight - window.innerHeight);
      const targetY = storySection.offsetTop + targetP * totalScrollable;
      window.scrollTo({ top: targetY, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  /* ========================================================================
     3. INTERACTIVE 2.2X MACRO OPTICAL LOUPE
     ======================================================================== */
  const loupeZone = document.getElementById('loupeZone');
  const loupeLens = document.getElementById('loupeLens');
  if (loupeZone && loupeLens) {
    loupeLens.style.backgroundImage = `url('${loupeZone.dataset.src}')`;
    loupeZone.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = loupeZone.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const zoom = 2.2;
      loupeZone.classList.add('is-loupe-active');
      loupeLens.style.left = `${x}px`;
      loupeLens.style.top = `${y}px`;
      loupeLens.style.backgroundSize = `${r.width * zoom}px ${r.height * zoom}px`;
      const bgX = -(x * zoom - loupeLens.offsetWidth / 2);
      const bgY = -(y * zoom - loupeLens.offsetHeight / 2);
      loupeLens.style.backgroundPosition = `${bgX}px ${bgY}px`;
    });
    loupeZone.addEventListener('pointerleave', () => {
      loupeZone.classList.remove('is-loupe-active');
    });
  }

  /* ========================================================================
     4. SOLITAIRES MATRIX (Desktop Table + Mobile List Rows) & VAULT SHEET
     ======================================================================== */
  const desktopBody = document.getElementById('matrixDesktopBody');
  const mobileBody = document.getElementById('matrixMobileBody');
  const sheetBackdrop = document.getElementById('sheetBackdrop');
  const drawerSheet = document.getElementById('drawerSheet');
  const sheetEyebrow = document.getElementById('sheetEyebrow');
  const sheetTitle = document.getElementById('sheetTitle');
  const sheetBody = document.getElementById('sheetBody');

  function syncVaultCounts() {
    const count = vaultSet.size;
    ['vaultCountDesktop', 'vaultCountMobile', 'vaultCountBnav'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(count);
    });
    document.querySelectorAll('[data-reserve]').forEach((btn) => {
      const id = btn.dataset.reserve;
      const saved = vaultSet.has(id);
      btn.classList.toggle('is-saved', saved);
      const icon = btn.querySelector('.ms');
      const label = btn.querySelector('.btn-label');
      if (icon) icon.textContent = saved ? 'check_circle' : 'bookmark_add';
      if (label) label.textContent = saved ? 'IN VAULT' : (btn.closest('.piece-card') ? 'RESERVE' : 'RESERVE IN VAULT');
    });
  }

  function toggleReserve(pieceId) {
    if (!PIECES[pieceId]) return;
    if (vaultSet.has(pieceId)) vaultSet.delete(pieceId);
    else vaultSet.add(pieceId);
    syncVaultCounts();
  }

  document.querySelectorAll('[data-reserve]').forEach((btn) => {
    btn.addEventListener('click', () => toggleReserve(btn.dataset.reserve));
  });

  function openSheet(eyebrow, title, html) {
    sheetEyebrow.textContent = eyebrow;
    sheetTitle.textContent = title;
    sheetBody.innerHTML = html;
    sheetBackdrop.classList.add('is-open');
    drawerSheet.classList.add('is-open');
  }

  function closeSheet() {
    sheetBackdrop.classList.remove('is-open');
    drawerSheet.classList.remove('is-open');
  }

  document.getElementById('closeSheetBtn')?.addEventListener('click', closeSheet);
  sheetBackdrop?.addEventListener('click', closeSheet);

  function openPieceDossier(pieceId) {
    const p = PIECES[pieceId];
    if (!p) return;
    const saved = vaultSet.has(p.id);
    openSheet('LABORATORY DOSSIER', p.name, `
      <img src="${p.img}" alt="${p.name}" style="width:100%;height:200px;object-fit:cover;border:1px solid var(--gold-dim);margin-bottom:16px;" />
      <p style="font-size:14px;color:var(--ink-muted);margin-bottom:16px;">${p.dossier}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:24px;font-family:var(--font-mono);font-size:12px;">
        <div style="padding:12px;border:1px solid var(--gold-dim);"><span style="color:var(--ink-muted);display:block;font-size:10px;">ALLOY</span>${p.alloy}</div>
        <div style="padding:12px;border:1px solid var(--gold-dim);"><span style="color:var(--ink-muted);display:block;font-size:10px;">CARAT</span>${p.carat}</div>
        <div style="padding:12px;border:1px solid var(--gold-dim);"><span style="color:var(--ink-muted);display:block;font-size:10px;">CLARITY</span>${p.clarity}</div>
        <div style="padding:12px;border:1px solid var(--gold-dim);"><span style="color:var(--ink-muted);display:block;font-size:10px;">VALUATION</span>${p.price}</div>
      </div>
      <button type="button" class="btn-gold" id="sheetToggleBtn" style="width:100%;">
        ${saved ? 'REMOVE FROM VAULT' : 'ADD TO PRIVATE VAULT'}
      </button>
    `);
    document.getElementById('sheetToggleBtn')?.addEventListener('click', () => {
      toggleReserve(p.id);
      openPieceDossier(p.id);
    });
  }

  function openVaultDrawer() {
    if (vaultSet.size === 0) {
      openSheet('PRIVATE VAULT', 'Your Selection is Empty', `
        <div style="padding:24px;border:1px solid var(--gold-dim);text-align:center;color:var(--ink-muted);">
          <span class="ms" style="font-size:32px;color:var(--gold);margin-bottom:8px;">diamond</span>
          <p style="font-size:14px;">Reserve any heirloom piece to schedule a private encrypted viewing.</p>
        </div>
      `);
      return;
    }
    const itemsHtml = Array.from(vaultSet).map((id) => {
      const p = PIECES[id];
      return `
        <div class="vault-item" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:12px;min-width:0;">
            <img src="${p.img}" alt="${p.name}" />
            <div class="flex-safe">
              <strong style="font-family:var(--font-serif);font-size:18px;display:block;">${p.name}</strong>
              <span class="tabular" style="font-family:var(--font-mono);font-size:12px;color:var(--gold-bright);">${p.price}</span>
            </div>
          </div>
          <button type="button" class="nav-chip" data-remove-vault="${p.id}" aria-label="Remove ${p.name}">
            <span class="ms" aria-hidden="true">delete</span>
          </button>
        </div>
      `;
    }).join('');

    openSheet('PRIVATE VAULT', `${vaultSet.size} Reserved Creation${vaultSet.size > 1 ? 's' : ''}`, `
      ${itemsHtml}
      <a href="#salon" id="vaultBookLink" class="btn-gold" style="width:100%;margin-top:16px;">REQUEST CONCIERGE DISPATCH</a>
    `);

    sheetBody.querySelectorAll('[data-remove-vault]').forEach((btn) => {
      btn.addEventListener('click', () => {
        vaultSet.delete(btn.dataset.removeVault);
        syncVaultCounts();
        openVaultDrawer();
      });
    });
    document.getElementById('vaultBookLink')?.addEventListener('click', closeSheet);
  }

  ['openVaultBtn', 'openVaultBtnMobile', 'openVaultBnav'].forEach((id) => {
    document.getElementById(id)?.addEventListener('click', openVaultDrawer);
  });

  // Render Matrix Rows cleanly for both Desktop and Mobile
  Object.values(PIECES).forEach((p) => {
    if (desktopBody) {
      const tr = document.createElement('tr');
      tr.className = 'matrix-row';
      tr.innerHTML = `
        <td><strong style="font-family:var(--font-serif);font-size:18px;font-weight:500;">${p.name}</strong></td>
        <td style="color:var(--ink-muted);">${p.alloy}</td>
        <td class="tabular" style="font-family:var(--font-mono);">${p.carat}</td>
        <td class="tabular" style="font-family:var(--font-mono);">${p.clarity}</td>
        <td class="tabular" style="font-family:var(--font-mono);color:var(--gold-bright);">${p.price}</td>
        <td><span class="status-pill ${p.statusType}">${p.status}</span></td>
      `;
      tr.addEventListener('click', () => openPieceDossier(p.id));
      desktopBody.appendChild(tr);
    }

    if (mobileBody) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'm-row';
      row.innerHTML = `
        <div class="flex-safe">
          <span class="m-row-title">${p.name}</span>
          <span class="m-row-sub tabular">${p.alloy} · ${p.carat} · ${p.clarity}</span>
        </div>
        <div class="m-row-right">
          <span class="tabular" style="font-family:var(--font-mono);font-size:13px;color:var(--gold-bright);">${p.price}</span>
          <span class="status-pill ${p.statusType}">${p.status}</span>
        </div>
      `;
      row.addEventListener('click', () => openPieceDossier(p.id));
      mobileBody.appendChild(row);
    }
  });

  /* ========================================================================
     5. PRIVATE SALON CONCIERGE & REVEAL OBSERVER
     ======================================================================== */
  let selectedCity = 'Paris Vendôme';
  document.querySelectorAll('.sanctuary-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      selectedCity = tab.dataset.city;
      document.querySelectorAll('.sanctuary-tab').forEach((t) => t.classList.toggle('is-active', t === tab));
    });
  });

  const salonForm = document.getElementById('salonForm');
  const dispatchFeedback = document.getElementById('dispatchFeedback');
  const dispatchText = document.getElementById('dispatchText');
  if (salonForm && dispatchFeedback) {
    salonForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('collectorName')?.value?.trim() || 'Collector';
      const piece = document.getElementById('pieceSelect')?.value || 'Creation';
      dispatchText.textContent = `${selectedCity} Salon confirmed for ${name}: ${piece}.`;
      dispatchFeedback.classList.add('is-visible');
    });
  }

  // Intersection Observer for subtle editorial section entrances
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }

  // Initial state render
  updateUIForProgress(0);
})();
