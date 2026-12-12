/**
 * Milkman Dairy - Shared Resilient API & Snapshot Client (api.js)
 * Guarantees Error vs Empty separation, schema/contract validation,
 * and last-known localStorage fallback snapshot for zero silent blanks.
 */
(function () {
    'use strict';

    const SNAPSHOT_PREFIX = 'milkmanSnap_v1_';

    function getApiBase() {
        if (window.API_BASE) return window.API_BASE;
        if (window.location.protocol === 'file:') return 'http://localhost:8080';
        if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '8080') {
            return `http://${window.location.hostname}:8080`;
        }
        return window.location.origin;
    }

    async function fetchJson(pathOrUrl, options = {}) {
        const base = getApiBase();
        const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${base}${pathOrUrl}`;
        const fetchOpts = (!options.method || String(options.method).toUpperCase() === 'GET')
            ? { cache: 'no-store', ...options }
            : options;
        const res = await fetch(url, fetchOpts);
        let data = null;
        try {
            data = await res.json();
        } catch (parseErr) {
            throw new Error(`Invalid JSON from server (HTTP ${res.status})`);
        }
        if (!res.ok) {
            const msg = (data && (data.error || data.message)) || `Server returned HTTP ${res.status}`;
            const err = new Error(msg);
            err.status = res.status;
            err.payload = data;
            throw err;
        }
        return data;
    }

    function saveSnapshot(key, payload) {
        try {
            localStorage.setItem(SNAPSHOT_PREFIX + key, JSON.stringify({
                savedAt: Date.now(),
                data: payload
            }));
        } catch (_) {}
    }

    function readSnapshot(key, maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
        try {
            const raw = localStorage.getItem(SNAPSHOT_PREFIX + key);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || !parsed.savedAt || Date.now() - parsed.savedAt > maxAgeMs) return null;
            return parsed;
        } catch (_) {
            return null;
        }
    }

    async function getSubscriptions({ phone = '', userId = '', email = '', force = false, onBackgroundUpdate = null } = {}) {
        const cacheKey = `my_sub_${phone}_${userId}_${email}`;
        const snapKey = `subs_${phone || userId || email}`;
        const params = new URLSearchParams();
        if (phone) params.set('phone', phone);
        if (userId) params.set('userId', userId);
        if (email) params.set('email', email);

        const fetchFn = async () => {
            const liveParams = new URLSearchParams(params);
            liveParams.set('_t', String(Date.now()));
            const data = await fetchJson(`/api/subscription/my-status?${liveParams.toString()}`);
            if (!data || data.success !== true) {
                throw new Error((data && data.error) || 'Invalid subscription payload');
            }
            const subs = Array.isArray(data.subscriptions) && data.subscriptions.length > 0
                ? data.subscriptions
                : (data.subscription ? [data.subscription] : []);
            const normalized = { ...data, subscriptions: subs, hasSubscription: subs.length > 0 };
            saveSnapshot(snapKey, normalized);
            return normalized;
        };

        try {
            let result;
            if (window.queryClient) {
                if (force) window.queryClient.invalidateQueries(cacheKey);
                result = await window.queryClient.fetchQuery({
                    queryKey: cacheKey,
                    queryFn: fetchFn,
                    staleTime: 3000,
                    backgroundRevalidate: true,
                    onBackgroundUpdate: (fresh) => {
                        if (typeof onBackgroundUpdate === 'function') {
                            onBackgroundUpdate({ ok: true, ...fresh, fromSnapshot: false });
                        }
                    }
                });
            } else {
                result = await fetchFn();
            }
            return { ok: true, ...result, fromSnapshot: false };
        } catch (err) {
            console.error('[MilkmanAPI.getSubscriptions] error:', err);
            const snap = readSnapshot(snapKey);
            if (snap && snap.data && Array.isArray(snap.data.subscriptions) && snap.data.subscriptions.length > 0) {
                return {
                    ok: false,
                    error: err.message || 'Unable to sync latest subscription status',
                    snapshot: snap.data,
                    snapshotSavedAt: snap.savedAt
                };
            }
            return { ok: false, error: err.message || 'Unable to connect to Milkman server', snapshot: null };
        }
    }

    async function getOrderHistory({ email = '', phone = '', userId = '', force = false, onBackgroundUpdate = null } = {}) {
        const cacheKey = `orders_history_${email}_${phone}_${userId}`;
        const snapKey = `orders_${email || phone || userId}`;
        const params = new URLSearchParams();
        if (email) params.set('email', email);
        if (phone) params.set('phone', phone);
        if (userId) params.set('userId', userId);

        const fetchFn = async () => {
            const data = await fetchJson(`/api/orders/history?${params.toString()}`);
            if (!data || data.success !== true || !Array.isArray(data.orders)) {
                throw new Error((data && data.error) || 'Invalid order history payload');
            }
            saveSnapshot(snapKey, data.orders);
            return data.orders;
        };

        try {
            let orders;
            if (window.queryClient) {
                if (force) window.queryClient.invalidateQueries(cacheKey);
                orders = await window.queryClient.fetchQuery({
                    queryKey: cacheKey,
                    queryFn: fetchFn,
                    staleTime: 20000,
                    backgroundRevalidate: true,
                    onBackgroundUpdate: (freshOrders) => {
                        if (typeof onBackgroundUpdate === 'function') {
                            onBackgroundUpdate({ ok: true, orders: freshOrders, fromSnapshot: false });
                        }
                    }
                });
            } else {
                orders = await fetchFn();
            }
            return { ok: true, orders: orders || [], fromSnapshot: false };
        } catch (err) {
            console.error('[MilkmanAPI.getOrderHistory] error:', err);
            const snap = readSnapshot(snapKey);
            if (snap && Array.isArray(snap.data)) {
                return {
                    ok: false,
                    error: err.message || 'Unable to fetch fresh orders',
                    snapshot: snap.data,
                    snapshotSavedAt: snap.savedAt
                };
            }
            return { ok: false, error: err.message || 'Unable to connect to Milkman server', snapshot: null };
        }
    }

    async function checkHealth() {
        try {
            return await fetchJson('/api/health');
        } catch (e) {
            return { ok: false, error: e.message };
        }
    }

    window.MilkmanAPI = {
        getApiBase,
        fetchJson,
        saveSnapshot,
        readSnapshot,
        getSubscriptions,
        getOrderHistory,
        checkHealth
    };
})();
