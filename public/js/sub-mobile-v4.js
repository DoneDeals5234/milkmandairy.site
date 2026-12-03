/**
 * MILKMAN DAIRY — SUBSCRIPTION MOBILE OPTION 4 ENHANCER (sub-mobile-v4.js)
 * Modular enhancement activating strictly on mobile viewports (<= 768px).
 * Preserves 100% of desktop layout, DOM IDs, ZapUPI flows, and subscription state.
 */
(function () {
    'use strict';

    const MOBILE_MQ = '(max-width: 768px)';
    let billAccordionInitializedMobile = false;
    let calendarExpandedMobile = false;
    let rafPending = false;

    const isMobile = () => window.matchMedia(MOBILE_MQ).matches;

    function syncShortKpiLabels() {
        const mobile = isMobile();
        const labelIds = ['statKpi1Label', 'statKpi2Label', 'statKpi3Label', 'statKpi4Label'];

        labelIds.forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;

            const current = (el.textContent || '').trim();
            const isShort = ['Due', 'Billed', 'Paid', 'Milk', 'Left', 'Done', 'Skip', 'Bill'].includes(current);
            if (!isShort && current) {
                el.dataset.desktopLabel = current;
            }

            const desktopText = el.dataset.desktopLabel || current;
            if (!mobile) {
                if (desktopText && current !== desktopText) {
                    el.textContent = desktopText;
                }
                return;
            }

            let shortText = desktopText;
            if (/pending\s*due/i.test(desktopText)) shortText = 'Due';
            else if (/total\s*billed/i.test(desktopText)) shortText = 'Billed';
            else if (/total\s*paid/i.test(desktopText)) shortText = 'Paid';
            else if (/milk\s*delivered/i.test(desktopText)) shortText = 'Milk';
            else if (/remaining/i.test(desktopText)) shortText = 'Left';
            else if (/delivered\s*days/i.test(desktopText)) shortText = 'Done';
            else if (/paused|skipped/i.test(desktopText)) shortText = 'Skip';
            else if (/pre-?paid|doorstep/i.test(desktopText)) shortText = 'Bill';

            if (shortText && current !== shortText) {
                el.textContent = shortText;
            }
        });
    }

    function ensurePlanActionRow() {
        const activeView = document.getElementById('activeSubView');
        const heroCard = document.getElementById('subHeroCard');
        if (!activeView || !heroCard) return;

        let row = document.getElementById('subV4PlanActionRow');
        if (!row) {
            row = document.createElement('div');
            row.id = 'subV4PlanActionRow';
            row.innerHTML = `
                <div class="sub-v4-pills-slot" id="subV4PillsSlot"></div>
                <button type="button" class="sub-v4-statement-pill" id="subV4PrintBtn">
                    <span class="material-symbols-rounded" aria-hidden="true">print</span>
                    <span>Statement</span>
                </button>
            `;
            activeView.insertBefore(row, heroCard);

            const printBtn = document.getElementById('subV4PrintBtn');
            if (printBtn) {
                printBtn.addEventListener('click', () => window.print());
            }
        }

        const slot = document.getElementById('subV4PillsSlot');
        const desktopScroll = document.getElementById('subTabsScroll');
        if (!slot) return;

        const desktopPills = desktopScroll ? Array.from(desktopScroll.querySelectorAll('.sub-tab-pill')) : [];
        if (desktopPills.length > 0) {
            slot.innerHTML = '';
            desktopPills.forEach((pill, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = pill.className;
                const spans = pill.querySelectorAll('span');
                const labelText = spans.length >= 2 ? spans[1].textContent : pill.textContent;
                btn.textContent = (labelText || '').replace(/[^\w\s\-\•]/g, '').trim() || `Plan ${idx + 1}`;
                btn.addEventListener('click', () => {
                    if (typeof window.selectSubscriptionByIndex === 'function') {
                        window.selectSubscriptionByIndex(idx);
                    } else {
                        pill.click();
                    }
                });
                slot.appendChild(btn);
            });
        } else {
            const titleEl = document.getElementById('subPlanTitle');
            const modeEl = document.getElementById('subBillingModeBadge');
            const isRegular = modeEl && /regular/i.test(modeEl.textContent || '');
            const rawTitle = (titleEl ? titleEl.textContent : 'Active Plan') || 'Active Plan';
            const shortTitle = isRegular
                ? (rawTitle.replace(/plan/i, '').trim().slice(0, 18) || 'Daily Khata')
                : (rawTitle.replace(/plan/i, '').trim().slice(0, 18) || '30-Day Plan');
            slot.innerHTML = `<span class="sub-v4-active-single-pill">${shortTitle}</span>`;
        }
    }

    function buildWeekStripFromCalendar() {
        const calCard = document.querySelector('.calendar-card-box');
        const grid = document.getElementById('customerDaysGrid');
        const pauseCard = document.getElementById('pauseTomorrowCard');
        const billCard = document.getElementById('billDetailsCard');
        if (!calCard || !grid) return;

        let strip = document.getElementById('subV4WeekStripCard');
        if (!strip) {
            strip = document.createElement('div');
            strip.id = 'subV4WeekStripCard';
        }

        // Place Week Strip & expandable 30-day grid right below Tomorrow Banner on mobile,
        // and restore original desktop calendar slot before #billDetailsCard when on desktop.
        if (isMobile() && pauseCard && pauseCard.parentNode) {
            if (pauseCard.nextElementSibling !== strip) {
                pauseCard.parentNode.insertBefore(strip, pauseCard.nextSibling);
            }
            if (strip.nextElementSibling !== calCard) {
                strip.parentNode.insertBefore(calCard, strip.nextSibling);
            }
        } else if (!isMobile() && billCard && billCard.parentNode) {
            if (calCard.nextElementSibling !== billCard) {
                billCard.parentNode.insertBefore(calCard, billCard);
            }
        }

        const cards = Array.from(grid.querySelectorAll('.cust-day-card'));
        const todayIdx = cards.findIndex((c) => c.classList.contains('today'));
        const anchor = todayIdx >= 0 ? todayIdx : Math.min(3, Math.max(0, cards.length - 1));
        const start = Math.max(0, Math.min(anchor - 3, Math.max(0, cards.length - 7)));
        const slice = cards.slice(start, start + 7);

        const nowLabel = new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
        const monthHeading = slice.length
            ? (slice[Math.floor(slice.length / 2)].querySelector('.cust-day-date')?.textContent || nowLabel)
            : nowLabel;
        const headerTitle = /\d{4}/.test(monthHeading) ? monthHeading : `${nowLabel}`;

        const daysHtml = slice.map((c, localIdx) => {
            const globalIdx = start + localIdx;
            const dateText = (c.querySelector('.cust-day-date')?.textContent || '').trim();
            const numMatch = dateText.match(/\d+/);
            const dayNumber = numMatch ? numMatch[0] : String(globalIdx + 1);

            let dow = 'Day';
            try {
                const parsed = new Date(`${dateText} ${new Date().getFullYear()}`);
                if (!isNaN(parsed.getTime())) {
                    dow = parsed.toLocaleDateString('en-US', { weekday: 'short' });
                }
            } catch (_) {}

            let dotClass = 'scheduled';
            if (c.classList.contains('delivered')) dotClass = 'delivered';
            else if (c.classList.contains('skipped')) dotClass = 'skipped';
            else if (c.classList.contains('past-unmarked')) dotClass = 'missed';

            const isToday = c.classList.contains('today');
            return `
                <button type="button" class="sub-v4-day-pill ${isToday ? 'is-today' : ''}" data-cal-idx="${globalIdx}">
                    <span class="sub-v4-day-dow">${dow}</span>
                    <span class="sub-v4-day-num">${dayNumber}</span>
                    <span class="sub-v4-day-dot ${dotClass}"></span>
                </button>
            `;
        }).join('');

        strip.innerHTML = `
            <div class="sub-v4-week-head">
                <span class="sub-v4-week-title">${headerTitle}</span>
                <button type="button" class="sub-v4-week-expand-btn" id="subV4CalToggleBtn">
                    ${calendarExpandedMobile ? 'Hide 30-Day Grid ↑' : 'Full 30-Day Calendar →'}
                </button>
            </div>
            <div class="sub-v4-week-grid">${daysHtml || '<span style="grid-column:1/-1;font-size:0.76rem;color:#64748B;">Loading week...</span>'}</div>
            <div class="sub-v4-week-legend">
                <div class="sub-v4-legend-items">
                    <span class="sub-v4-legend-chip"><i style="background:#059669;"></i>Delivered</span>
                    <span class="sub-v4-legend-chip"><i style="background:#2563EB;"></i>Scheduled</span>
                    <span class="sub-v4-legend-chip"><i style="background:#D97706;"></i>Paused</span>
                </div>
                <span>Day 1..30</span>
            </div>
        `;

        strip.querySelectorAll('.sub-v4-day-pill').forEach((btn) => {
            btn.addEventListener('click', () => {
                const idx = parseInt(btn.getAttribute('data-cal-idx'), 10);
                if (cards[idx]) cards[idx].click();
            });
        });

        const toggleBtn = document.getElementById('subV4CalToggleBtn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                calendarExpandedMobile = !calendarExpandedMobile;
                calCard.classList.toggle('is-expanded-v4', calendarExpandedMobile);
                toggleBtn.textContent = calendarExpandedMobile ? 'Hide 30-Day Grid ↑' : 'Full 30-Day Calendar →';
            });
        }
    }

    function syncPauseCompactLabel() {
        const btn = document.getElementById('togglePauseBtn');
        if (!btn) return;
        const mobile = isMobile();
        const isPaused = btn.classList.contains('btn-pause-resume');

        if (!mobile) {
            const desiredDesktop = isPaused
                ? `<span>▶</span> Resume Tomorrow's Milk`
                : `<span>⏸</span> Stop Tomorrow's Delivery`;
            if (btn.innerHTML !== desiredDesktop && /●\s*Stop|▶\s*Resume$/.test(btn.textContent || '')) {
                btn.innerHTML = desiredDesktop;
            }
            return;
        }

        const desiredMobile = isPaused
            ? `<span>▶</span> Resume`
            : `<span style="color:#E11D48;">●</span> Stop`;
        if (btn.innerHTML !== desiredMobile) {
            btn.innerHTML = desiredMobile;
        }
    }

    function syncPassbookMoreButton() {
        const card = document.getElementById('khataPassbookCard');
        const body = document.getElementById('khataPassbookBody');
        if (!card || !body) return;

        const rows = body.querySelectorAll('tr');
        const dataRows = rows.length === 1 && rows[0].querySelector('td[colspan]') ? 0 : rows.length;

        let btn = document.getElementById('subV4MorePassbookBtn');
        if (dataRows <= 4) {
            if (btn) btn.style.display = 'none';
            return;
        }

        if (!btn) {
            btn = document.createElement('button');
            btn.type = 'button';
            btn.id = 'subV4MorePassbookBtn';
            btn.className = 'sub-v4-more-rows-btn';
            btn.addEventListener('click', () => {
                const expanded = body.classList.toggle('is-expanded-v4');
                btn.textContent = expanded ? 'Show Less' : `View All ${dataRows} Entries ↓`;
            });
            card.appendChild(btn);
        }

        btn.style.display = 'block';
        const expanded = body.classList.contains('is-expanded-v4');
        btn.textContent = expanded ? 'Show Less' : `View All ${dataRows} Entries ↓`;
    }

    function initAccordions() {
        const billGrid = document.getElementById('billGridContent');
        if (billGrid) {
            if (isMobile() && !billAccordionInitializedMobile) {
                billGrid.style.display = 'none';
                billAccordionInitializedMobile = true;
            } else if (!isMobile() && billGrid.style.display === 'none') {
                billGrid.style.display = 'grid';
                billAccordionInitializedMobile = false;
            }
        }

        const feedCard = document.getElementById('deliveryFeedSection');
        if (feedCard && !feedCard.dataset.v4Bound) {
            const header = feedCard.querySelector('.delivery-feed-header');
            if (header) {
                header.addEventListener('click', () => {
                    if (!isMobile()) return;
                    feedCard.classList.toggle('is-expanded-v4');
                });
            }
            feedCard.dataset.v4Bound = '1';
        }

        const supportInner = document.querySelector('.support-inner-container');
        if (supportInner && !document.getElementById('subV4SupportCompact')) {
            const compactRow = document.createElement('div');
            compactRow.id = 'subV4SupportCompact';
            compactRow.innerHTML = `
                <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                    <span style="width:30px;height:30px;border-radius:9px;background:#ECFDF5;color:#059669;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">
                        <span class="material-symbols-rounded" style="font-size:18px;" aria-hidden="true">support_agent</span>
                    </span>
                    <span style="font-size:0.84rem;font-weight:800;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">24/7 WhatsApp / Instagram / Email Support</span>
                </div>
                <span class="material-symbols-rounded" style="font-size:20px;color:#64748B;flex-shrink:0;" aria-hidden="true">chevron_right</span>
            `;
            compactRow.addEventListener('click', () => {
                supportInner.classList.toggle('is-expanded-v4');
            });
            supportInner.prepend(compactRow);
        }
    }

    function syncStickyPayBar() {
        let bar = document.getElementById('subV4StickyPayBar');
        if (!bar) {
            bar = document.createElement('div');
            bar.id = 'subV4StickyPayBar';
            bar.setAttribute('role', 'region');
            bar.setAttribute('aria-label', 'Quick Bill Payment');
            bar.innerHTML = `
                <div class="sub-v4-sticky-left">
                    <span class="sub-v4-sticky-due" id="subV4StickyDueText">Due: ₹0</span>
                    <span class="sub-v4-sticky-badge" id="subV4StickyCountdownPill">Pay in 24h</span>
                </div>
                <button type="button" class="sub-v4-sticky-cta" id="subV4StickyPayBtn">Pay Now via ZapUPI →</button>
            `;
            document.body.appendChild(bar);

            const payBtn = document.getElementById('subV4StickyPayBtn');
            if (payBtn) {
                payBtn.addEventListener('click', () => {
                    const regBtn = document.getElementById('btnPayFullRegularBill');
                    if (regBtn && regBtn.style.display !== 'none' && typeof regBtn.onclick === 'function') {
                        regBtn.click();
                    } else if (typeof window.initiateCycleZapUPI === 'function') {
                        window.initiateCycleZapUPI();
                    }
                });
            }
        }

        const activeView = document.getElementById('activeSubView');
        const isActiveVisible = activeView && activeView.style.display !== 'none';
        const regCard = document.getElementById('regularPayCard');
        const isRegular = regCard && regCard.style.display !== 'none';
        const dueRaw = document.getElementById('regPayDueHero')?.textContent || '₹0';
        const numericDue = parseFloat(dueRaw.replace(/[^\d.]/g, '')) || 0;

        const shouldShow = isMobile() && isActiveVisible && isRegular && numericDue > 0;

        if (shouldShow) {
            const dueTextEl = document.getElementById('subV4StickyDueText');
            const badgeEl = document.getElementById('subV4StickyCountdownPill');
            if (dueTextEl) dueTextEl.textContent = `Due: ${dueRaw}`;
            const rawCountdown = document.getElementById('payLaterCountdownText')?.textContent || '';
            if (badgeEl) {
                badgeEl.textContent = /expired/i.test(rawCountdown) ? 'Due Today' : 'Pay in 24h';
            }
            bar.classList.add('visible');
            document.body.classList.add('has-sub-sticky-pay');
        } else {
            bar.classList.remove('visible');
            document.body.classList.remove('has-sub-sticky-pay');
        }
    }

    function syncAll() {
        document.body.classList.add('sub-page-v4');
        ensurePlanActionRow();
        syncShortKpiLabels();
        syncPauseCompactLabel();
        buildWeekStripFromCalendar();
        syncPassbookMoreButton();
        initAccordions();
        syncStickyPayBar();
    }

    function scheduleSync() {
        if (rafPending) return;
        rafPending = true;
        requestAnimationFrame(() => {
            rafPending = false;
            syncAll();
        });
    }

    function observeTargets() {
        const ids = ['activeSubView', 'subTabsScroll', 'customerDaysGrid', 'khataPassbookBody', 'regPayDueHero', 'statKpi1Label', 'togglePauseBtn', 'regularPayCard'];
        const obs = new MutationObserver(scheduleSync);
        ids.forEach((id) => {
            const el = document.getElementById(id);
            if (!el) return;
            const opts = {
                childList: true,
                subtree: id === 'subTabsScroll' || id === 'customerDaysGrid' || id === 'khataPassbookBody'
            };
            if (id === 'activeSubView' || id === 'togglePauseBtn' || id === 'regularPayCard') {
                opts.attributes = true;
                opts.attributeFilter = ['style', 'class'];
            }
            obs.observe(el, opts);
        });
    }

    function boot() {
        syncAll();
        observeTargets();
        window.addEventListener('resize', scheduleSync);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
