/**
 * MILKMAN DAIRY - SUBSCRIBER DIRECTORY LOGIN & PHONE VERIFICATION PROMPT
 * Modular feature module (Rule 2A):
 *  1) Injects "Already taking milk? See the list & choose your name" dropdown inside #authModal (#step-1).
 *  2) Lists all active subscribers with Name + Plan (+ Phone if saved in DB, otherwise Name + Plan).
 *  3) Prompts phone-less users with a WhatsApp OTP verification popup so they receive daily delivery & bill updates.
 */
(function () {
    'use strict';

    const SNOOZE_KEY = 'milkmanPhonePromptSnoozed';
    let directorySubscribers = [];
    let directoryLoadedAt = 0;

    const getApiBase = () => {
        if (window.API_BASE) return window.API_BASE;
        if (window.location.protocol === 'file:') return 'http://localhost:8080';
        if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '8080') {
            return `http://${window.location.hostname}:8080`;
        }
        return window.location.origin;
    };

    const getStoredUser = () => {
        try {
            const raw = localStorage.getItem('milkmanUser');
            return raw ? JSON.parse(raw) : null;
        } catch (_) {
            return null;
        }
    };

    const userNeedsPhoneVerification = (u) => {
        if (!u || !u.id) return false;
        const digits = String(u.phone || u.phoneNumber || '').replace(/\D/g, '');
        return !!u.phoneMissing || digits.length < 10;
    };

    function injectStyles() {
        if (document.getElementById('milkmanDirectoryAuthStyles')) return;
        const style = document.createElement('style');
        style.id = 'milkmanDirectoryAuthStyles';
        style.textContent = `
            #authModal .modal-content {
                max-height: 90dvh;
                overflow-y: auto;
                padding: 1.75rem 1.45rem !important;
                box-sizing: border-box;
            }
            .milk-dir-box {
                background: #F8FAFC;
                border: 1px solid #E2E8F0;
                border-radius: 14px;
                padding: 12px;
                margin-bottom: 12px;
                text-align: left;
                box-sizing: border-box;
                position: relative;
            }
            .milk-dir-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                margin-bottom: 8px;
            }
            .milk-dir-title {
                margin: 0;
                font-size: 0.82rem;
                font-weight: 700;
                color: #0F172A;
                line-height: 1.25;
            }
            .milk-dir-count {
                font-size: 0.7rem;
                font-weight: 700;
                color: #1D4ED8;
                background: #EFF6FF;
                border: 1px solid #DBEAFE;
                padding: 2px 8px;
                border-radius: 999px;
                white-space: nowrap;
            }
            .milk-dir-trigger {
                width: 100%;
                box-sizing: border-box;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1px solid #CBD5E1;
                background: #FFFFFF;
                color: #0F172A;
                font-family: inherit;
                font-size: 0.84rem;
                font-weight: 600;
                cursor: pointer;
                text-align: left;
                transition: border-color 0.15s ease, box-shadow 0.15s ease;
            }
            .milk-dir-trigger:hover {
                border-color: #94A3B8;
            }
            .milk-dir-trigger.is-open,
            .milk-dir-trigger:focus-visible {
                outline: none;
                border-color: #0066FF;
                box-shadow: 0 0 0 3px rgba(0, 102, 255, 0.12);
            }
            .milk-dir-trigger-text {
                flex: 1;
                min-width: 0;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .milk-dir-trigger-text.is-placeholder {
                color: #64748B;
                font-weight: 500;
            }
            .milk-dir-chevron {
                flex-shrink: 0;
                color: #64748B;
                transition: transform 0.18s ease;
                display: inline-flex;
            }
            .milk-dir-trigger.is-open .milk-dir-chevron {
                transform: rotate(180deg);
                color: #0066FF;
            }
            .milk-dir-menu {
                display: none;
                margin-top: 6px;
                width: 100%;
                box-sizing: border-box;
                background: #FFFFFF;
                border: 1px solid #CBD5E1;
                border-radius: 12px;
                box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08);
                overflow: hidden;
            }
            .milk-dir-menu.open {
                display: block;
            }
            .milk-dir-search-wrap {
                padding: 8px;
                border-bottom: 1px solid #F1F5F9;
                background: #FFFFFF;
            }
            .milk-dir-search {
                width: 100%;
                box-sizing: border-box;
                padding: 7px 10px;
                border-radius: 8px;
                border: 1px solid #E2E8F0;
                background: #F8FAFC;
                color: #0F172A;
                font-family: inherit;
                font-size: 0.8rem;
                font-weight: 500;
                outline: none;
            }
            .milk-dir-search:focus {
                border-color: #0066FF;
                background: #FFFFFF;
            }
            .milk-dir-list {
                max-height: 196px;
                overflow-y: auto;
                padding: 4px;
            }
            .milk-dir-item {
                width: 100%;
                box-sizing: border-box;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 10px;
                padding: 8px 10px;
                border: none;
                border-radius: 8px;
                background: transparent;
                cursor: pointer;
                text-align: left;
                font-family: inherit;
                transition: background-color 0.12s ease;
            }
            .milk-dir-item:hover {
                background: #F1F5F9;
            }
            .milk-dir-item.is-selected {
                background: #EFF6FF;
            }
            .milk-dir-item-main {
                flex: 1;
                min-width: 0;
            }
            .milk-dir-item-name {
                font-size: 0.84rem;
                font-weight: 700;
                color: #0F172A;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .milk-dir-item-plan {
                font-size: 0.72rem;
                color: #64748B;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
                margin-top: 1px;
            }
            .milk-dir-item-badge {
                flex-shrink: 0;
                font-size: 0.7rem;
                font-weight: 700;
                font-variant-numeric: tabular-nums;
                padding: 3px 7px;
                border-radius: 6px;
                background: #F1F5F9;
                color: #334155;
            }
            .milk-dir-item-badge.no-phone {
                background: #FFFBEB;
                color: #B45309;
            }
            .milk-dir-empty {
                padding: 14px 10px;
                text-align: center;
                font-size: 0.78rem;
                color: #64748B;
            }
            .milk-dir-btn {
                width: 100%;
                margin-top: 8px;
                padding: 9px 14px;
                border: none;
                border-radius: 10px;
                background: #0F172A;
                color: #FFFFFF;
                font-family: inherit;
                font-size: 0.84rem;
                font-weight: 700;
                cursor: pointer;
                transition: background-color 0.15s ease, opacity 0.15s ease;
            }
            .milk-dir-btn:disabled {
                opacity: 0.4;
                cursor: not-allowed;
            }
            .milk-dir-btn:not(:disabled):hover {
                background: #0066FF;
            }
            .milk-dir-divider {
                display: flex;
                align-items: center;
                gap: 8px;
                margin: 12px 0;
                color: #94A3B8;
                font-size: 0.7rem;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            .milk-dir-divider::before,
            .milk-dir-divider::after {
                content: '';
                flex: 1;
                height: 1px;
                background: #E2E8F0;
            }
            /* WhatsApp Phone Link Popup */
            #milkmanPhoneVerifyModal {
                display: none;
                position: fixed;
                inset: 0;
                z-index: 1000020;
                align-items: center;
                justify-content: center;
                background: rgba(15, 23, 42, 0.65);
                backdrop-filter: blur(6px);
                padding: 16px;
                box-sizing: border-box;
            }
            #milkmanPhoneVerifyModal.active {
                display: flex !important;
            }
            .milk-phone-card {
                width: 100%;
                max-width: 410px;
                background: #FFFFFF;
                border-radius: 22px;
                border: 1px solid #E2E8F0;
                padding: 24px 20px;
                box-shadow: 0 24px 50px rgba(15, 23, 42, 0.25);
                position: relative;
                box-sizing: border-box;
                max-height: 90dvh;
                overflow-y: auto;
                text-align: left;
                color: #0F172A;
            }
            .milk-phone-close {
                position: absolute;
                top: 12px;
                right: 12px;
                width: 30px;
                height: 30px;
                border-radius: 50%;
                border: 1px solid #E2E8F0;
                background: #F8FAFC;
                color: #64748B;
                font-size: 1.15rem;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .milk-phone-badge {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                background: #ECFDF5;
                color: #047857;
                border: 1px solid #A7F3D0;
                padding: 4px 10px;
                border-radius: 999px;
                font-size: 0.74rem;
                font-weight: 800;
                margin-bottom: 10px;
            }
            .milk-phone-title {
                margin: 0 0 6px 0;
                font-size: 1.25rem;
                font-weight: 800;
                color: #0F172A;
            }
            .milk-phone-desc {
                margin: 0 0 16px 0;
                font-size: 0.86rem;
                line-height: 1.48;
                color: #475569;
            }
            .milk-phone-input-row {
                display: flex;
                align-items: center;
                gap: 8px;
                margin-bottom: 12px;
            }
            .milk-phone-prefix {
                background: #F1F5F9;
                border: 1px solid #CBD5E1;
                padding: 10px 12px;
                border-radius: 10px;
                font-weight: 700;
                color: #334155;
                font-size: 0.9rem;
            }
            .milk-phone-input {
                flex: 1;
                min-width: 0;
                padding: 10px 12px;
                border-radius: 10px;
                border: 1.5px solid #CBD5E1;
                font-size: 0.96rem;
                font-weight: 600;
                color: #0F172A;
                outline: none;
            }
            .milk-phone-input:focus {
                border-color: #059669;
                box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.14);
            }
            .milk-phone-primary {
                width: 100%;
                padding: 11px 16px;
                border: none;
                border-radius: 11px;
                background: linear-gradient(135deg, #059669 0%, #047857 100%);
                color: #FFFFFF;
                font-size: 0.92rem;
                font-weight: 800;
                cursor: pointer;
                box-shadow: 0 6px 16px rgba(5, 150, 105, 0.25);
            }
            .milk-phone-later {
                width: 100%;
                margin-top: 8px;
                padding: 9px 14px;
                border: 1px solid #E2E8F0;
                border-radius: 10px;
                background: #F8FAFC;
                color: #475569;
                font-size: 0.82rem;
                font-weight: 700;
                cursor: pointer;
            }
            .milk-phone-error {
                color: #DC2626;
                background: #FEF2F2;
                border: 1px solid #FECACA;
                padding: 7px 10px;
                border-radius: 8px;
                font-size: 0.78rem;
                font-weight: 600;
                margin-bottom: 10px;
                display: none;
            }
            #milkmanVerifyFloatingPill {
                position: fixed;
                bottom: 18px;
                left: 16px;
                z-index: 9990;
                display: inline-flex;
                align-items: center;
                gap: 8px;
                background: #065F46;
                color: #FFFFFF;
                border: 1.5px solid #34D399;
                padding: 9px 14px;
                border-radius: 999px;
                font-size: 0.8rem;
                font-weight: 700;
                cursor: pointer;
                box-shadow: 0 10px 24px rgba(6, 95, 70, 0.35);
            }
            @media (max-width: 768px) {
                #milkmanVerifyFloatingPill {
                    left: 50%;
                    transform: translateX(-50%);
                    max-width: calc(100vw - 24px);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function formatDirectoryLabel(sub) {
        const name = (sub.name || 'Customer').trim();
        const plan = (sub.planName || 'Milk Plan').trim();
        const qty = sub.dailyQuantity ? ` (${sub.dailyQuantity})` : '';
        if (sub.hasPhone && sub.phoneNumber) {
            return `${name} — ${plan}${qty} • 📞 ${sub.phoneNumber}`;
        }
        return `${name} — ${plan}${qty}`;
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function updateDirectoryTrigger(selectedSub) {
        const triggerText = document.getElementById('milkDirTriggerText');
        const loginBtn = document.getElementById('milkDirLoginBtn');
        const select = document.getElementById('milkDirectorySelect');
        if (!triggerText) return;

        if (!selectedSub) {
            triggerText.textContent = 'Choose your name...';
            triggerText.classList.add('is-placeholder');
            if (loginBtn) loginBtn.disabled = true;
            return;
        }
        const qty = selectedSub.dailyQuantity ? ` • ${selectedSub.dailyQuantity}` : '';
        triggerText.textContent = `${selectedSub.name || 'Customer'}${qty}`;
        triggerText.classList.remove('is-placeholder');
        if (select) select.value = selectedSub.userId;
        if (loginBtn) loginBtn.disabled = false;
    }

    function renderDirectoryOptions(filterText = '') {
        const select = document.getElementById('milkDirectorySelect');
        const listEl = document.getElementById('milkDirList');
        const countBadge = document.getElementById('milkDirCountBadge');
        const btn = document.getElementById('milkDirLoginBtn');
        if (!select) return;

        if (countBadge) {
            countBadge.textContent = `${directorySubscribers.length} active`;
        }

        const q = String(filterText || '').trim().toLowerCase();
        const list = q
            ? directorySubscribers.filter(s =>
                (s.name || '').toLowerCase().includes(q) ||
                (s.planName || '').toLowerCase().includes(q) ||
                (s.phoneNumber || '').toLowerCase().includes(q) ||
                (s.deliveryArea || '').toLowerCase().includes(q)
            )
            : directorySubscribers;

        const prevVal = select.value;
        if (list.length === 0) {
            select.innerHTML = `<option value="">${q ? 'No matching customer found' : 'No active milk subscribers found'}</option>`;
            if (listEl) {
                listEl.innerHTML = `<div class="milk-dir-empty">${q ? 'No matching customer found' : 'No active milk subscribers found'}</div>`;
            }
        } else {
            select.innerHTML = `<option value="">-- Choose your name (${list.length} taking milk) --</option>` +
                list.map(sub => `<option value="${sub.userId}">${formatDirectoryLabel(sub)}</option>`).join('');

            if (listEl) {
                listEl.innerHTML = list.map(sub => {
                    const isSelected = prevVal === sub.userId;
                    const planText = `${sub.planName || 'Milk Plan'}${sub.dailyQuantity ? ` • ${sub.dailyQuantity}` : ''}`;
                    const hasPh = !!(sub.hasPhone && sub.phoneNumber);
                    const badgeHtml = hasPh
                        ? `<span class="milk-dir-item-badge">${escapeHtml(sub.phoneNumber)}</span>`
                        : `<span class="milk-dir-item-badge no-phone">Add Phone</span>`;
                    return `
                        <button type="button" class="milk-dir-item ${isSelected ? 'is-selected' : ''}" data-userid="${escapeHtml(sub.userId)}">
                            <div class="milk-dir-item-main">
                                <div class="milk-dir-item-name">${escapeHtml(sub.name || 'Customer')}</div>
                                <div class="milk-dir-item-plan">${escapeHtml(planText)}</div>
                            </div>
                            ${badgeHtml}
                        </button>
                    `;
                }).join('');

                listEl.querySelectorAll('.milk-dir-item').forEach(itemBtn => {
                    itemBtn.addEventListener('click', () => {
                        const uid = itemBtn.getAttribute('data-userid') || '';
                        const subObj = directorySubscribers.find(s => s.userId === uid) || null;
                        select.value = uid;
                        updateDirectoryTrigger(subObj);
                        listEl.querySelectorAll('.milk-dir-item').forEach(b => b.classList.toggle('is-selected', b === itemBtn));
                        const menu = document.getElementById('milkDirMenu');
                        const trigger = document.getElementById('milkDirTrigger');
                        if (menu) menu.classList.remove('open');
                        if (trigger) trigger.classList.remove('is-open');
                    });
                });
            }
        }

        if (prevVal && list.some(s => s.userId === prevVal)) {
            select.value = prevVal;
            updateDirectoryTrigger(directorySubscribers.find(s => s.userId === prevVal) || null);
        } else if (!prevVal) {
            updateDirectoryTrigger(null);
        }
        if (btn) btn.disabled = !select.value;
    }

    async function loadDirectorySubscribers(force = false) {
        const select = document.getElementById('milkDirectorySelect');
        const listEl = document.getElementById('milkDirList');
        if (!select) return;
        if (!force && directorySubscribers.length > 0 && Date.now() - directoryLoadedAt < 20000) {
            renderDirectoryOptions(document.getElementById('milkDirSearch')?.value || '');
            return;
        }

        select.innerHTML = '<option value="">Loading active subscribers...</option>';
        if (listEl) listEl.innerHTML = '<div class="milk-dir-empty">Loading active subscribers...</div>';
        try {
            const res = await fetch(`${getApiBase()}/api/custom/subscriber-directory`);
            const data = await res.json();
            if (data.success && Array.isArray(data.subscribers)) {
                directorySubscribers = data.subscribers;
                directoryLoadedAt = Date.now();
                renderDirectoryOptions(document.getElementById('milkDirSearch')?.value || '');
            } else {
                select.innerHTML = '<option value="">Unable to load subscriber list</option>';
                if (listEl) listEl.innerHTML = '<div class="milk-dir-empty">Unable to load subscriber list</div>';
            }
        } catch (err) {
            console.error('Subscriber directory load error:', err);
            select.innerHTML = '<option value="">Could not connect to server</option>';
            if (listEl) listEl.innerHTML = '<div class="milk-dir-empty">Could not connect to server</div>';
        }
    }

    async function handleDirectoryContinue() {
        const select = document.getElementById('milkDirectorySelect');
        const btn = document.getElementById('milkDirLoginBtn');
        const userId = select ? select.value : '';
        if (!userId) return;

        const origText = btn ? btn.textContent : '';
        if (btn) {
            btn.disabled = true;
            btn.textContent = 'Signing you in...';
        }

        try {
            const res = await fetch(`${getApiBase()}/api/custom/directory-login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId })
            });
            const data = await res.json();
            if (!res.ok || !data.success || !data.user) {
                throw new Error(data.error || 'Could not sign in');
            }

            localStorage.setItem('milkmanUser', JSON.stringify(data.user));
            if (data.user.deviceToken) {
                localStorage.setItem('milkmanDeviceToken', data.user.deviceToken);
            }

            try { sessionStorage.removeItem(SNOOZE_KEY); } catch (_) {}

            if (typeof window.closeAuthModal === 'function') {
                window.closeAuthModal();
            }
            if (typeof window.checkSession === 'function') {
                window.checkSession();
            }
            if (typeof window.loadMySubscription === 'function') {
                window.loadMySubscription(true);
            }
            if (typeof window.refreshAccountData === 'function') {
                window.refreshAccountData(true);
            }

            if (data.user.phoneMissing) {
                openPhoneVerifyModal(true);
            } else if (typeof window.customAlert === 'function') {
                await window.customAlert('Welcome Back!', `Welcome back, ${data.user.name}! You are logged in.`);
            }
        } catch (err) {
            if (typeof window.customAlert === 'function') {
                await window.customAlert('Login Failed', err.message || 'Could not log in');
            } else {
                alert(err.message || 'Could not log in');
            }
        } finally {
            if (btn) {
                btn.textContent = origText || 'Continue as Selected Customer →';
                btn.disabled = !(select && select.value);
            }
        }
    }

    function injectDirectoryIntoAuthModal() {
        const authModal = document.getElementById('authModal');
        const step1 = document.getElementById('step-1');
        if (!authModal || !step1 || document.getElementById('milkmanDirectoryBox')) return;

        const box = document.createElement('div');
        box.id = 'milkmanDirectoryBox';
        box.className = 'milk-dir-box';
        box.innerHTML = `
            <div class="milk-dir-head">
                <span class="milk-dir-title">Already a milk subscriber?</span>
                <span class="milk-dir-count" id="milkDirCountBadge">Loading...</span>
            </div>
            <button type="button" id="milkDirTrigger" class="milk-dir-trigger" aria-haspopup="listbox" aria-expanded="false">
                <span class="milk-dir-trigger-text is-placeholder" id="milkDirTriggerText">Choose your name...</span>
                <span class="milk-dir-chevron" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </span>
            </button>
            <div class="milk-dir-menu" id="milkDirMenu">
                <div class="milk-dir-search-wrap">
                    <input type="text" id="milkDirSearch" class="milk-dir-search" placeholder="Search name, plan or phone..." autocomplete="off">
                </div>
                <div class="milk-dir-list" id="milkDirList">
                    <div class="milk-dir-empty">Loading active subscribers...</div>
                </div>
            </div>
            <select id="milkDirectorySelect" hidden aria-hidden="true">
                <option value="">Loading active subscribers...</option>
            </select>
            <button type="button" id="milkDirLoginBtn" class="milk-dir-btn" disabled>Continue →</button>
        `;

        const divider = document.createElement('div');
        divider.className = 'milk-dir-divider';
        divider.textContent = 'Or continue with phone';

        const firstFormEl = step1.querySelector('.input-group, .form-group');
        if (firstFormEl && firstFormEl.parentNode === step1) {
            step1.insertBefore(box, firstFormEl);
            step1.insertBefore(divider, firstFormEl);
        } else {
            step1.prepend(divider);
            step1.prepend(box);
        }

        const searchEl = document.getElementById('milkDirSearch');
        const selectEl = document.getElementById('milkDirectorySelect');
        const triggerEl = document.getElementById('milkDirTrigger');
        const menuEl = document.getElementById('milkDirMenu');
        const loginBtn = document.getElementById('milkDirLoginBtn');

        if (triggerEl && menuEl) {
            triggerEl.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = menuEl.classList.toggle('open');
                triggerEl.classList.toggle('is-open', isOpen);
                triggerEl.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
                if (isOpen && searchEl) setTimeout(() => searchEl.focus(), 50);
            });
            document.addEventListener('click', (e) => {
                if (!box.contains(e.target) && menuEl.classList.contains('open')) {
                    menuEl.classList.remove('open');
                    triggerEl.classList.remove('is-open');
                    triggerEl.setAttribute('aria-expanded', 'false');
                }
            });
        }

        if (searchEl) {
            searchEl.addEventListener('input', () => renderDirectoryOptions(searchEl.value));
        }
        if (selectEl) {
            selectEl.addEventListener('change', () => {
                if (loginBtn) loginBtn.disabled = !selectEl.value;
            });
        }
        if (loginBtn) {
            loginBtn.addEventListener('click', handleDirectoryContinue);
        }

        // Refresh list automatically whenever #authModal becomes active/visible
        const obs = new MutationObserver(() => {
            const isOpen = authModal.classList.contains('active') || authModal.style.display === 'flex';
            if (isOpen) loadDirectorySubscribers(true);
        });
        obs.observe(authModal, { attributes: true, attributeFilter: ['class', 'style'] });

        if (authModal.classList.contains('active') || authModal.style.display === 'flex') {
            loadDirectorySubscribers(true);
        }
    }

    function ensureFloatingVerifyPill() {
        const u = getStoredUser();
        const existing = document.getElementById('milkmanVerifyFloatingPill');
        if (!userNeedsPhoneVerification(u)) {
            if (existing) existing.remove();
            return;
        }
        if (existing) return;

        const pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'milkmanVerifyFloatingPill';
        pill.innerHTML = '<span>📱</span><span>Verify WhatsApp for Daily Updates</span>';
        pill.addEventListener('click', () => openPhoneVerifyModal(true));
        document.body.appendChild(pill);
    }

    function ensurePhoneVerifyModal() {
        let modal = document.getElementById('milkmanPhoneVerifyModal');
        if (modal) return modal;

        modal = document.createElement('div');
        modal.id = 'milkmanPhoneVerifyModal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.innerHTML = `
            <div class="milk-phone-card">
                <button type="button" class="milk-phone-close" id="milkPhoneCloseBtn" aria-label="Close">&times;</button>
                <div class="milk-phone-badge">📲 WhatsApp Verification</div>
                <h3 class="milk-phone-title">Phone Number Verify Karein</h3>
                <p class="milk-phone-desc" id="milkPhonePromptDesc">
                    Aapka account abhi bina mobile number ke chal raha hai. Apna WhatsApp number verify kar lein — isse hum aapko WhatsApp par roz subah milk delivery aur live bill updates de payenge!
                </p>
                <div id="milkPhoneErrBox" class="milk-phone-error"></div>

                <div id="milkPhoneStep1">
                    <div class="milk-phone-input-row">
                        <span class="milk-phone-prefix">+91</span>
                        <input type="tel" id="linkPhoneInput" class="milk-phone-input" maxlength="10" placeholder="10-digit WhatsApp number">
                    </div>
                    <button type="button" id="linkSendOtpBtn" class="milk-phone-primary">Send OTP via WhatsApp</button>
                    <button type="button" id="linkLaterBtn" class="milk-phone-later">Later (Verify baad me karenge)</button>
                </div>

                <div id="milkPhoneStep2" style="display: none;">
                    <p style="font-size: 0.82rem; color: #047857; font-weight: 700; margin: 0 0 8px 0;" id="linkOtpSentHint">OTP sent to WhatsApp!</p>
                    <input type="text" id="linkOtpInput" class="milk-phone-input" maxlength="6" placeholder="Enter 6-digit OTP" style="width: 100%; box-sizing: border-box; text-align: center; letter-spacing: 5px; font-size: 1.25rem; margin-bottom: 12px;">
                    <button type="button" id="linkVerifyOtpBtn" class="milk-phone-primary">Verify &amp; Enable WhatsApp Updates ✓</button>
                    <button type="button" id="linkBackBtn" class="milk-phone-later">Change Number</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        const errBox = document.getElementById('milkPhoneErrBox');
        const showErr = (msg) => {
            if (!errBox) return;
            if (msg) {
                errBox.textContent = msg;
                errBox.style.display = 'block';
            } else {
                errBox.style.display = 'none';
            }
        };

        const closeAndSnooze = () => {
            modal.classList.remove('active');
            try { sessionStorage.setItem(SNOOZE_KEY, '1'); } catch (_) {}
            ensureFloatingVerifyPill();
        };

        document.getElementById('milkPhoneCloseBtn').addEventListener('click', closeAndSnooze);
        document.getElementById('linkLaterBtn').addEventListener('click', closeAndSnooze);
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeAndSnooze();
        });

        document.getElementById('linkBackBtn').addEventListener('click', () => {
            showErr('');
            document.getElementById('milkPhoneStep2').style.display = 'none';
            document.getElementById('milkPhoneStep1').style.display = 'block';
        });

        document.getElementById('linkSendOtpBtn').addEventListener('click', async () => {
            showErr('');
            const input = document.getElementById('linkPhoneInput');
            const btn = document.getElementById('linkSendOtpBtn');
            const raw = (input ? input.value : '').replace(/\D/g, '');
            if (raw.length !== 10) {
                return showErr('Please enter a valid 10-digit WhatsApp mobile number.');
            }
            const with91 = '91' + raw;
            btn.disabled = true;
            btn.textContent = 'Sending OTP...';
            try {
                const res = await fetch(`${getApiBase()}/api/custom/send-otp`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phoneNumber: with91 })
                });
                const data = await res.json();
                if (!res.ok || !data.success) {
                    throw new Error(data.error || 'Failed to send WhatsApp OTP');
                }
                document.getElementById('linkOtpSentHint').textContent = `6-digit OTP sent to +91 ${raw} on WhatsApp`;
                document.getElementById('milkPhoneStep1').style.display = 'none';
                document.getElementById('milkPhoneStep2').style.display = 'block';
                document.getElementById('linkOtpInput').focus();
            } catch (e) {
                showErr(e.message || 'Could not send OTP. Try again.');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Send OTP via WhatsApp';
            }
        });

        document.getElementById('linkVerifyOtpBtn').addEventListener('click', async () => {
            showErr('');
            const currentUser = getStoredUser();
            if (!currentUser || !currentUser.id) {
                return showErr('Session expired. Please log in again.');
            }
            const rawPhone = (document.getElementById('linkPhoneInput').value || '').replace(/\D/g, '');
            const otp = (document.getElementById('linkOtpInput').value || '').trim();
            if (rawPhone.length !== 10 || !otp) {
                return showErr('Please enter the 6-digit OTP sent to your WhatsApp.');
            }
            const with91 = '91' + rawPhone;
            const btn = document.getElementById('linkVerifyOtpBtn');
            btn.disabled = true;
            btn.textContent = 'Verifying...';
            try {
                const res = await fetch(`${getApiBase()}/api/custom/link-phone`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ userId: currentUser.id, phoneNumber: with91, otp })
                });
                const data = await res.json();
                if (!res.ok || !data.success || !data.user) {
                    throw new Error(data.error || 'OTP verification failed');
                }

                localStorage.setItem('milkmanUser', JSON.stringify(data.user));
                try { sessionStorage.removeItem(SNOOZE_KEY); } catch (_) {}
                modal.classList.remove('active');
                ensureFloatingVerifyPill();

                if (typeof window.checkSession === 'function') window.checkSession();
                if (typeof window.loadMySubscription === 'function') window.loadMySubscription(true);
                if (typeof window.refreshAccountData === 'function') window.refreshAccountData(true);

                if (typeof window.customAlert === 'function') {
                    await window.customAlert('WhatsApp Verified! 🎉', 'Aapka phone number link ho gaya hai! Ab aapko roz milk delivery aur bill updates WhatsApp par milenge.');
                } else {
                    alert('WhatsApp Verified! Ab aapko roz updates WhatsApp par milenge.');
                }
            } catch (e) {
                showErr(e.message || 'Verification failed');
            } finally {
                btn.disabled = false;
                btn.textContent = 'Verify & Enable WhatsApp Updates ✓';
            }
        });

        return modal;
    }

    function openPhoneVerifyModal(force = false) {
        const u = getStoredUser();
        if (!userNeedsPhoneVerification(u)) {
            ensureFloatingVerifyPill();
            return;
        }
        if (!force) {
            try {
                if (sessionStorage.getItem(SNOOZE_KEY) === '1') {
                    ensureFloatingVerifyPill();
                    return;
                }
            } catch (_) {}
        }
        const modal = ensurePhoneVerifyModal();
        const errBox = document.getElementById('milkPhoneErrBox');
        if (errBox) errBox.style.display = 'none';
        document.getElementById('milkPhoneStep1').style.display = 'block';
        document.getElementById('milkPhoneStep2').style.display = 'none';
        modal.classList.add('active');
        setTimeout(() => {
            const inp = document.getElementById('linkPhoneInput');
            if (inp) inp.focus();
        }, 80);
    }

    function checkPhoneVerificationPrompt() {
        const u = getStoredUser();
        if (userNeedsPhoneVerification(u)) {
            ensureFloatingVerifyPill();
            openPhoneVerifyModal(false);
        } else {
            ensureFloatingVerifyPill();
        }
    }

    function init() {
        injectStyles();
        injectDirectoryIntoAuthModal();
        checkPhoneVerificationPrompt();
    }

    window.checkPhoneVerificationPrompt = checkPhoneVerificationPrompt;
    window.openPhoneVerifyModal = openPhoneVerifyModal;
    window.refreshMilkmanDirectory = () => loadDirectorySubscribers(true);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
