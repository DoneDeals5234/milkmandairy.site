/**
 * Milkman Dairy - Modular Account Profile, Anime Avatar & Unified Drawer (account-nav.js)
 * STRICT RULE 1 & 2 COMPLIANT: Enhances navbar profile and mobile/desktop hamburger drawer
 * without touching core auth.js, OTP, or session logic.
 */
(function () {
    'use strict';

    // Deterministic FNV-1a 32-bit hash seeded by user name
    function hashString(str) {
        let h = 2166136261;
        const s = String(str || 'Milkman').trim().toLowerCase() || 'milkman';
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function pick(arr, seed, shift) {
        return arr[((seed >>> shift) + shift) % arr.length];
    }

    /**
     * Generates a unique, crisp circular Anime Character SVG deterministically from a user's name.
     */
    function generateAnimeAvatarSvg(name, size = 38) {
        const cleanName = String(name || 'Guest').trim() || 'Guest';
        const seed = hashString(cleanName);
        const uid = 'av_' + seed.toString(36) + '_' + Math.floor(Math.random() * 10000);

        const bgPairs = [
            ['#DBEAFE', '#60A5FA'],
            ['#FCE7F3', '#F472B6'],
            ['#DCFCE7', '#34D399'],
            ['#FEF3C7', '#FBBF24'],
            ['#EDE9FE', '#A78BFA'],
            ['#FFE4E6', '#FB7185'],
            ['#CFFAFE', '#22D3EE']
        ];
        const skinTones = ['#FFE8D6', '#FDE0C6', '#F8CFAF', '#E6B38A'];
        const hairColors = ['#1E293B', '#6D28D9', '#0F766E', '#BE123C', '#1D4ED8', '#9A3412', '#B45309'];
        const eyeColors = ['#2563EB', '#059669', '#9333EA', '#E11D48', '#D97706', '#0284C7'];
        const shirtColors = ['#0066FF', '#059669', '#7C3AED', '#E11D48', '#EA580C', '#0F172A'];

        const [bg1, bg2] = pick(bgPairs, seed, 0);
        const skin = pick(skinTones, seed, 3);
        const hair = pick(hairColors, seed, 6);
        const eye = pick(eyeColors, seed, 9);
        const shirt = pick(shirtColors, seed, 12);

        const hairVariant = (seed >>> 15) % 5;     // 0: spiky, 1: bob, 2: anime swoop, 3: twin/side, 4: fluffy
        const exprVariant = (seed >>> 18) % 4;     // 0: bright smile, 1: happy wink, 2: cool grin, 3: cheerful o-mouth
        const accVariant = (seed >>> 21) % 4;      // 0: none, 1: round glasses, 2: headband, 3: star clip

        let backHair = '';
        let frontHair = '';

        if (hairVariant === 0) {
            backHair = `<path d="M18 46 Q20 14 50 14 Q80 14 82 46 L78 58 L22 58 Z" fill="${hair}"/>`;
            frontHair = `<path d="M21 44 Q24 18 50 18 Q76 18 79 44 L73 34 L63 44 L55 31 L46 44 L36 32 L27 42 Z" fill="${hair}" stroke="#0F172A" stroke-width="1.6" stroke-linejoin="round"/>`;
        } else if (hairVariant === 1) {
            backHair = `<path d="M18 44 Q18 14 50 14 Q82 14 82 44 L84 74 Q74 78 68 68 L32 68 Q26 78 16 74 Z" fill="${hair}"/>`;
            frontHair = `<path d="M20 43 Q26 16 50 16 Q74 16 80 43 Q66 31 50 38 Q34 31 20 43 Z" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/>`;
        } else if (hairVariant === 2) {
            backHair = `<path d="M20 44 Q22 14 52 14 Q80 14 80 44 L77 62 L23 62 Z" fill="${hair}"/>`;
            frontHair = `<path d="M20 46 Q22 15 52 15 Q78 15 80 42 Q64 26 42 42 Q28 45 20 46 Z" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/>`;
        } else if (hairVariant === 3) {
            backHair = `<circle cx="22" cy="24" r="10" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/><circle cx="78" cy="24" r="10" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/><path d="M22 45 Q24 16 50 16 Q76 16 78 45 Z" fill="${hair}"/>`;
            frontHair = `<path d="M23 43 Q30 19 50 19 Q70 19 77 43 Q62 34 50 40 Q38 34 23 43 Z" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/>`;
        } else {
            backHair = `<path d="M16 48 Q16 14 50 13 Q84 14 84 48 L79 60 L21 60 Z" fill="${hair}"/>`;
            frontHair = `<path d="M18 46 Q24 15 50 16 Q76 15 82 46 Q71 36 62 42 Q50 31 38 42 Q29 36 18 46 Z" fill="${hair}" stroke="#0F172A" stroke-width="1.6"/>`;
        }

        // Anime expressive eyes
        let eyes = `
            <ellipse cx="38.5" cy="52" rx="4.4" ry="5.6" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5"/>
            <ellipse cx="39" cy="52.4" rx="2.9" ry="4.1" fill="${eye}"/>
            <circle cx="37.7" cy="50.4" r="1.4" fill="#FFFFFF"/>
            <circle cx="40.2" cy="54.2" r="0.8" fill="#FFFFFF"/>
        `;
        if (exprVariant === 1) {
            eyes += `<path d="M56 52 Q61.5 47.5 67 52" fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round"/>`;
        } else {
            eyes += `
                <ellipse cx="61.5" cy="52" rx="4.4" ry="5.6" fill="#FFFFFF" stroke="#0F172A" stroke-width="1.5"/>
                <ellipse cx="61" cy="52.4" rx="2.9" ry="4.1" fill="${eye}"/>
                <circle cx="59.7" cy="50.4" r="1.4" fill="#FFFFFF"/>
                <circle cx="62.2" cy="54.2" r="0.8" fill="#FFFFFF"/>
            `;
        }

        // Mouth variations
        let mouth = `<path d="M44 63 Q50 67.5 56 63" fill="none" stroke="#0F172A" stroke-width="1.8" stroke-linecap="round"/>`;
        if (exprVariant === 2) {
            mouth = `<path d="M45 64 Q51 65 56 62" fill="none" stroke="#0F172A" stroke-width="1.8" stroke-linecap="round"/>`;
        } else if (exprVariant === 3) {
            mouth = `<path d="M44.5 62 Q50 69.5 55.5 62 Z" fill="#FB7185" stroke="#0F172A" stroke-width="1.4"/>`;
        }

        // Accessories
        let accessory = '';
        if (accVariant === 1) {
            accessory = `
                <circle cx="38.5" cy="52" r="7.5" fill="none" stroke="#0F172A" stroke-width="1.5"/>
                <circle cx="61.5" cy="52" r="7.5" fill="none" stroke="#0F172A" stroke-width="1.5"/>
                <line x1="46" y1="52" x2="54" y2="52" stroke="#0F172A" stroke-width="1.5"/>
            `;
        } else if (accVariant === 2) {
            accessory = `<path d="M23 35 Q50 25 77 35" fill="none" stroke="#FBBF24" stroke-width="3.6" stroke-linecap="round"/>`;
        } else if (accVariant === 3) {
            accessory = `<polygon points="72,33 73.5,36.5 77,37 74.5,39.5 75,43 72,41.2 69,43 69.5,39.5 67,37 70.5,36.5" fill="#FBBF24" stroke="#0F172A" stroke-width="1"/>`;
        }

        return `
            <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${cleanName} anime avatar">
                <defs>
                    <linearGradient id="${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${bg1}"/>
                        <stop offset="100%" stop-color="${bg2}"/>
                    </linearGradient>
                    <clipPath id="${uid}_c"><circle cx="50" cy="50" r="48"/></clipPath>
                </defs>
                <g clip-path="url(#${uid}_c)">
                    <circle cx="50" cy="50" r="49" fill="url(#${uid})"/>
                    ${backHair}
                    <!-- Shoulders & Shirt -->
                    <path d="M20 98 Q24 76 50 76 Q76 76 80 98 Z" fill="${shirt}" stroke="#0F172A" stroke-width="1.8"/>
                    <rect x="44" y="68" width="12" height="12" rx="4" fill="${skin}"/>
                    <!-- Ears & Head -->
                    <circle cx="25" cy="53" r="4.5" fill="${skin}" stroke="#0F172A" stroke-width="1.4"/>
                    <circle cx="75" cy="53" r="4.5" fill="${skin}" stroke="#0F172A" stroke-width="1.4"/>
                    <path d="M26 44 Q26 24 50 24 Q74 24 74 44 Q74 69 50 73 Q26 69 26 44 Z" fill="${skin}" stroke="#0F172A" stroke-width="1.8"/>
                    <!-- Soft Anime Blush -->
                    <ellipse cx="34" cy="58.5" rx="4.2" ry="2" fill="#FDA4AF" opacity="0.65"/>
                    <ellipse cx="66" cy="58.5" rx="4.2" ry="2" fill="#FDA4AF" opacity="0.65"/>
                    <!-- Eyebrows -->
                    <path d="M33 44 Q38 41.5 43 44" fill="none" stroke="#0F172A" stroke-width="1.5" stroke-linecap="round"/>
                    <path d="M57 44 Q62 41.5 67 44" fill="none" stroke="#0F172A" stroke-width="1.5" stroke-linecap="round"/>
                    ${eyes}
                    ${mouth}
                    ${frontHair}
                    ${accessory}
                </g>
                <circle cx="50" cy="50" r="48" fill="none" stroke="#ffffff" stroke-width="2.5"/>
            </svg>
        `.trim();
    }

    function navigateToAccount() {
        window.location.href = 'account.html';
    }

    function getCurrentUser() {
        try {
            const raw = localStorage.getItem('milkmanUser');
            return raw ? JSON.parse(raw) : null;
        } catch (_) {
            return null;
        }
    }

    function injectAccountNavStyles() {
        if (document.getElementById('milkmanAccountNavStyles')) return;
        const style = document.createElement('style');
        style.id = 'milkmanAccountNavStyles';
        style.textContent = `
            header #logoutBtn,
            .navbar #logoutBtn,
            body:not(.page-account) #logoutBtn,
            body:not(.page-account) .mobile-hamburger-btn,
            body:not(.page-account) #mobileMenuBtn {
                display: none !important;
            }
            #userProfile.account-enhanced {
                display: inline-flex;
                align-items: center;
                gap: 10px;
            }
            .profile-account-trigger {
                display: inline-flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                gap: 2px;
                padding: 4px 10px;
                border-radius: 12px;
                cursor: pointer;
                background: #F8FAFC;
                border: 1px solid #E2E8F0;
                transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease, background 0.16s ease;
                text-decoration: none;
            }
            .profile-account-trigger:hover {
                transform: translateY(-1px);
                border-color: #93C5FD;
                background: #EFF6FF;
                box-shadow: 0 4px 12px rgba(0, 102, 255, 0.12);
            }
            .trace-nav .profile-account-trigger {
                background: rgba(255, 255, 255, 0.08);
                border-color: rgba(229, 169, 103, 0.35);
            }
            .trace-nav .profile-account-trigger:hover {
                background: rgba(229, 169, 103, 0.2);
                border-color: #E5A967;
            }
            .milkman-avatar-ring {
                width: 34px;
                height: 34px;
                border-radius: 50%;
                overflow: hidden;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.15);
                border: 2px solid #0066FF;
                background: #EFF6FF;
                flex-shrink: 0;
            }
            .trace-nav .milkman-avatar-ring {
                border-color: #E5A967;
            }
            .profile-account-trigger #userNameDisplay,
            .profile-account-trigger .nav-profile-name {
                font-size: 0.72rem !important;
                font-weight: 800 !important;
                line-height: 1.1 !important;
                max-width: 90px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                color: #0F172A;
            }
            .trace-nav .profile-account-trigger #userNameDisplay,
            .trace-nav .profile-account-trigger .nav-profile-name {
                color: #FFFDF9 !important;
            }
            .drawer-account-click-card {
                cursor: pointer;
                display: flex;
                align-items: center;
                gap: 12px;
                flex: 1;
                min-width: 0;
            }
            .drawer-avatar.anime-avatar-box {
                padding: 0;
                overflow: hidden;
                width: 44px;
                height: 44px;
                border-radius: 50%;
                border: 2px solid #0066FF;
                background: transparent;
                flex-shrink: 0;
            }
            @media (max-width: 768px) {
                .profile-account-trigger {
                    padding: 3px 7px;
                    gap: 1px;
                }
                .milkman-avatar-ring {
                    width: 28px;
                    height: 28px;
                }
                .milkman-avatar-ring svg {
                    width: 28px;
                    height: 28px;
                }
                .profile-account-trigger #userNameDisplay,
                .profile-account-trigger .nav-profile-name {
                    font-size: 0.64rem !important;
                    max-width: 68px;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function enhanceNavbarProfile() {
        const userProfile = document.getElementById('userProfile');
        const userNameDisplay = document.getElementById('userNameDisplay');
        const userData = getCurrentUser();

        if (userProfile && userNameDisplay && userData) {
            userProfile.classList.add('account-enhanced');
            const firstName = (userData.name || 'User').split(' ')[0];
            let trigger = userProfile.querySelector('.profile-account-trigger');
            if (!trigger) {
                trigger = document.createElement('div');
                trigger.className = 'profile-account-trigger';
                trigger.title = 'Open My Account & Orders';
                trigger.setAttribute('role', 'button');
                trigger.setAttribute('tabindex', '0');

                const avatarWrap = document.createElement('div');
                avatarWrap.className = 'milkman-avatar-ring';
                trigger.appendChild(avatarWrap);

                // Move existing userNameDisplay inside trigger right below circular avatar
                userProfile.insertBefore(trigger, userNameDisplay);
                trigger.appendChild(userNameDisplay);

                trigger.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    navigateToAccount();
                });
                trigger.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        navigateToAccount();
                    }
                });
            }

            const avatarWrap = trigger.querySelector('.milkman-avatar-ring');
            const lastNameRendered = avatarWrap ? avatarWrap.getAttribute('data-avatar-name') : '';
            if (avatarWrap && lastNameRendered !== (userData.name || firstName)) {
                avatarWrap.innerHTML = generateAnimeAvatarSvg(userData.name || firstName, 34);
                avatarWrap.setAttribute('data-avatar-name', userData.name || firstName);
            }
            if (!userNameDisplay.innerText.trim()) {
                userNameDisplay.innerText = `Hi, ${firstName}`;
            }
        }

        // Enhance mobile / desktop drawer account section with anime avatar + click to Account Page
        const drawerAcc = document.getElementById('drawerAccountSection');
        if (drawerAcc && userData) {
            const firstName = (userData.name || 'User').split(' ')[0];
            const cleanPhone = (userData.phone || userData.phoneNumber || '').replace(/\D/g, '').replace(/^91/, '');
            const avatarBox = drawerAcc.querySelector('.drawer-avatar');
            if (avatarBox && !avatarBox.classList.contains('anime-avatar-box')) {
                avatarBox.classList.add('anime-avatar-box');
                avatarBox.innerHTML = generateAnimeAvatarSvg(userData.name || firstName, 44);
            }
            const userInfo = drawerAcc.querySelector('.drawer-user-info');
            if (userInfo && !userInfo.dataset.accountClickBound) {
                userInfo.dataset.accountClickBound = '1';
                userInfo.classList.add('drawer-account-click-card');
                userInfo.title = 'Open Account Page';
                userInfo.addEventListener('click', () => navigateToAccount());
                const phoneEl = userInfo.querySelector('.drawer-user-phone');
                if (phoneEl && !phoneEl.innerText.includes('Account')) {
                    phoneEl.innerHTML = `${cleanPhone ? '+91 ' + cleanPhone : 'Milkman Member'} • <span style="color:#0066FF;font-weight:700;">Account &rsaquo;</span>`;
                }
            }
        }
    }

    function ensureCompleteDrawerLinks() {
        const drawerLinks = document.querySelector('#mobileNavDrawer .mobile-nav-links');
        if (!drawerLinks) return;

        const isIndex = window.location.pathname === '/' || window.location.pathname.endsWith('/index.html') || window.location.pathname.endsWith('index.html');
        const pfx = isIndex ? '' : 'index.html';
        const isDarkTrace = document.body.classList.contains('trace-body') || document.querySelector('#mobileNavDrawer')?.style.background?.includes('1A0F0A');

        const linkStyle = isDarkTrace ? ' style="color: #FFFDF9;"' : '';
        const currentFile = window.location.pathname.split('/').pop() || 'index.html';

        const requiredLinks = [
            { href: `${pfx}#home`, icon: '🏠', title: 'Home', key: 'home' },
            { href: `${pfx}#plans`, icon: '📋', title: 'Milk Plans', key: 'plans' },
            { href: `${pfx}#products`, icon: '🥛', title: 'Dairy Products', key: 'products' },
            { href: 'benefits.html', icon: '⚡', title: 'Super Benefits', badge: '<span class="m-badge-gold">A2</span>', key: 'benefits.html' },
            { href: 'trace.html', icon: '🔍', title: 'Trace Batch Video', badge: '<span class="m-badge-green">LIVE</span>', key: 'trace.html' },
            { href: 'subscription.html', icon: '📒', title: 'My Subscription', badge: '<span class="m-badge-sub">KHATA</span>', key: 'subscription.html' },
            { href: 'account.html', icon: '👤', title: 'My Account & Orders', key: 'account.html' },
            { href: `${pfx}#cart`, icon: '🛒', title: 'Shopping Cart', key: 'cart' }
        ];

        // Preserve any custom staff link if present
        const staffLink = drawerLinks.querySelector('.m-staff-link');
        const userLoggedIn = !!getCurrentUser();

        drawerLinks.innerHTML = requiredLinks.map(item => {
            const isActive = (currentFile === item.key) || (isIndex && item.key === 'home');
            const activeCls = isActive ? ' active' : '';
            return `
                <a href="${item.href}" class="mobile-nav-link${activeCls}"${linkStyle}>
                    <span class="m-icon">${item.icon}</span>
                    <span class="m-title">${item.title}</span>
                    ${item.badge || ''}
                </a>
            `;
        }).join('') + (staffLink ? staffLink.outerHTML : '');

        // Ensure click closes drawer reliably
        drawerLinks.querySelectorAll('.mobile-nav-link').forEach(link => {
            link.addEventListener('click', () => {
                if (typeof window.closeMobileNav === 'function') {
                    window.closeMobileNav();
                } else {
                    const drawer = document.getElementById('mobileNavDrawer');
                    const backdrop = document.getElementById('mobileNavBackdrop');
                    if (drawer) drawer.classList.remove('active');
                    if (backdrop) backdrop.classList.remove('active');
                    document.body.style.overflow = '';
                }
            });
        });

        // Show Account / Cart visibility consistently in drawer even if userLoggedIn
        if (!userLoggedIn && !document.getElementById('drawerAccountSection')?.innerHTML.trim()) {
            const accSec = document.getElementById('drawerAccountSection');
            if (accSec) {
                accSec.innerHTML = `
                    <div class="drawer-user-info">
                        <div class="drawer-avatar">👤</div>
                        <div class="drawer-user-meta">
                            <div class="drawer-user-name">Welcome, Guest</div>
                            <div class="drawer-user-phone">Sign in for orders &amp; plans</div>
                        </div>
                    </div>
                    <button class="drawer-login-btn" onclick="if(window.openLoginModal){window.openLoginModal();}else{window.location.href='index.html#login';}">
                        Login / Sign Up
                    </button>
                `;
            }
        }
    }

    function bindFallbackHamburgerIfNeeded() {
        const menuBtn = document.getElementById('mobileMenuBtn');
        const drawer = document.getElementById('mobileNavDrawer');
        const backdrop = document.getElementById('mobileNavBackdrop');
        const closeBtn = document.getElementById('closeMobileNavBtn');

        if (!menuBtn || !drawer || !backdrop || menuBtn.dataset.milkmanDrawerReady) return;
        // Let page/main.js run first, and attach fallback only if page didn't handle click
        setTimeout(() => {
            if (menuBtn.dataset.milkmanDrawerReady) return;
            menuBtn.dataset.milkmanDrawerReady = '1';
            const openFn = () => {
                drawer.classList.add('active');
                backdrop.classList.add('active');
                document.body.style.overflow = 'hidden';
            };
            const closeFn = () => {
                drawer.classList.remove('active');
                backdrop.classList.remove('active');
                document.body.style.overflow = '';
            };
            // Check if click toggles active; if not, handle cleanly
            menuBtn.addEventListener('click', () => {
                if (!drawer.classList.contains('active')) openFn();
            });
            if (closeBtn) closeBtn.addEventListener('click', closeFn);
            backdrop.addEventListener('click', closeFn);
        }, 120);
    }

    function syncNavbarCartBadges() {
        try {
            const cart = JSON.parse(localStorage.getItem('milkmanCart') || '[]');
            const count = cart.reduce((acc, item) => acc + Number(item.quantity || item.qty || 1), 0);
            const cEl = document.getElementById('cartCount');
            const bEl = document.getElementById('headerCartBadge');
            if (cEl) cEl.innerText = count;
            if (bEl) bEl.innerText = count;
        } catch (_) {}
    }

    function refreshAccountNavUI() {
        injectAccountNavStyles();
        ensureCompleteDrawerLinks();
        enhanceNavbarProfile();
        bindFallbackHamburgerIfNeeded();
        syncNavbarCartBadges();

        const authBtn = document.getElementById('authBtn');
        if (authBtn && !document.getElementById('authModal') && !authBtn.dataset.redirectLoginBound) {
            authBtn.dataset.redirectLoginBound = '1';
            authBtn.addEventListener('click', (e) => {
                e.preventDefault();
                window.location.href = 'index.html#login';
            });
        }
    }

    window.MilkmanAvatar = {
        svg: generateAnimeAvatarSvg,
        hash: hashString,
        refresh: refreshAccountNavUI
    };

    document.addEventListener('DOMContentLoaded', () => {
        refreshAccountNavUI();
        // Watch for async checkSession() updates without editing auth.js
        const userProfile = document.getElementById('userProfile');
        const drawerAcc = document.getElementById('drawerAccountSection');
        if (window.MutationObserver) {
            const obs = new MutationObserver(() => enhanceNavbarProfile());
            if (userProfile) obs.observe(userProfile, { attributes: true, attributeFilter: ['style'] });
            if (drawerAcc) obs.observe(drawerAcc, { childList: true });
        }
        window.addEventListener('storage', (e) => {
            if (e.key === 'milkmanUser' || e.key === 'milkmanCart') refreshAccountNavUI();
        });
        setTimeout(refreshAccountNavUI, 350);
    });
})();
