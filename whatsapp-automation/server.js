import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import express from 'express';
import cors from 'cors';
import {
    initWhatsApp,
    getWhatsAppStatus,
    sendRobustMessage,
    formatToChatId,
    setIncomingMessageHandler
} from './wa-client.js';
import {
    handleIncomingMessage,
    markHumanTakeover
} from './ai-engine.js';
import {
    getSettings,
    updateSettings,
    getLogs,
    getAllHumanPauses
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Wire incoming WhatsApp messages & human-reply auto-pause
setIncomingMessageHandler({
    onMessage: async (msg) => {
        try {
            const result = await handleIncomingMessage({
                chatId: msg.chatId,
                phone: msg.phone,
                body: msg.body,
                pushName: msg.pushName,
                dryRun: false
            });

            if (result?.handled && result?.reply) {
                await sendRobustMessage(msg.chatId, result.reply);
            }
        } catch (err) {
            console.error('[server] Error handling incoming message:', err?.message || err);
        }
    },
    onHumanReply: (chatId) => {
        try {
            markHumanTakeover(chatId);
        } catch (err) {
            console.error('[server] Error marking human takeover:', err?.message || err);
        }
    }
});

app.get('/api/status', (_req, res) => {
    const wa = getWhatsAppStatus();
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());

    res.json({
        ok: true,
        whatsapp: {
            ...wa,
            state: wa.status,
            error: wa.lastError
        },
        geminiConfigured,
        uptimeSeconds: Math.floor(process.uptime())
    });
});

app.get('/api/settings', (_req, res) => {
    res.json(getSettings());
});

app.post('/api/settings', (req, res) => {
    try {
        const body = req.body || {};
        const patch = {};

        if (typeof body.enabled === 'boolean') {
            patch.enabled = body.enabled;
        }
        if (body.cooldownMinutes !== undefined) {
            const mins = Number(body.cooldownMinutes);
            if (!Number.isFinite(mins) || mins < 1 || mins > 1440) {
                return res.status(400).json({ error: 'cooldownMinutes must be between 1 and 1440' });
            }
            patch.cooldownMinutes = Math.round(mins);
        }
        if (Array.isArray(body.excludedNumbers)) {
            patch.excludedNumbers = body.excludedNumbers;
        }
        if (typeof body.customInstructions === 'string') {
            patch.customInstructions = body.customInstructions;
        }

        const updated = updateSettings(patch);
        return res.json(updated);
    } catch (err) {
        return res.status(500).json({ error: err?.message || 'Failed to update settings' });
    }
});

app.get('/api/logs', (req, res) => {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    res.json({
        logs: getLogs(limit),
        humanPauses: getAllHumanPauses()
    });
});

app.post('/api/test', async (req, res) => {
    try {
        const { phone = '9999999999', message = '', pushName = 'Test Customer' } = req.body || {};
        if (!String(message).trim()) {
            return res.status(400).json({ error: 'message is required' });
        }

        const chatId = formatToChatId(phone) || '919999999999@c.us';
        const result = await handleIncomingMessage({
            chatId,
            phone: String(phone),
            body: String(message),
            pushName: String(pushName),
            dryRun: true
        });

        return res.json({
            ok: true,
            replied: Boolean(result?.handled && result?.reply),
            ...result
        });
    } catch (err) {
        return res.status(500).json({ error: err?.message || 'Test simulation failed' });
    }
});

export function startServer(port = Number(process.env.PORT) || 8090, host = process.env.HOST || '0.0.0.0') {
    if (process.env.SKIP_WA_INIT !== '1') {
        initWhatsApp();
    } else {
        console.log('[server] SKIP_WA_INIT=1 — skipping WhatsApp browser initialization');
    }

    return app.listen(port, host, () => {
        console.log(`[server] Milkman WhatsApp AI Control Panel listening at http://${host === '0.0.0.0' ? '127.0.0.1' : host}:${port}`);
    });
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
    startServer();
}
