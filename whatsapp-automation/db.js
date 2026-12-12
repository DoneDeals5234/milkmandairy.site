import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@libsql/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load local whatsapp-automation/.env first, then fall back read-only to ../.env
const localEnvPath = path.join(__dirname, '.env');
const parentEnvPath = path.resolve(__dirname, '../.env');

if (fs.existsSync(localEnvPath)) {
    dotenv.config({ path: localEnvPath });
}
if (fs.existsSync(parentEnvPath)) {
    dotenv.config({ path: parentEnvPath, override: false });
}

const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const MAX_LOGS = 100;

const DEFAULT_STATE = {
    settings: {
        enabled: true,
        cooldownMinutes: 30,
        excludedNumbers: [],
        customInstructions: ''
    },
    logs: [],
    humanPausedUntil: {}
};

let dbClient = null;
let dbInitAttempted = false;

/**
 * Returns a cached @libsql/client instance, or null if TURSO_DATABASE_URL is not configured.
 */
export function getDbClient() {
    if (dbClient) return dbClient;
    if (dbInitAttempted) return null;
    dbInitAttempted = true;

    const url = (process.env.TURSO_DATABASE_URL || '').trim();
    const authToken = (process.env.TURSO_AUTH_TOKEN || '').trim();

    if (!url) {
        return null;
    }

    dbClient = createClient({
        url,
        authToken: authToken || undefined
    });
    return dbClient;
}

/**
 * Normalizes any phone / WhatsApp JID string to a 10-digit Indian mobile number when possible.
 */
export function normalizePhone10(input) {
    if (!input) return '';
    const withoutDomain = String(input).split('@')[0];
    const digits = withoutDomain.replace(/\D/g, '');
    if (digits.length >= 10) {
        return digits.slice(-10);
    }
    return digits;
}

/**
 * Computes current IST date/time values matching Milkman Dairy's 11:00 PM IST cut-off logic.
 */
export function getISTDateInfo(now = new Date()) {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(now.getTime() + istOffsetMs);
    const currentHour = istDate.getUTCHours();
    const todayStr = istDate.toISOString().split('T')[0];
    const tomorrow = new Date(istDate.getTime() + 24 * 60 * 60 * 1000);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    return {
        istDate,
        currentHour,
        todayStr,
        tomorrowStr,
        isAfterCutoff: currentHour >= 23
    };
}

/**
 * Parses quantity strings ("half", "500ml", "1.5L", "1L + 500ml") into numeric liters.
 */
function parseQuantityToLiters(qtyStr) {
    if (typeof qtyStr === 'number' && !Number.isNaN(qtyStr) && qtyStr > 0) {
        return Math.round(qtyStr * 1000) / 1000;
    }
    const raw = String(qtyStr || '1').trim().toLowerCase();
    if (!raw) return 1.0;

    if (raw.includes('+')) {
        const sum = raw.split('+').reduce((acc, part) => acc + parseQuantityToLiters(part), 0);
        return sum > 0 ? Math.round(sum * 1000) / 1000 : 1.0;
    }
    if (raw.includes('half') || raw.includes('aadha')) return 0.5;
    if (raw.includes('quarter')) return 0.25;

    const numMatch = raw.match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return 1.0;
    const num = parseFloat(numMatch[1]);
    if (raw.includes('ml')) {
        return Math.round((num / 1000) * 1000) / 1000;
    }
    return Math.round(num * 1000) / 1000;
}

function phoneLookupVariants(phone10) {
    const clean = normalizePhone10(phone10);
    if (!clean) return [];
    return [clean, `+91${clean}`, `91${clean}`, `0${clean}`];
}

/**
 * Fetches customer profile, active subscriptions (with computed due/liters/pause state),
 * recent orders, and active product catalog for a 10-digit phone number.
 */
export async function findCustomerContextByPhone(phoneInput) {
    const phone10 = normalizePhone10(phoneInput);
    const db = getDbClient();

    const emptyContext = {
        dbAvailable: Boolean(db),
        found: false,
        phone10,
        user: null,
        subscriptions: [],
        recentOrders: [],
        products: []
    };

    if (!db) {
        return emptyContext;
    }

    try {
        // Always fetch product catalog so AI/rules can answer rate queries even for new leads
        const productsRes = await db.execute(
            'SELECT id, name, category_id, price, quantity, description FROM products'
        );
        const products = (productsRes.rows || []).map((p) => ({
            id: p.id,
            name: p.name,
            category_id: p.category_id || null,
            price: Number(p.price || 0),
            quantity: p.quantity || '',
            description: p.description || ''
        }));

        const variants = phoneLookupVariants(phone10);
        if (variants.length === 0) {
            return { ...emptyContext, products };
        }

        const placeholders = variants.map(() => '?').join(', ');
        const userRes = await db.execute({
            sql: `SELECT id, name, phoneNumber, deliveryArea, houseNo, landmark FROM user WHERE phoneNumber IN (${placeholders}) LIMIT 1`,
            args: variants
        });

        if (!userRes.rows || userRes.rows.length === 0) {
            return { ...emptyContext, products };
        }

        const userRow = userRes.rows[0];
        const user = {
            id: userRow.id,
            name: userRow.name || 'Customer',
            phoneNumber: userRow.phoneNumber || phone10,
            deliveryArea: userRow.deliveryArea || '',
            houseNo: userRow.houseNo || '',
            landmark: userRow.landmark || ''
        };

        const { tomorrowStr } = getISTDateInfo();

        const [subsRes, ordersRes] = await Promise.all([
            db.execute({
                sql: `SELECT * FROM user_subscriptions WHERE userId = ? AND status = 'ACTIVE' ORDER BY createdAt DESC`,
                args: [user.id]
            }),
            db.execute({
                sql: `SELECT id, orderType, status, paymentMode, paymentStatus, totalAmount, createdAt FROM "order" WHERE userId = ? ORDER BY createdAt DESC LIMIT 5`,
                args: [user.id]
            })
        ]);

        const subRows = subsRes.rows || [];
        let subscriptions = [];

        if (subRows.length > 0) {
            const subIds = subRows.map((s) => s.id);
            const subPlaceholders = subIds.map(() => '?').join(', ');

            const [delRes, payRes] = await Promise.all([
                db.execute({
                    sql: `SELECT subscriptionId, deliveryDate, status, quantityDelivered, litersDelivered, rateApplied, dayAmount FROM subscription_deliveries WHERE subscriptionId IN (${subPlaceholders})`,
                    args: subIds
                }),
                db.execute({
                    sql: `SELECT subscriptionId, amount FROM regular_bill_payments WHERE subscriptionId IN (${subPlaceholders}) AND status = 'SUCCESS'`,
                    args: subIds
                })
            ]);

            const deliveriesBySub = new Map();
            for (const d of delRes.rows || []) {
                if (!deliveriesBySub.has(d.subscriptionId)) {
                    deliveriesBySub.set(d.subscriptionId, []);
                }
                deliveriesBySub.get(d.subscriptionId).push(d);
            }

            const paidBySub = new Map();
            for (const p of payRes.rows || []) {
                const prev = paidBySub.get(p.subscriptionId) || 0;
                paidBySub.set(p.subscriptionId, prev + Number(p.amount || 0));
            }

            subscriptions = subRows.map((sub) => {
                const billingMode = sub.billingMode || 'PREPAID_CYCLE';
                const rate = Number(sub.ratePerUnit || 56);
                const rawDeliveries = deliveriesBySub.get(sub.id) || [];

                let deliveredDays = 0;
                let totalLiters = 0;
                let computedBilled = 0;

                for (const d of rawDeliveries) {
                    if (String(d.status).toUpperCase() === 'DELIVERED') {
                        deliveredDays += 1;
                        const qtyStr = d.quantityDelivered || sub.dailyQuantity || '1L';
                        const liters =
                            d.litersDelivered !== null && d.litersDelivered !== undefined
                                ? Number(d.litersDelivered)
                                : parseQuantityToLiters(qtyStr);
                        const appliedRate =
                            d.rateApplied !== null && d.rateApplied !== undefined
                                ? Number(d.rateApplied)
                                : rate;
                        const dayAmt =
                            d.dayAmount !== null && d.dayAmount !== undefined
                                ? Number(d.dayAmount)
                                : Math.round(liters * appliedRate * 100) / 100;

                        totalLiters += liters;
                        computedBilled += dayAmt;
                    }
                }

                totalLiters = Math.round(totalLiters * 100) / 100;
                computedBilled = Math.round(computedBilled * 100) / 100;

                const totalBilled =
                    billingMode === 'REGULAR_RUNNING'
                        ? computedBilled
                        : Number(sub.totalAmount || 0);
                const paidFromLedger = paidBySub.get(sub.id) || 0;
                const totalPaid =
                    Math.round(Math.max(Number(sub.totalPaidAmount || 0), paidFromLedger) * 100) / 100;
                const pendingDue = Math.max(0, Math.round((totalBilled - totalPaid) * 100) / 100);

                const tomorrowDelivery = rawDeliveries.find((d) => d.deliveryDate === tomorrowStr);
                const nextDayPaused =
                    (tomorrowDelivery && tomorrowDelivery.status === 'SKIPPED_BY_USER') ||
                    Boolean(sub.nextDayPaused);

                return {
                    id: sub.id,
                    planId: sub.planId,
                    planName: sub.planName,
                    billingMode,
                    dailyQuantity: sub.dailyQuantity,
                    ratePerUnit: rate,
                    totalDays: Number(sub.totalDays || 30),
                    startDate: sub.startDate,
                    endDate: sub.endDate,
                    status: sub.status,
                    deliveredDays,
                    totalLiters,
                    totalBilled,
                    totalPaid,
                    pendingDue,
                    nextDayPaused,
                    tomorrowDate: tomorrowStr
                };
            });
        }

        const recentOrders = (ordersRes.rows || []).map((o) => ({
            id: o.id,
            orderType: o.orderType,
            status: o.status,
            paymentMode: o.paymentMode,
            paymentStatus: o.paymentStatus,
            totalAmount: Number(o.totalAmount || 0),
            createdAt: o.createdAt
        }));

        return {
            dbAvailable: true,
            found: true,
            phone10,
            user,
            subscriptions,
            recentOrders,
            products
        };
    } catch (err) {
        console.error('[db.js] findCustomerContextByPhone error:', err.message);
        return { ...emptyContext, error: err.message };
    }
}

/**
 * Pauses or resumes tomorrow's milk delivery for a customer by 10-digit phone.
 * Enforces Milkman Dairy's 11:00 PM IST cut-off rule.
 */
export async function toggleTomorrowMilkByPhone(phoneInput, action) {
    const normalizedAction = action === 'pause' ? 'pause' : action === 'resume' ? 'resume' : null;
    if (!normalizedAction) {
        return { ok: false, reason: 'invalid_action', message: 'Invalid action. Use pause or resume.' };
    }

    const db = getDbClient();
    if (!db) {
        return {
            ok: false,
            reason: 'db_unavailable',
            message: 'Database connection is not configured right now.'
        };
    }

    const { isAfterCutoff, tomorrowStr } = getISTDateInfo();
    if (isAfterCutoff) {
        return {
            ok: false,
            cutoffPassed: true,
            reason: 'cutoff_passed',
            tomorrowDate: tomorrowStr,
            message: 'Cut-off time (11:00 PM) ho chuka hai! Kal ki delivery route lock ho chuki hai.'
        };
    }

    const phone10 = normalizePhone10(phoneInput);
    const variants = phoneLookupVariants(phone10);
    if (variants.length === 0) {
        return { ok: false, reason: 'invalid_phone', message: 'Valid phone number nahi mila.' };
    }

    try {
        const placeholders = variants.map(() => '?').join(', ');
        const userRes = await db.execute({
            sql: `SELECT id, name, phoneNumber FROM user WHERE phoneNumber IN (${placeholders}) LIMIT 1`,
            args: variants
        });

        if (!userRes.rows || userRes.rows.length === 0) {
            return {
                ok: false,
                reason: 'customer_not_found',
                message: 'Aapka registered Milkman account is number par nahi mila.'
            };
        }

        const user = userRes.rows[0];
        const subsRes = await db.execute({
            sql: `SELECT id, planName, dailyQuantity FROM user_subscriptions WHERE userId = ? AND status = 'ACTIVE'`,
            args: [user.id]
        });

        if (!subsRes.rows || subsRes.rows.length === 0) {
            return {
                ok: false,
                reason: 'no_active_subscription',
                message: 'Aapke account par koi active daily milk subscription nahi hai.'
            };
        }

        const shouldPause = normalizedAction === 'pause';
        const nowMs = Date.now();

        for (const sub of subsRes.rows) {
            await db.execute({
                sql: 'UPDATE user_subscriptions SET nextDayPaused = ? WHERE id = ?',
                args: [shouldPause ? 1 : 0, sub.id]
            });

            const existRes = await db.execute({
                sql: 'SELECT id FROM subscription_deliveries WHERE subscriptionId = ? AND deliveryDate = ?',
                args: [sub.id, tomorrowStr]
            });

            if (shouldPause) {
                if (existRes.rows && existRes.rows.length > 0) {
                    await db.execute({
                        sql: "UPDATE subscription_deliveries SET status = 'SKIPPED_BY_USER', markedBy = 'USER', markedAt = ? WHERE id = ?",
                        args: [nowMs, existRes.rows[0].id]
                    });
                } else {
                    const newId = 'del_' + Math.random().toString(36).substring(2, 9);
                    await db.execute({
                        sql: "INSERT INTO subscription_deliveries (id, subscriptionId, userId, deliveryDate, status, markedBy, markedAt) VALUES (?, ?, ?, ?, 'SKIPPED_BY_USER', 'USER', ?)",
                        args: [newId, sub.id, user.id, tomorrowStr, nowMs]
                    });
                }
            } else if (existRes.rows && existRes.rows.length > 0) {
                await db.execute({
                    sql: 'DELETE FROM subscription_deliveries WHERE id = ?',
                    args: [existRes.rows[0].id]
                });
            }
        }

        const primarySub = subsRes.rows[0];
        return {
            ok: true,
            action: normalizedAction,
            nextDayPaused: shouldPause,
            tomorrowDate: tomorrowStr,
            customerName: user.name || 'Subscriber',
            planName: primarySub.planName || 'Daily Milk Subscription',
            dailyQuantity: primarySub.dailyQuantity || '',
            updatedCount: subsRes.rows.length,
            message: shouldPause
                ? `Kal (${tomorrowStr}) ki milk delivery pause kar di gayi hai.`
                : `Kal (${tomorrowStr}) ki milk delivery resume kar di gayi hai.`
        };
    } catch (err) {
        console.error('[db.js] toggleTomorrowMilkByPhone error:', err.message);
        return {
            ok: false,
            reason: 'db_error',
            message: 'Delivery preference update karne me error aaya.'
        };
    }
}

// ============================================================================
// Local JSON State Persistence (whatsapp-automation/data/state.json)
// ============================================================================

function ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
    }
}

function readState() {
    ensureDataDir();
    if (!fs.existsSync(STATE_FILE)) {
        const initial = structuredClone(DEFAULT_STATE);
        fs.writeFileSync(STATE_FILE, JSON.stringify(initial, null, 2), 'utf8');
        return initial;
    }

    try {
        const raw = fs.readFileSync(STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw);
        return {
            settings: {
                ...DEFAULT_STATE.settings,
                ...(parsed.settings || {}),
                excludedNumbers: Array.isArray(parsed.settings?.excludedNumbers)
                    ? parsed.settings.excludedNumbers
                    : []
            },
            logs: Array.isArray(parsed.logs) ? parsed.logs.slice(0, MAX_LOGS) : [],
            humanPausedUntil:
                parsed.humanPausedUntil && typeof parsed.humanPausedUntil === 'object'
                    ? parsed.humanPausedUntil
                    : {}
        };
    } catch {
        return structuredClone(DEFAULT_STATE);
    }
}

function writeState(state) {
    ensureDataDir();
    const safeState = {
        settings: {
            ...DEFAULT_STATE.settings,
            ...(state.settings || {})
        },
        logs: Array.isArray(state.logs) ? state.logs.slice(0, MAX_LOGS) : [],
        humanPausedUntil: state.humanPausedUntil || {}
    };
    fs.writeFileSync(STATE_FILE, JSON.stringify(safeState, null, 2), 'utf8');
    return safeState;
}

export function getSettings() {
    return readState().settings;
}

export function updateSettings(partial = {}) {
    const state = readState();
    const next = { ...state.settings };

    if (typeof partial.enabled === 'boolean') {
        next.enabled = partial.enabled;
    }
    if (partial.cooldownMinutes !== undefined) {
        const mins = Number(partial.cooldownMinutes);
        if (!Number.isNaN(mins) && mins >= 0 && mins <= 1440) {
            next.cooldownMinutes = Math.round(mins);
        }
    }
    if (Array.isArray(partial.excludedNumbers)) {
        next.excludedNumbers = [
            ...new Set(
                partial.excludedNumbers
                    .map((n) => normalizePhone10(n))
                    .filter(Boolean)
            )
        ];
    }
    if (typeof partial.customInstructions === 'string') {
        next.customInstructions = partial.customInstructions.slice(0, 2000);
    }

    state.settings = next;
    writeState(state);
    return next;
}

export function getLogs(limit = MAX_LOGS) {
    const state = readState();
    const n = Math.max(1, Math.min(MAX_LOGS, Number(limit) || MAX_LOGS));
    return state.logs.slice(0, n);
}

export function appendLog(entry) {
    const state = readState();
    const record = {
        id: 'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        timestamp: new Date().toISOString(),
        ...entry
    };
    state.logs = [record, ...state.logs].slice(0, MAX_LOGS);
    writeState(state);
    return record;
}

export function getHumanPausedUntil(chatIdOrPhone) {
    const state = readState();
    const now = Date.now();
    const keys = [chatIdOrPhone, normalizePhone10(chatIdOrPhone)].filter(Boolean);
    let maxTs = 0;

    for (const k of keys) {
        const ts = Number(state.humanPausedUntil[k] || 0);
        if (ts > now && ts > maxTs) {
            maxTs = ts;
        }
    }
    return maxTs;
}

export function setHumanPausedUntil(chatIdOrPhone, timestampMs) {
    const state = readState();
    const keys = [chatIdOrPhone, normalizePhone10(chatIdOrPhone)].filter(Boolean);
    for (const k of keys) {
        state.humanPausedUntil[k] = timestampMs;
    }
    // Prune expired entries to keep state.json compact
    const now = Date.now();
    for (const [k, v] of Object.entries(state.humanPausedUntil)) {
        if (Number(v) <= now) {
            delete state.humanPausedUntil[k];
        }
    }
    writeState(state);
    return timestampMs;
}

export function clearHumanPausedUntil(chatIdOrPhone) {
    const state = readState();
    const keys = [chatIdOrPhone, normalizePhone10(chatIdOrPhone)].filter(Boolean);
    for (const k of keys) {
        delete state.humanPausedUntil[k];
    }
    writeState(state);
}

export function getAllHumanPauses() {
    const state = readState();
    const now = Date.now();
    const active = {};
    for (const [k, v] of Object.entries(state.humanPausedUntil)) {
        if (Number(v) > now) {
            active[k] = Number(v);
        }
    }
    return active;
}
