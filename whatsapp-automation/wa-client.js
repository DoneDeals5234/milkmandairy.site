import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcodeTerminal from 'qrcode-terminal';

let QRCode = null;
try {
    QRCode = (await import('qrcode')).default;
} catch (_) {
    // Optional dependency if not installed yet; QR string is still tracked
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const AUTH_DATA_PATH = path.join(__dirname, '.wwebjs_auth');

// Auto-detect system Google Chrome / Chromium on Linux or Windows
const candidateChromePaths = process.platform === 'win32'
    ? [
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe')
    ]
    : [
        '/usr/bin/google-chrome-stable',
        '/usr/bin/google-chrome',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium'
    ];

const systemChromePath = candidateChromePaths.find((p) => p && fs.existsSync(p));

const puppeteerConfig = {
    headless: true,
    args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--disable-gpu'
    ]
};

if (systemChromePath) {
    console.log('Using system Chrome at:', systemChromePath);
    puppeteerConfig.executablePath = systemChromePath;
}

const client = new Client({
    authStrategy: new LocalAuth({ dataPath: AUTH_DATA_PATH }),
    puppeteer: puppeteerConfig
});

// Connection & QR state
const waState = {
    status: 'idle', // idle | initializing | qr | ready | auth_failure | disconnected | skipped
    ready: false,
    qr: null,
    qrDataUrl: null,
    lastError: null,
    connectedAt: null,
    phone: null
};

// Bounded tracking for bot-sent messages so message_create doesn't trigger human-takeover on our own replies
const MAX_BOT_IDS = 500;
const sentByBotIds = new Map(); // msgId -> timestamp
const pendingBotSends = new Map(); // `${chatId}::${text}` -> expiresAt

function recordBotMessageId(msgId) {
    if (!msgId) return;
    sentByBotIds.set(msgId, Date.now());
    if (sentByBotIds.size > MAX_BOT_IDS) {
        const oldestKey = sentByBotIds.keys().next().value;
        if (oldestKey !== undefined) {
            sentByBotIds.delete(oldestKey);
        }
    }
}

function recordPendingBotSend(chatId, text) {
    const now = Date.now();
    for (const [key, expiresAt] of pendingBotSends.entries()) {
        if (expiresAt <= now) pendingBotSends.delete(key);
    }
    const key = `${chatId}::${String(text || '').trim()}`;
    pendingBotSends.set(key, now + 15000);
}

function consumePendingBotSend(chatId, text) {
    const key = `${chatId}::${String(text || '').trim()}`;
    const expiresAt = pendingBotSends.get(key);
    if (expiresAt && expiresAt > Date.now()) {
        pendingBotSends.delete(key);
        return true;
    }
    return false;
}

let incomingMessageHandler = null;
let humanReplyHandler = null;
let initialized = false;

/**
 * Register handler(s) for incoming customer messages and human-takeover detection.
 * Supports:
 *   setIncomingMessageHandler(fn)
 *   setIncomingMessageHandler(fn, onHumanReplyFn)
 *   setIncomingMessageHandler({ onMessage, onHumanReply })
 */
export const setIncomingMessageHandler = (handlerOrObj, maybeOnHumanReply) => {
    if (typeof handlerOrObj === 'function') {
        incomingMessageHandler = handlerOrObj;
        if (typeof maybeOnHumanReply === 'function') {
            humanReplyHandler = maybeOnHumanReply;
        }
    } else if (handlerOrObj && typeof handlerOrObj === 'object') {
        if (typeof handlerOrObj.onMessage === 'function') {
            incomingMessageHandler = handlerOrObj.onMessage;
        }
        if (typeof handlerOrObj.onHumanReply === 'function') {
            humanReplyHandler = handlerOrObj.onHumanReply;
        }
    }
};

export const formatToChatId = (phoneNumber) => {
    if (!phoneNumber) return null;
    const raw = String(phoneNumber).trim();
    if (raw.includes('@')) return raw;
    let cleanNumber = raw.replace(/\D/g, '');
    if (!cleanNumber) return null;
    if (cleanNumber.length === 10) {
        cleanNumber = '91' + cleanNumber;
    }
    return `${cleanNumber}@c.us`;
};

async function applyLidBypass() {
    if (!client.pupPage) return;
    await client.pupPage.evaluate(() => {
        try {
            if (window.injectToFunction) {
                window.injectToFunction(
                    { module: 'WAWebLid1X1MigrationGating', function: 'Lid1X1MigrationUtils.isLidMigrated' },
                    () => false
                );
            }
        } catch (_) {}
        try {
            const gating = window.require('WAWebLid1X1MigrationGating');
            if (gating?.Lid1X1MigrationUtils) {
                gating.Lid1X1MigrationUtils.isLidMigrated = () => false;
            }
        } catch (_) {}
    });
}

// QR Code event
client.on('qr', async (qr) => {
    waState.status = 'qr';
    waState.ready = false;
    waState.qr = qr;
    waState.lastError = null;

    if (QRCode) {
        try {
            waState.qrDataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 1 });
        } catch (_) {
            waState.qrDataUrl = null;
        }
    }

    console.log('\n=========================================');
    console.log('📲 SCAN THIS QR CODE WITH YOUR WHATSAPP');
    console.log('=========================================\n');
    qrcodeTerminal.generate(qr, { small: true });
});

// Ready event
client.on('ready', async () => {
    console.log('✅ WhatsApp Automation Client is Ready!');
    waState.status = 'ready';
    waState.ready = true;
    waState.qr = null;
    waState.qrDataUrl = null;
    waState.lastError = null;
    waState.connectedAt = new Date().toISOString();
    waState.phone = client.info?.wid?.user || null;

    try {
        await applyLidBypass();
        console.log('✅ WhatsApp LID migration bypass applied');
    } catch (e) {
        console.warn('LID bypass warning (non-fatal):', e.message);
    }
});

// Auth failure event
client.on('auth_failure', (msg) => {
    console.error('❌ WhatsApp Authentication Failed:', msg);
    waState.status = 'auth_failure';
    waState.ready = false;
    waState.lastError = String(msg || 'Authentication failed');
});

// Disconnected event
client.on('disconnected', (reason) => {
    console.warn('⚠️ WhatsApp Client Disconnected:', reason);
    waState.status = 'disconnected';
    waState.ready = false;
    waState.qr = null;
    waState.qrDataUrl = null;
    waState.lastError = String(reason || 'Disconnected');
});

// Incoming customer messages
client.on('message', async (msg) => {
    try {
        if (!msg || msg.fromMe) return;
        const chatId = msg.from;
        if (!chatId) return;

        // Ignore groups & status broadcasts
        const isGroup = chatId.endsWith('@g.us');
        if (isGroup || chatId === 'status@broadcast' || msg.to === 'status@broadcast') {
            return;
        }

        // Ignore protocol / empty messages
        const ignoredTypes = ['e2e_notification', 'notification_template', 'protocol', 'gp2', 'call_log'];
        if (msg.type && ignoredTypes.includes(msg.type)) return;

        const body = (msg.body || '').trim();
        if (!body) return;

        let contact = null;
        try {
            contact = await msg.getContact();
        } catch (_) {}

        const rawDigits = String(contact?.number || chatId.split('@')[0] || '').replace(/\D/g, '');
        const phone = rawDigits.length > 10 && rawDigits.startsWith('91')
            ? rawDigits.slice(-10)
            : rawDigits;
        const pushName = contact?.pushname || contact?.name || msg._data?.notifyName || '';

        if (typeof incomingMessageHandler === 'function') {
            await incomingMessageHandler({
                chatId,
                phone,
                body,
                isGroup: false,
                pushName,
                timestamp: msg.timestamp || Math.floor(Date.now() / 1000),
                replyFn: async (text) => sendRobustMessage(chatId, text)
            });
        }
    } catch (err) {
        console.error('❌ Error processing incoming WhatsApp message:', err.message);
    }
});

// Detect manual human replies from the owner's WhatsApp so AI auto-pauses
client.on('message_create', (msg) => {
    try {
        if (!msg || !msg.fromMe) return;
        const chatId = msg.to || msg.from;
        if (!chatId) return;
        if (chatId.endsWith('@g.us') || chatId === 'status@broadcast' || msg.from === 'status@broadcast') {
            return;
        }

        const msgId = msg.id?._serialized || msg.id?.id || null;
        if (msgId && sentByBotIds.has(msgId)) {
            return;
        }

        if (consumePendingBotSend(chatId, msg.body)) {
            if (msgId) recordBotMessageId(msgId);
            return;
        }

        // Ignore empty/protocol self-events
        const body = (msg.body || '').trim();
        if (!body) return;

        if (typeof humanReplyHandler === 'function') {
            humanReplyHandler(chatId);
        }
    } catch (err) {
        console.error('❌ Error in message_create human-takeover check:', err.message);
    }
});

export const initWhatsApp = () => {
    if (process.env.SKIP_WA_INIT === '1') {
        waState.status = 'skipped';
        console.log('⏭️ SKIP_WA_INIT=1 set — skipping WhatsApp browser launch.');
        return;
    }
    if (initialized) return;
    initialized = true;
    waState.status = 'initializing';
    console.log('Starting WhatsApp Automation Engine...');
    try {
        client.initialize().catch((err) => {
            waState.status = 'disconnected';
            waState.lastError = err.message;
            console.warn('⚠️ WhatsApp notice (non-fatal, continuing web server):', err.message);
        });
    } catch (e) {
        waState.status = 'disconnected';
        waState.lastError = e.message;
        console.warn('⚠️ WhatsApp start error (non-fatal, continuing web server):', e.message);
    }
};

export const getWhatsAppStatus = () => ({
    status: waState.status,
    ready: waState.ready,
    qr: waState.qr,
    qrDataUrl: waState.qrDataUrl,
    lastError: waState.lastError,
    connectedAt: waState.connectedAt,
    phone: waState.phone
});

export async function sendRobustMessage(chatId, messageText) {
    if (!waState.ready) {
        console.warn('⚠️ WhatsApp client not ready yet. Skipping message send.');
        return false;
    }

    const text = String(messageText || '').trim();
    if (!chatId || !text) return false;

    try {
        await applyLidBypass().catch(() => {});

        let targetId = chatId;
        if (chatId.endsWith('@c.us')) {
            const cleanNumber = chatId.replace('@c.us', '');
            try {
                const numberId = await client.getNumberId(cleanNumber);
                if (numberId && numberId._serialized) {
                    targetId = numberId._serialized;
                }
            } catch (_) {
                // Keep default targetId
            }
        }

        recordPendingBotSend(targetId, text);
        if (targetId !== chatId) {
            recordPendingBotSend(chatId, text);
        }

        let sentMsg = null;
        try {
            sentMsg = await client.sendMessage(targetId, text);
        } catch (err) {
            if (err.message && err.message.includes('No LID')) {
                console.warn('Handling No LID error via direct WWebJS evaluation...');
                const rawSentId = await client.pupPage.evaluate(async (tid, msgText) => {
                    const wid = window.require('WAWebWidFactory').createWid(tid);
                    let chat = window.require('WAWebCollections').Chat.get(wid);
                    if (!chat) {
                        try {
                            const findAction = window.require('WAWebFindChatAction');
                            const res = await findAction.findOrCreateLatestChat(wid);
                            chat = res?.chat;
                        } catch (_) {
                            chat = await window.require('WAWebCollections').Chat.find(wid);
                        }
                    }
                    if (chat) {
                        const res = await window.WWebJS.sendMessage(chat, msgText);
                        return res?.id?._serialized || null;
                    }
                    throw new Error('Could not initialize chat for ' + tid);
                }, targetId, text);
                if (rawSentId) recordBotMessageId(rawSentId);
            } else {
                throw err;
            }
        }

        const sentId = sentMsg?.id?._serialized || sentMsg?.id?.id;
        if (sentId) {
            recordBotMessageId(sentId);
        }

        console.log(`✅ WhatsApp message sent to ${chatId}`);
        return true;
    } catch (error) {
        console.error('❌ Failed to send WhatsApp message to', chatId, error.message);
        return false;
    }
}
