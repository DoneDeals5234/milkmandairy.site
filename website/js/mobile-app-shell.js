/**
 * MILKMAN DAIRY - NATIVE MOBILE APP SHELL (mobile-app-shell.js)
 * Modular enhancement activating strictly on mobile viewports (<= 768px via CSS & media checks).
 * Preserves 100% of existing DOM IDs, hash routes, and desktop experience.
 */
(function () {
    'use strict';

    const getStoredUser = () => {
        try {
            const raw = localStorage.getItem('milkmanUser');
            return raw ? JSON.parse(raw) : null;
        } catch (_) {
            return null;
        }
    };

    const getStoredCart = () => {
        try {
            const raw = localStorage.getItem('milkmanCart');
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    };

    function ensureMaterialIconsFont() {
        if (document.getElementById('milkmanMaterialIconsLink')) return;
        const link = document.createElement('link');
        link.id = 'milkmanMaterialIconsLink';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@24,500,1,0';
        document.head.appendChild(link);
    }

    function detectActiveTab() {
        const path = (window.location.pathname || '').toLowerCase();
        const hash = (window.location.hash || '').toLowerCase();

        if (path.includes('subscription.html')) return 'khata';
        if (path.includes('orders.html')) return 'orders';
        if (path.includes('account.html')) return 'account';
        if (hash === '#plans') return 'plans';
        return 'home';
    }

    function buildBottomTabBar() {
        if (document.getElementById('milkmanBottomTabBar')) {
            updateActiveBottomTab();
            return;
        }

        const isHome = /(^|\/)(index\.html)?$/i.test(window.location.pathname || '/');
        const nav = document.createElement('nav');
        nav.id = 'milkmanBottomTabBar';
        nav.setAttribute('aria-label', 'Mobile App Navigation');

        const tabs = [
            { id: 'home', label: 'Home', icon: 'home', href: isHome ? '#home' : 'index.html#home' },
            { id: 'plans', label: 'Plans', icon: 'calendar_month', href: isHome ? '#plans' : 'index.html#plans' },
            { id: 'khata', label: 'Khata', icon: 'menu_book', href: 'subscription.html' },
            { id: 'orders', label: 'Orders', icon: 'receipt_long', href: 'orders.html' },
            { id: 'account', label: 'Account', icon: 'person', href: 'account.html' }
        ];

        nav.innerHTML = tabs.map(t => `
            <a href="${t.href}" class="mm-tab-link" data-tab="${t.id}">
                <span class="mm-tab-icon-wrap">
                    <span class="material-symbols-rounded" aria-hidden="true">${t.icon}</span>
                </span>
                <span>${t.label}</span>
            </a>
        `).join('');

        // Smooth scroll when on index.html for Home/Plans
        nav.querySelectorAll('.mm-tab-link').forEach(a => {
            a.addEventListener('click', (e) => {
                const tabId = a.getAttribute('data-tab');
                if (isHome && (tabId === 'home' || tabId === 'plans')) {
                    if (window.location.hash === '#cart') {
                        // Let main.js handleHashChange switch out of cart
                        return;
                    }
                    if (tabId === 'home') {
                        e.preventDefault();
                        history.replaceState(null, '', '#home');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        updateActiveBottomTab();
                    } else if (tabId === 'plans') {
                        const plansEl = document.getElementById('plans');
                        if (plansEl) {
                            e.preventDefault();
                            history.replaceState(null, '', '#plans');
                            plansEl.scrollIntoView({ behavior: 'smooth' });
                            updateActiveBottomTab();
                        }
                    }
                }
            });
        });

        document.body.appendChild(nav);
        updateActiveBottomTab();
    }

    function updateActiveBottomTab() {
        const active = detectActiveTab();
        document.querySelectorAll('#milkmanBottomTabBar .mm-tab-link').forEach(link => {
            link.classList.toggle('active', link.getAttribute('data-tab') === active);
        });
    }

    function buildFloatingCartBar() {
        if (document.getElementById('milkmanFloatingCartBar')) return;

        const bar = document.createElement('div');
        bar.id = 'milkmanFloatingCartBar';
        bar.setAttribute('role', 'region');
        bar.setAttribute('aria-label', 'Quick Cart Summary');
        bar.innerHTML = `
            <div class="mm-fcart-meta">
                <span class="mm-fcart-count" id="mmFloatingCartText">0 Items • ₹0</span>
                <span class="mm-fcart-sub">Free morning delivery before 7 AM</span>
            </div>
            <button type="button" class="mm-fcart-cta" id="mmFloatingCartBtn">View Cart →</button>
        `;

        document.body.appendChild(bar);

        const cta = document.getElementById('mmFloatingCartBtn');
        if (cta) {
            cta.addEventListener('click', () => {
                const isHome = /(^|\/)(index\.html)?$/i.test(window.location.pathname || '/');
                if (isHome) {
                    window.location.hash = 'cart';
                } else {
                    window.location.href = 'index.html#cart';
                }
            });
        }
    }

    function syncFloatingCartBar() {
        const bar = document.getElementById('milkmanFloatingCartBar');
        const textEl = document.getElementById('mmFloatingCartText');
        if (!bar || !textEl) return;

        const cart = getStoredCart();
        const totalQty = cart.reduce((acc, item) => acc + (parseInt(item.quantity, 10) || 1), 0);
        const totalAmt = cart.reduce((acc, item) => acc + ((parseFloat(item.price) || 0) * (parseInt(item.quantity, 10) || 1)), 0);

        const cartSection = document.getElementById('cartSection');
        const isViewingCart = (window.location.hash || '').toLowerCase() === '#cart' ||
            (cartSection && getComputedStyle(cartSection).display !== 'none');

        const isMobile = window.matchMedia('(max-width: 768px)').matches;

        if (isMobile && totalQty > 0 && !isViewingCart) {
            textEl.textContent = `${totalQty} Item${totalQty > 1 ? 's' : ''} • ₹${Math.round(totalAmt)}`;
            bar.classList.add('visible');
            document.body.classList.add('has-floating-cart');
        } else {
            bar.classList.remove('visible');
            document.body.classList.remove('has-floating-cart');
        }
    }

    function buildHomeAppCards() {
        const hero = document.querySelector('main.hero');
        if (!hero) return;

        // 1. Greeting & Live Khata quick card at top of Home Hero
        if (!document.getElementById('milkmanAppGreetingBanner')) {
            const greet = document.createElement('div');
            greet.id = 'milkmanAppGreetingBanner';
            greet.innerHTML = `
                <div>
                    <h3 class="mm-greet-title" id="mmAppGreetTitle">Namaste 👋</h3>
                    <p class="mm-greet-sub">Pure Farm Milk • Track live delivery &amp; bill</p>
                </div>
                <a href="subscription.html" class="mm-greet-btn">My Khata →</a>
            `;
            hero.prepend(greet);
        }
        updateHomeGreetingText();

        // 2. Quick Jump Chips between Hero and Plans
        const plans = document.getElementById('plans');
        if (plans && !document.getElementById('milkmanAppQuickChips')) {
            const chips = document.createElement('div');
            chips.id = 'milkmanAppQuickChips';
            chips.setAttribute('aria-label', 'Quick Shortcuts');
            chips.innerHTML = `
                <a href="#products" class="mm-quick-chip is-primary">🥛 Fresh Dairy</a>
                <a href="#plans" class="mm-quick-chip">📅 Monthly Plans</a>
                <a href="#ribbonRegularPlanCard" class="mm-quick-chip">📒 Regular ₹0 Khata</a>
                <a href="trace.html" class="mm-quick-chip">🔍 Trace Milk</a>
                <a href="benefits.html" class="mm-quick-chip">⚡ Benefits</a>
            `;
            hero.parentNode.insertBefore(chips, plans);
        }
    }

    function updateHomeGreetingText() {
        const titleEl = document.getElementById('mmAppGreetTitle');
        if (!titleEl) return;
        const user = getStoredUser();
        const firstName = user && user.name ? String(user.name).trim().split(/\s+/)[0] : '';
        titleEl.textContent = firstName ? `Namaste, ${firstName} 👋` : 'Namaste, Guest 👋';
    }

    function hookGlobalUpdates() {
        if (!window.__mmWrappedCartCount && typeof window.updateCartCount === 'function') {
            const origUpdateCart = window.updateCartCount;
            window.updateCartCount = function () {
                const res = origUpdateCart.apply(this, arguments);
                syncFloatingCartBar();
                return res;
            };
            window.__mmWrappedCartCount = true;
        }

        if (!window.__mmWrappedCheckSession && typeof window.checkSession === 'function') {
            const origCheckSession = window.checkSession;
            window.checkSession = function () {
                const res = origCheckSession.apply(this, arguments);
                updateHomeGreetingText();
                syncFloatingCartBar();
                return res;
            };
            window.__mmWrappedCheckSession = true;
        }
    }

    function init() {
        ensureMaterialIconsFont();

        // Mark trace dark mode page for bottom bar theming
        if ((window.location.pathname || '').toLowerCase().includes('trace.html')) {
            document.body.classList.add('page-trace');
        }

        buildHomeAppCards();
        buildFloatingCartBar();
        buildBottomTabBar();
        hookGlobalUpdates();
        syncFloatingCartBar();

        window.addEventListener('hashchange', () => {
            updateActiveBottomTab();
            syncFloatingCartBar();
        });
        window.addEventListener('storage', () => {
            updateHomeGreetingText();
            syncFloatingCartBar();
        });
        window.addEventListener('resize', () => {
            syncFloatingCartBar();
        });
        document.addEventListener('click', (e) => {
            if (e.target.closest('.btn-add-cart, #btnAddToCartCustomPlan, #clearCartBtn, .cart-qty-btn')) {
                setTimeout(syncFloatingCartBar, 80);
            }
        });
    }

    window.syncMilkmanMobileShell = () => {
        updateHomeGreetingText();
        updateActiveBottomTab();
        syncFloatingCartBar();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
