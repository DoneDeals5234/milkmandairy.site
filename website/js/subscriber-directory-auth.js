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
                background: linear-gradient(135deg, #EFF6FF 0%, #F0FDF4 100%);
                border: 1.5px solid #BFDBFE;
                border-radius: 14px;
                padding: 12px 13px;
                margin-bottom: 14px;
                text-align: left;
                box-sizing: border-box;
            }
            .milk-dir-title {
                margin: 0 0 4px 0;
                font-size: 0.88rem;
                font-weight: 800;
                color: #0F172A;
                line-height: 1.3;
                display: flex;
                align-items: flex-start;
                gap: 6px;
            }
            .milk-dir-sub {
                margin: 0 0 9px 0;
                font-size: 0.76rem;
                color: #475569;
                font-weight: 500;
                line-height: 1.35;
            }
            .milk-dir-search {
                width: 100%;
                box-sizing: border-box;
                padding: 8px 11px;
                border-radius: 9px;
                border: 1px solid #CBD5E1;
                background: #FFFFFF;
                color: #0F172A;
                font-size: 0.82rem;
                font-weight: 500;
                margin-bottom: 7px;
                outline: none;
            }
            .milk-dir-search:focus,
            .milk-dir-select:focus {
                border-color: #0066FF;
                box-shadow: 0 0 0 3px rgba(0, 102, 255, 0.14);
            }
            .milk-dir-select {
                width: 100%;
                box-sizing: border-box;
                padding: 9px 10px;
                border-radius: 9px;
                border: 1.5px solid #93C5FD;
                background: #FFFFFF;
                color: #0F172A;
                font-size: 0.82rem;
                font-weight: 600;
                margin-bottom: 8px;
                outline: none;
                cursor: pointer;
            }
            .milk-dir-btn {
                width: 100%;
                padding: 9px 14px;
                border: none;
                border-radius: 9px;
                background: linear-gradient(135deg, #0066FF 0%, #0052CC 100%);
                color: #FFFFFF;
                font-size: 0.85rem;
                font-weight: 800;
                cursor: pointer;
                transition: transform 0.15s ease, opacity 0.15s ease;
                box-shadow: 0 4px 12px rgba(0, 102, 255, 0.25);
            }
            .milk-dir-btn:disabled {
                opacity: 0.55;
                cursor: not-allowed;
                box-shadow: none;
            }
            .milk-dir-btn:not(:disabled):hover {
                transform: translateY(-1px);
            }
            .milk-dir-divider {
                display: flex;
                align-items: center;
                gap: 8px;
                margin: 12px 0;
                color: #64748B;
                font-size: 0.74rem;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.4px;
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

    function renderDirectoryOptions(filterText = '') {
        const select = document.getElementById('milkDirectorySelect');
        const btn = document.getElementById('milkDirLoginBtn');
        if (!select) return;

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
        } else {
            select.innerHTML = `<option value="">-- Choose your name (${list.length} taking milk) --</option>` +
                list.map(sub => `<option value="${sub.userId}">${formatDirectoryLabel(sub)}</option>`).join('');
        }

        if (prevVal && list.some(s => s.userId === prevVal)) {
            select.value = prevVal;
        }
        if (btn) btn.disabled = !select.value;
    }

    async function loadDirectorySubscribers(force = false) {
        const select = document.getElementById('milkDirectorySelect');
        if (!select) return;
        if (!force && directorySubscribers.length > 0 && Date.now() - directoryLoadedAt < 20000) {
            renderDirectoryOptions(document.getElementById('milkDirSearch')?.value || '');
            return;
        }

        select.innerHTML = '<option value="">Loading active subscribers...</option>';
        try {
            const res = await fetch(`${getApiBase()}/api/custom/subscriber-directory`);
            const data = await res.json();
            if (data.success && Array.isArray(data.subscribers)) {
                directorySubscribers = data.subscribers;
                directoryLoadedAt = Date.now();
                renderDirectoryOptions(document.getElementById('milkDirSearch')?.value || '');
            } else {
                select.innerHTML = '<option value="">Unable to load subscriber list</option>';
            }
        } catch (err) {
            console.error('Subscriber directory load error:', err);
            select.innerHTML = '<option value="">Could not connect to server</option>';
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
            <div class="milk-dir-title"><span>🥛</span><span>Already taking milk? See the list &amp; choose your name</span></div>
            <p class="milk-dir-sub">Apna naam aur milk plan choose karein — bina phone number ke bhi login ho jayega.</p>
            <input type="text" id="milkDirSearch" class="milk-dir-search" placeholder="Search name, plan or phone..." autocomplete="off">
            <select id="milkDirectorySelect" class="milk-dir-select" aria-label="Choose your name from subscribers">
                <option value="">Loading active subscribers...</option>
            </select>
            <button type="button" id="milkDirLoginBtn" class="milk-dir-btn" disabled>Continue as Selected Customer →</button>
        `;

        const divider = document.createElement('div');
        divider.className = 'milk-dir-divider';
        divider.textContent = 'OR login / register with phone';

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
        const loginBtn = document.getElementById('milkDirLoginBtn');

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
