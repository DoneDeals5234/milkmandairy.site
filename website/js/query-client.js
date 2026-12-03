/**
 * TanStack Query Inspired Client-Side Cache & Data Management
 * Supports both object config: fetchQuery({ queryKey, queryFn, ... })
 * and positional args: fetchQuery(queryKey, queryFn, options)
 * Eliminates silent signature mismatches, redundant DB hits, and enables SWR.
 */
class QueryClient {
    constructor() {
        this.cache = new Map();
        this.inFlight = new Map();
        this.subscribers = new Map();
    }

    getQueryData(queryKey) {
        const entry = this.cache.get(queryKey);
        return entry ? entry.data : undefined;
    }

    setQueryData(queryKey, updater) {
        const oldData = this.getQueryData(queryKey);
        const newData = typeof updater === 'function' ? updater(oldData) : updater;
        this.cache.set(queryKey, {
            data: newData,
            timestamp: Date.now()
        });
        this.notify(queryKey, newData);
        return newData;
    }

    invalidateQueries(queryKeyPattern) {
        if (!queryKeyPattern) {
            this.cache.clear();
            return;
        }
        for (const [key] of this.cache) {
            if (key === queryKeyPattern || key.startsWith(queryKeyPattern)) {
                this.cache.delete(key);
            }
        }
    }

    _normalizeArgs(arg1, arg2, arg3) {
        if (typeof arg1 === 'string') {
            const opts = (arg3 && typeof arg3 === 'object') ? arg3 : {};
            return {
                queryKey: arg1,
                queryFn: arg2,
                staleTime: opts.staleTime !== undefined ? opts.staleTime : 60000,
                force: !!opts.force,
                backgroundRevalidate: opts.backgroundRevalidate !== undefined ? opts.backgroundRevalidate : false,
                onBackgroundUpdate: typeof opts.onBackgroundUpdate === 'function' ? opts.onBackgroundUpdate : null
            };
        }
        const cfg = (arg1 && typeof arg1 === 'object') ? arg1 : {};
        return {
            queryKey: cfg.queryKey,
            queryFn: cfg.queryFn,
            staleTime: cfg.staleTime !== undefined ? cfg.staleTime : 60000,
            force: !!cfg.force,
            backgroundRevalidate: cfg.backgroundRevalidate !== undefined ? cfg.backgroundRevalidate : false,
            onBackgroundUpdate: typeof cfg.onBackgroundUpdate === 'function' ? cfg.onBackgroundUpdate : null
        };
    }

    async fetchQuery(arg1, arg2, arg3) {
        const { queryKey, queryFn, staleTime, force, backgroundRevalidate, onBackgroundUpdate } =
            this._normalizeArgs(arg1, arg2, arg3);

        if (!queryKey) {
            throw new TypeError('[QueryClient] queryKey is required.');
        }
        if (typeof queryFn !== 'function') {
            throw new TypeError(`[QueryClient] queryFn must be a function for key "${queryKey}".`);
        }

        const cached = this.cache.get(queryKey);
        const isFresh = cached && (Date.now() - cached.timestamp < staleTime);

        if (!force && isFresh) {
            if (backgroundRevalidate) {
                this.revalidateInBackground(queryKey, queryFn, onBackgroundUpdate);
            }
            return cached.data;
        }

        // Stale-While-Revalidate: Return cached data fast, then silently update in background
        if (!force && cached) {
            this.revalidateInBackground(queryKey, queryFn, onBackgroundUpdate);
            return cached.data;
        }

        // Deduplicate in-flight requests for same key
        if (this.inFlight.has(queryKey)) {
            return this.inFlight.get(queryKey);
        }

        const promise = (async () => {
            try {
                const data = await queryFn();
                this.setQueryData(queryKey, data);
                return data;
            } finally {
                this.inFlight.delete(queryKey);
            }
        })();

        this.inFlight.set(queryKey, promise);
        return promise;
    }

    async revalidateInBackground(queryKey, queryFn, onBackgroundUpdate) {
        if (this.inFlight.has(queryKey) || typeof queryFn !== 'function') return;
        try {
            const data = await queryFn();
            const oldData = this.getQueryData(queryKey);
            if (JSON.stringify(data) !== JSON.stringify(oldData)) {
                this.setQueryData(queryKey, data);
                if (typeof onBackgroundUpdate === 'function') {
                    try { onBackgroundUpdate(data); } catch (cbErr) { console.error(cbErr); }
                }
            }
        } catch (e) {
            console.warn(`[QueryClient] Background revalidate error for ${queryKey}:`, e);
        }
    }

    subscribe(queryKey, callback) {
        if (!this.subscribers.has(queryKey)) {
            this.subscribers.set(queryKey, new Set());
        }
        this.subscribers.get(queryKey).add(callback);
        return () => this.subscribers.get(queryKey)?.delete(callback);
    }

    notify(queryKey, data) {
        const listeners = this.subscribers.get(queryKey);
        if (listeners) {
            listeners.forEach(cb => {
                try { cb(data); } catch (e) { console.error(e); }
            });
        }
    }
}

window.queryClient = new QueryClient();
