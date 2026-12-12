import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

process.env.SKIP_WA_INIT = '1';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BRAIN_DIR =
    process.env.SCREENSHOT_DIR ||
    'C:\\Users\\pv173\\.gemini\\antigravity\\brain\\827dfb3b-d86b-4317-b813-6311731b2caa';
const STATE_FILE = path.join(__dirname, 'data', 'state.json');

const { handleIncomingMessage, markHumanTakeover } = await import('./ai-engine.js');
const {
    getSettings,
    updateSettings,
    setHumanPausedUntil,
    clearHumanPausedUntil
} = await import('./db.js');
const { formatToChatId, getWhatsAppStatus } = await import('./wa-client.js');
const { startServer } = await import('./server.js');
const { default: puppeteer } = await import('puppeteer');

const originalStateExisted = fs.existsSync(STATE_FILE);
const originalStateRaw = originalStateExisted ? fs.readFileSync(STATE_FILE, 'utf8') : null;
const originalGeminiKey = process.env.GEMINI_API_KEY;
const originalFetch = globalThis.fetch;

const results = [];
async function runTest(name, fn) {
    try {
        await fn();
        results.push({ name, passed: true });
        console.log(`PASS: ${name}`);
    } catch (err) {
        results.push({ name, passed: false, error: err?.stack || err?.message || String(err) });
        console.error(`FAIL: ${name} -> ${err?.message || err}`);
    }
}

try {
    // 1. WA Client helpers & Group / Status ignore
    await runTest('wa-client helpers & Group/Status message ignore', async () => {
        assert.equal(formatToChatId('9876543210'), '919876543210@c.us');
        const waStatus = getWhatsAppStatus();
        assert.equal(typeof waStatus.ready, 'boolean');

        const groupRes = await handleIncomingMessage({
            chatId: '120363000000000000@g.us',
            phone: '9876500000',
            body: 'Milk rate?',
            dryRun: true
        });
        assert.equal(groupRes.handled, false);
        assert.equal(groupRes.reason, 'ignored_chat_type');

        const statusRes = await handleIncomingMessage({
            chatId: 'status@broadcast',
            phone: '9876500000',
            body: 'Status update',
            dryRun: true
        });
        assert.equal(statusRes.handled, false);
        assert.equal(statusRes.reason, 'ignored_chat_type');
    });

    // 2. Excluded numbers ignore
    await runTest('Excluded numbers ignore', async () => {
        const prev = getSettings();
        updateSettings({ enabled: true, excludedNumbers: ['9876500001'] });

        const res = await handleIncomingMessage({
            chatId: '919876500001@c.us',
            phone: '9876500001',
            body: 'Hello milkman',
            dryRun: true
        });
        assert.equal(res.handled, false);
        assert.equal(res.reason, 'excluded_number');

        updateSettings({ excludedNumbers: prev.excludedNumbers });
    });

    // 3. Human-takeover auto-pause + expiry
    await runTest('Human-takeover auto-pause (markHumanTakeover) + expiry', async () => {
        const testChatId = '919876500002@c.us';
        process.env.GEMINI_API_KEY = '';

        const prev = getSettings();
        updateSettings({ enabled: true, cooldownMinutes: 30, excludedNumbers: [] });

        const takeover = markHumanTakeover(testChatId);
        assert.ok(takeover && takeover.pausedUntil > Date.now());

        const pausedRes = await handleIncomingMessage({
            chatId: testChatId,
            phone: '9876500002',
            body: 'Bhaiya rate kya hai?',
            dryRun: true
        });
        assert.equal(pausedRes.handled, false);
        assert.equal(pausedRes.reason, 'human_takeover_paused');

        // Simulate expiry
        setHumanPausedUntil(testChatId, Date.now() - 5000);
        const resumedRes = await handleIncomingMessage({
            chatId: testChatId,
            phone: '9876500002',
            body: 'Bhaiya rate kya hai?',
            dryRun: true
        });
        assert.equal(resumedRes.handled, true);
        assert.equal(resumedRes.source, 'local_rules');

        clearHumanPausedUntil(testChatId);
        updateSettings(prev);
    });

    // 4. Local smart-rules fallback when GEMINI_API_KEY is absent
    await runTest('Local smart-rules fallback (rates, bill, pause/resume)', async () => {
        process.env.GEMINI_API_KEY = '';
        updateSettings({ enabled: true, excludedNumbers: [] });

        const rateRes = await handleIncomingMessage({
            chatId: '919876500003@c.us',
            phone: '9876500003',
            body: 'A2 cow milk rate kya hai?',
            dryRun: true
        });
        assert.equal(rateRes.handled, true);
        assert.equal(rateRes.source, 'local_rules');
        assert.match(rateRes.reply, /₹/);

        const billRes = await handleIncomingMessage({
            chatId: '919876500004@c.us',
            phone: '9876500004',
            body: 'Mera pending bill kitna hai?',
            dryRun: true
        });
        assert.equal(billRes.handled, true);
        assert.equal(billRes.source, 'local_rules');
        assert.ok(billRes.reply.length > 10);

        const pauseRes = await handleIncomingMessage({
            chatId: '919876500005@c.us',
            phone: '9876500005',
            body: 'Kal dudh band kardo',
            dryRun: true
        });
        assert.equal(pauseRes.handled, true);
        assert.equal(pauseRes.source, 'local_rules');
        assert.equal(pauseRes.intent, 'PAUSE_TOMORROW');
        assert.deepEqual(pauseRes.actionResult, { simulated: true, action: 'pause' });

        const resumeRes = await handleIncomingMessage({
            chatId: '919876500006@c.us',
            phone: '9876500006',
            body: 'Kal dudh chalu kardo',
            dryRun: true
        });
        assert.equal(resumeRes.handled, true);
        assert.equal(resumeRes.source, 'local_rules');
        assert.equal(resumeRes.intent, 'RESUME_TOMORROW');
        assert.deepEqual(resumeRes.actionResult, { simulated: true, action: 'resume' });
    });

    // 5. Mocked Gemini API JSON & plain-text response handling
    await runTest('Mocked Gemini API JSON and plain-text response handling', async () => {
        process.env.GEMINI_API_KEY = 'mock-gemini-key-123';

        // JSON response
        globalThis.fetch = async () => ({
            ok: true,
            status: 200,
            json: async () => ({
                candidates: [
                    {
                        content: {
                            parts: [
                                {
                                    text: JSON.stringify({
                                        reply: 'Namaste! Kal ki delivery pause kar di gayi hai.',
                                        intent: 'PAUSE_TOMORROW'
                                    })
                                }
                            ]
                        }
                    }
                ]
            })
        });

        const jsonRes = await handleIncomingMessage({
            chatId: '919876500007@c.us',
            phone: '9876500007',
            body: 'Please stop milk tomorrow',
            dryRun: true
        });
        assert.equal(jsonRes.handled, true);
        assert.equal(jsonRes.source, 'gemini');
        assert.equal(jsonRes.intent, 'PAUSE_TOMORROW');
        assert.equal(jsonRes.reply, 'Namaste! Kal ki delivery pause kar di gayi hai.');

        // Plain-text response
        globalThis.fetch = async () => ({
            ok: true,
            status: 200,
            json: async () => ({
                candidates: [
                    {
                        content: {
                            parts: [{ text: 'Fresh A2 Cow Milk is delivered at 6 AM daily.' }]
                        }
                    }
                ]
            })
        });

        const textRes = await handleIncomingMessage({
            chatId: '919876500008@c.us',
            phone: '9876500008',
            body: 'What time do you deliver?',
            dryRun: true
        });
        assert.equal(textRes.handled, true);
        assert.equal(textRes.source, 'gemini');
        assert.equal(textRes.intent, 'NONE');
        assert.equal(textRes.reply, 'Fresh A2 Cow Milk is delivered at 6 AM daily.');

        globalThis.fetch = originalFetch;
    });

    // 6. HTTP Server + Endpoints + Puppeteer UI Screenshots (1366x900 & 390x844)
    await runTest('HTTP server endpoints & Control Panel UI screenshots (1366x900 & 390x844)', async () => {
        process.env.GEMINI_API_KEY = '';
        globalThis.fetch = originalFetch;

        const server = startServer(0, '127.0.0.1');
        await new Promise((resolve) => server.once('listening', resolve));
        const { port } = server.address();
        const baseUrl = `http://127.0.0.1:${port}`;

        try {
            const statusRes = await originalFetch(`${baseUrl}/api/status`);
            assert.equal(statusRes.status, 200);
            const statusJson = await statusRes.json();
            assert.equal(statusJson.ok, true);
            assert.equal(typeof statusJson.geminiConfigured, 'boolean');
            assert.equal(statusJson.geminiConfigured, false);

            const settingsGet = await originalFetch(`${baseUrl}/api/settings`);
            assert.equal(settingsGet.status, 200);
            const settingsJson = await settingsGet.json();
            assert.equal(typeof settingsJson.enabled, 'boolean');

            const settingsPost = await originalFetch(`${baseUrl}/api/settings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cooldownMinutes: 25, customInstructions: 'Test shop note' })
            });
            assert.equal(settingsPost.status, 200);
            const updatedSettings = await settingsPost.json();
            assert.equal(updatedSettings.cooldownMinutes, 25);

            const testRes = await originalFetch(`${baseUrl}/api/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: '9876500009', message: 'Milk rate kya hai?' })
            });
            assert.equal(testRes.status, 200);
            const testJson = await testRes.json();
            assert.equal(testJson.ok, true);
            assert.equal(testJson.replied, true);

            const logsRes = await originalFetch(`${baseUrl}/api/logs`);
            assert.equal(logsRes.status, 200);
            const logsJson = await logsRes.json();
            assert.ok(Array.isArray(logsJson.logs));
            assert.ok(logsJson.logs.length > 0);

            fs.mkdirSync(BRAIN_DIR, { recursive: true });
            const desktopShot = path.join(BRAIN_DIR, 'control-panel-1366x900.png');
            const mobileShot = path.join(BRAIN_DIR, 'control-panel-390x844.png');

            const browser = await puppeteer.launch({
                headless: 'new',
                args: ['--no-sandbox', '--disable-setuid-sandbox']
            });
            try {
                const page = await browser.newPage();
                const pageErrors = [];
                const consoleErrors = [];
                const failedRequests = [];
                page.on('pageerror', (e) => pageErrors.push(e.message));
                page.on('response', (res) => {
                    if (res.status() >= 400) {
                        failedRequests.push(`${res.status()} ${res.url()}`);
                    }
                });
                page.on('console', (msg) => {
                    if (msg.type() === 'error') {
                        consoleErrors.push(msg.text());
                    }
                });

                await page.setViewport({ width: 1366, height: 900 });
                await page.goto(baseUrl, { waitUntil: 'networkidle0', timeout: 20000 });
                await page.waitForSelector('#simMsgInput', { timeout: 5000 });
                const desktopOverflow = await page.evaluate(
                    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
                );
                assert.equal(desktopOverflow, false, 'Desktop 1366x900 should have no horizontal overflow');
                await page.screenshot({ path: desktopShot, fullPage: true });
                console.log(`Screenshot: ${desktopShot} | WhatsApp AI Control Panel UI`);

                await page.setViewport({ width: 390, height: 844 });
                await new Promise((r) => setTimeout(r, 250));
                const mobileOverflow = await page.evaluate(
                    () => document.documentElement.scrollWidth > document.documentElement.clientWidth
                );
                assert.equal(mobileOverflow, false, 'Mobile 390x844 should have no horizontal overflow');
                await page.screenshot({ path: mobileShot, fullPage: true });
                console.log(`Screenshot: ${mobileShot} | WhatsApp AI Control Panel UI`);

                assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);
                assert.deepEqual(failedRequests, [], `Unexpected HTTP >=400 responses: ${failedRequests.join('; ')}`);
                assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
            } finally {
                await browser.close();
            }
        } finally {
            await new Promise((resolve) => server.close(resolve));
        }
    });
} finally {
    globalThis.fetch = originalFetch;
    if (originalGeminiKey === undefined) {
        delete process.env.GEMINI_API_KEY;
    } else {
        process.env.GEMINI_API_KEY = originalGeminiKey;
    }

    // Restore original state.json if it existed, or remove test artifacts
    if (originalStateExisted && originalStateRaw !== null) {
        fs.writeFileSync(STATE_FILE, originalStateRaw, 'utf8');
    } else if (fs.existsSync(STATE_FILE)) {
        fs.unlinkSync(STATE_FILE);
    }
}

const failed = results.filter((r) => !r.passed);
console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} passed`);
if (failed.length > 0) {
    process.exitCode = 1;
}
