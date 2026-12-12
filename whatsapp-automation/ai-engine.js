import {
    appendLog,
    findCustomerContextByPhone,
    getHumanPausedUntil,
    getISTDateInfo,
    getSettings,
    normalizePhone10,
    setHumanPausedUntil,
    toggleTomorrowMilkByPhone
} from './db.js';

const GEMINI_ENDPOINT =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const RATE_LIMIT_MS = 3000;
const MAX_HISTORY_TURNS = 6;
const GEMINI_TIMEOUT_MS = 12000;

// In-memory per-chat rate limit timestamps and short conversation history
const lastReplyAtByChat = new Map();
const conversationHistoryByChat = new Map();

function getChatKey(chatId, phone10) {
    return chatId || phone10 || 'unknown';
}

function getHistory(chatKey) {
    return conversationHistoryByChat.get(chatKey) || [];
}

function pushHistory(chatKey, userText, modelText) {
    const existing = conversationHistoryByChat.get(chatKey) || [];
    const updated = [
        ...existing,
        { role: 'user', text: userText },
        { role: 'model', text: modelText }
    ].slice(-(MAX_HISTORY_TURNS * 2));
    conversationHistoryByChat.set(chatKey, updated);
}

/**
 * Marks a chat as taken over by a human operator, pausing AI replies for `cooldownMinutes`.
 */
export function markHumanTakeover(chatId) {
    if (!chatId) return null;
    const settings = getSettings();
    const cooldownMinutes = Math.max(0, Number(settings.cooldownMinutes ?? 30));
    const pausedUntil = Date.now() + cooldownMinutes * 60 * 1000;

    setHumanPausedUntil(chatId, pausedUntil);
    appendLog({
        type: 'HUMAN_TAKEOVER',
        chatId,
        phone: normalizePhone10(chatId),
        pausedUntil,
        cooldownMinutes
    });

    return { chatId, pausedUntil, cooldownMinutes };
}

/**
 * Detects customer language/style: 'hi' (Devanagari), 'pa' (Gurmukhi), 'hinglish', or 'en'.
 */
function detectLanguage(text) {
    if (/[\u0900-\u097F]/.test(text)) return 'hi';
    if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';

    const lower = text.toLowerCase();
    const hinglishHints = [
        'kya', 'kal', 'dudh', 'doodh', 'band', 'chalu', 'khata', 'paisa', 'paise',
        'kitna', 'kitne', 'bhav', 'kardo', 'karo', 'nahi', 'nai', 'haan', 'hanji',
        'bhaiya', 'namaste', 'shukriya', 'dhanyawad', 'bhejna', 'rok', 'wapas',
        'aaj', 'subah', 'raat', 'mera', 'meri', 'aapka', 'sat sri akal', 'ram ram'
    ];
    if (hinglishHints.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) {
        return 'hinglish';
    }
    return 'en';
}

function formatCatalogText(products, lang) {
    const list =
        Array.isArray(products) && products.length > 0
            ? products
            : [
                  { name: 'Farm Fresh A2 Cow Milk', price: 65, quantity: '1L' },
                  { name: 'Pure Buffalo Milk', price: 72, quantity: '1L' },
                  { name: 'Fresh Malai Paneer', price: 110, quantity: '250g' },
                  { name: 'Desi Bilona Ghee', price: 750, quantity: '500ml' }
              ];

    const lines = list
        .slice(0, 8)
        .map((p) => `• ${p.name}${p.quantity ? ` (${p.quantity})` : ''}: ₹${p.price}`);

    if (lang === 'hi') {
        return `🥛 *Milkman Dairy ताज़ा रेट लिस्ट:*\n${lines.join('\n')}\n\nरोज़ाना सुबह होम डिलीवरी उपलब्ध है।`;
    }
    if (lang === 'pa') {
        return `🥛 *Milkman Dairy ਤਾਜ਼ਾ ਰੇਟ ਲਿਸਟ:*\n${lines.join('\n')}\n\nਰੋਜ਼ਾਨਾ ਸਵੇਰੇ ਹੋਮ ਡਿਲੀਵਰੀ ਉਪਲਬਧ ਹੈ।`;
    }
    if (lang === 'hinglish') {
        return `🥛 *Milkman Dairy Fresh Rates:*\n${lines.join('\n')}\n\nRoz subah fresh doorstep delivery available hai!`;
    }
    return `🥛 *Milkman Dairy Fresh Rates:*\n${lines.join('\n')}\n\nDaily morning doorstep delivery is available!`;
}

function formatBillText(ctx, lang) {
    if (!ctx.found || !ctx.subscriptions || ctx.subscriptions.length === 0) {
        if (lang === 'hi') {
            return 'आपके इस नंबर पर अभी कोई एक्टिव दूध सब्सक्रिप्शन नहीं मिला। नया प्लान शुरू करने के लिए milkman.site देखें या हमें बताएं।';
        }
        if (lang === 'pa') {
            return 'ਤੁਹਾਡੇ ਇਸ ਨੰਬਰ ਤੇ ਕੋਈ ਐਕਟਿਵ ਦੁੱਧ ਸਬਸਕ੍ਰਿਪਸ਼ਨ ਨਹੀਂ ਮਿਲੀ। ਨਵਾਂ ਪਲਾਨ ਸ਼ੁਰੂ ਕਰਨ ਲਈ ਸਾਨੂੰ ਦੱਸੋ।';
        }
        if (lang === 'hinglish') {
            return 'Aapke is number par abhi koi active daily milk subscription nahi mila. Naya plan start karne ke liye humein batayein ya milkman.site check karein.';
        }
        return 'No active daily milk subscription was found for your number. Let us know if you would like to start a new plan!';
    }

    const sub = ctx.subscriptions[0];
    const name = ctx.user?.name || 'Customer';
    const pauseStatus = sub.nextDayPaused ? 'PAUSED (Kal skip hai)' : 'ACTIVE (Kal delivery hogi)';

    if (lang === 'hi') {
        return (
            `📒 *${name} जी का मिल्कमैन खाता*\n` +
            `• प्लान: ${sub.planName} (${sub.dailyQuantity})\n` +
            `• कुल डिलीवरी: ${sub.deliveredDays} दिन (${sub.totalLiters}L)\n` +
            `• कुल बिल: ₹${sub.totalBilled} | जमा: ₹${sub.totalPaid}\n` +
            `• *बकाया (Pending Due): ₹${sub.pendingDue}*\n` +
            `• कल की डिलीवरी: ${sub.nextDayPaused ? 'रोकी गई (Paused)' : 'चालू (Active)'}`
        );
    }
    if (lang === 'pa') {
        return (
            `📒 *${name} ਜੀ ਦਾ ਮਿਲਕਮੈਨ ਖਾਤਾ*\n` +
            `• ਪਲਾਨ: ${sub.planName} (${sub.dailyQuantity})\n` +
            `• ਕੁੱਲ ਡਿਲੀਵਰੀ: ${sub.deliveredDays} ਦਿਨ (${sub.totalLiters}L)\n` +
            `• ਕੁੱਲ ਬਿੱਲ: ₹${sub.totalBilled} | ਜਮ੍ਹਾਂ: ₹${sub.totalPaid}\n` +
            `• *ਬਾਕੀ ਬਿੱਲ (Pending Due): ₹${sub.pendingDue}*\n` +
            `• ਕੱਲ੍ਹ ਦੀ ਡਿਲੀਵਰੀ: ${sub.nextDayPaused ? 'ਬੰਦ (Paused)' : 'ਚਾਲੂ (Active)'}`
        );
    }
    if (lang === 'hinglish') {
        return (
            `📒 *${name} ji ka Milkman Khata*\n` +
            `• Plan: ${sub.planName} (${sub.dailyQuantity})\n` +
            `• Delivered: ${sub.deliveredDays} din (${sub.totalLiters}L)\n` +
            `• Total Bill: ₹${sub.totalBilled} | Paid: ₹${sub.totalPaid}\n` +
            `• *Pending Due: ₹${sub.pendingDue}*\n` +
            `• Kal ki Delivery: ${pauseStatus}`
        );
    }
    return (
        `📒 *Milkman Account Summary for ${name}*\n` +
        `• Plan: ${sub.planName} (${sub.dailyQuantity})\n` +
        `• Delivered: ${sub.deliveredDays} days (${sub.totalLiters}L)\n` +
        `• Total Billed: ₹${sub.totalBilled} | Paid: ₹${sub.totalPaid}\n` +
        `• *Pending Due: ₹${sub.pendingDue}*\n` +
        `• Tomorrow's Delivery: ${sub.nextDayPaused ? 'Paused' : 'Active'}`
    );
}

/**
 * Smart Local Rules Fallback when GEMINI_API_KEY is absent or Gemini API fails.
 */
async function runLocalSmartRules({ body, pushName, phone10, customerContext, dryRun }) {
    const text = String(body || '').trim();
    const lower = text.toLowerCase();
    const lang = detectLanguage(text);

    // 1. Detect PAUSE_TOMORROW intent
    const pausePattern =
        /(kal|tomorrow|next day|कल|ਕੱਲ੍ਹ).*(band|pause|skip|stop|nahi|nai|mat|rok|बंद|रोक|ਨਹੀਂ|ਬੰਦ)|(band|pause|skip|stop|रोक|बंद|ਬੰਦ).*(kal|tomorrow|dudh|doodh|milk|delivery|दूध|ਦੁੱਧ)/i;
    const resumePattern =
        /(kal|tomorrow|next day|कल|ਕੱਲ੍ਹ).*(chalu|resume|start|shuru|bhej|on|चालू|शुरू|ਚਾਲੂ|ਸ਼ੁਰੂ)|(chalu|resume|start|shuru|चालू|ਚਾਲੂ).*(kal|tomorrow|dudh|doodh|milk|delivery|दूध|ਦੁੱਧ)/i;

    if (pausePattern.test(lower)) {
        const intent = 'PAUSE_TOMORROW';
        if (dryRun) {
            const { isAfterCutoff, tomorrowStr } = getISTDateInfo();
            if (isAfterCutoff) {
                return {
                    reply: 'Cut-off time (11:00 PM) ho chuka hai! Kal ki delivery route lock ho chuki hai.',
                    intent,
                    actionResult: { simulated: true, cutoffPassed: true }
                };
            }
            const reply =
                lang === 'en'
                    ? `[Test Mode] Tomorrow's (${tomorrowStr}) milk delivery would be PAUSED for your subscription.`
                    : `[Test Mode] Kal (${tomorrowStr}) ki milk delivery PAUSE kar di jayegi.`;
            return { reply, intent, actionResult: { simulated: true, action: 'pause' } };
        }

        const res = await toggleTomorrowMilkByPhone(phone10, 'pause');
        if (!res.ok) {
            return { reply: res.message, intent, actionResult: res };
        }
        const reply =
            lang === 'en'
                ? `Done ${res.customerName}! Your milk delivery for tomorrow (${res.tomorrowDate}) has been PAUSED. Regular delivery will resume the day after.`
                : lang === 'hi'
                  ? `जी ${res.customerName}, कल (${res.tomorrowDate}) की दूध डिलीवरी रोक (PAUSE) दी गई है। परसों से नियमित डिलीवरी जारी रहेगी।`
                  : lang === 'pa'
                    ? `ਜੀ ${res.customerName}, ਕੱਲ੍ਹ (${res.tomorrowDate}) ਦੀ ਦੁੱਧ ਡਿਲੀਵਰੀ ਰੋਕ (PAUSE) ਦਿੱਤੀ ਗਈ ਹੈ।`
                    : `Done ${res.customerName} ji! Kal (${res.tomorrowDate}) ki milk delivery PAUSE kar di gayi hai. Agle din se regular supply continue rahegi. 🥛`;
        return { reply, intent, actionResult: res };
    }

    if (resumePattern.test(lower)) {
        const intent = 'RESUME_TOMORROW';
        if (dryRun) {
            const { isAfterCutoff, tomorrowStr } = getISTDateInfo();
            if (isAfterCutoff) {
                return {
                    reply: 'Cut-off time (11:00 PM) ho chuka hai! Kal ki delivery route lock ho chuki hai.',
                    intent,
                    actionResult: { simulated: true, cutoffPassed: true }
                };
            }
            const reply =
                lang === 'en'
                    ? `[Test Mode] Tomorrow's (${tomorrowStr}) milk delivery would be RESUMED.`
                    : `[Test Mode] Kal (${tomorrowStr}) ki milk delivery RESUME kar di jayegi.`;
            return { reply, intent, actionResult: { simulated: true, action: 'resume' } };
        }

        const res = await toggleTomorrowMilkByPhone(phone10, 'resume');
        if (!res.ok) {
            return { reply: res.message, intent, actionResult: res };
        }
        const reply =
            lang === 'en'
                ? `Welcome back ${res.customerName}! Tomorrow's (${res.tomorrowDate}) milk delivery is RESUMED. Fresh milk will arrive in the morning.`
                : lang === 'hi'
                  ? `जी ${res.customerName}, कल (${res.tomorrowDate}) की दूध डिलीवरी फिर से चालू (RESUME) कर दी गई है। सुबह ताज़ा दूध पहुंच जाएगा।`
                  : lang === 'pa'
                    ? `ਜੀ ${res.customerName}, ਕੱਲ੍ਹ (${res.tomorrowDate}) ਦੀ ਦੁੱਧ ਡਿਲੀਵਰੀ ਮੁੜ ਚਾਲੂ (RESUME) ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ।`
                    : `Done ${res.customerName} ji! Kal (${res.tomorrowDate}) ki milk delivery wapas RESUME ho gayi hai. Subah fresh milk pahunch jayega! 🥛`;
        return { reply, intent, actionResult: res };
    }

    // 2. Pending bill / khata / subscription status
    if (/(bill|khata|due|pending|balance|hisab|amount|paid|subscription|delivered|liter|बिल|खाता|हिसाब|ਬਿੱਲ|ਖਾਤਾ)/i.test(lower)) {
        return {
            reply: formatBillText(customerContext, lang),
            intent: 'NONE'
        };
    }

    // 3. Milk rates / products
    if (/(rate|price|bhav|menu|product|catalog|list|cow|buffalo|paneer|ghee|kya milta|दाम|रेट|भाव|ਰੇਟ)/i.test(lower)) {
        return {
            reply: formatCatalogText(customerContext.products, lang),
            intent: 'NONE'
        };
    }

    // 4. Greetings
    if (/^(hi|hello|hey|namaste|namaskar|ram ram|sat sri akal|good morning|good evening|good afternoon|hlo|hlw)\b/i.test(lower) || /नमस्ते|सत श्री अकाल|ਸਤ ਸ੍ਰੀ ਅਕਾਲ/.test(text)) {
        const name = customerContext.user?.name || pushName || 'ji';
        const reply =
            lang === 'en'
                ? `Namaste ${name}! Welcome to Milkman Dairy 🥛\nI can help you with:\n• Today's fresh milk & dairy rates\n• Your pending bill / khata summary\n• Pause or resume tomorrow's milk delivery (before 11 PM)`
                : lang === 'hi'
                  ? `नमस्ते ${name}! Milkman Dairy में आपका स्वागत है 🥛\nमैं आपकी इनमें मदद कर सकता हूँ:\n• ताज़ा दूध और डेयरी के रेट\n• आपका बकाया बिल / खाता\n• कल का दूध बंद या चालू करना (रात 11 बजे से पहले)`
                  : lang === 'pa'
                    ? `ਸਤ ਸ੍ਰੀ ਅਕਾਲ ${name}! Milkman Dairy ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ 🥛\nਮੈਂ ਤੁਹਾਡੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ:\n• ਤਾਜ਼ੇ ਦੁੱਧ ਦੇ ਰੇਟ\n• ਤੁਹਾਡਾ ਬਿੱਲ / ਖਾਤਾ\n• ਕੱਲ੍ਹ ਦਾ ਦੁੱਧ ਬੰਦ ਜਾਂ ਚਾਲੂ ਕਰਨਾ (ਰਾਤ 11 ਵਜੇ ਤੋਂ ਪਹਿਲਾਂ)`
                    : `Namaste ${name}! Milkman Dairy me aapka swagat hai 🥛\nMain aapki help kar sakta hoon:\n• Milk & dairy rates jaanne me\n• Aapka pending bill / khata check karne me\n• Kal ka dudh pause/resume karne me (11 PM se pehle)`;
        return { reply, intent: 'NONE' };
    }

    // 5. General fallback
    const defaultReply =
        lang === 'en'
            ? `Thank you for messaging Milkman Dairy! Ask me about our milk rates, your pending bill/khata, or say "pause tomorrow's milk" / "resume tomorrow's milk".`
            : lang === 'hi'
              ? `Milkman Dairy को मैसेज करने के लिए धन्यवाद! आप दूध के रेट, अपना बकाया बिल पूछ सकते हैं, या "कल दूध बंद करो" / "कल दूध चालू करो" लिख सकते हैं।`
              : lang === 'pa'
                ? `Milkman Dairy ਨੂੰ ਸੁਨੇਹਾ ਭੇਜਣ ਲਈ ਧੰਨਵਾਦ! ਤੁਸੀਂ ਦੁੱਧ ਦੇ ਰੇਟ, ਆਪਣਾ ਬਿੱਲ ਪੁੱਛ ਸਕਦੇ ਹੋ, ਜਾਂ ਕੱਲ੍ਹ ਦਾ ਦੁੱਧ ਬੰਦ/ਚਾਲੂ ਕਰਨ ਲਈ ਕਹਿ ਸਕਦੇ ਹੋ।`
                : `Milkman Dairy ko message karne ke liye shukriya! Aap mujhse milk rates, apna pending bill/khata pooch sakte hain, ya "kal dudh band karo" / "kal dudh chalu karo" likh sakte hain. 🥛`;

    return { reply: defaultReply, intent: 'NONE' };
}

function buildGeminiPrompt({ body, pushName, customerContext, history, customInstructions }) {
    const { tomorrowStr, isAfterCutoff } = getISTDateInfo();
    const compactCustomer = customerContext.found
        ? {
              name: customerContext.user?.name,
              area: customerContext.user?.deliveryArea,
              subscriptions: customerContext.subscriptions,
              recentOrders: customerContext.recentOrders
          }
        : { registeredCustomer: false };

    const systemText = [
        'You are the official WhatsApp AI assistant for Milkman Dairy (pure farm-fresh A2 Cow Milk, Buffalo Milk, Paneer, Bilona Ghee, daily morning doorstep delivery).',
        'Reply concisely, warmly, and naturally in the SAME language/script the customer uses (Hinglish, English, Hindi, or Punjabi).',
        'Use ONLY verified facts from the provided customer data and product catalog. Never invent prices, dues, or delivery records.',
        `Tomorrow IST date is ${tomorrowStr}. Cut-off for pausing/resuming tomorrow's milk is 11:00 PM IST (currently ${isAfterCutoff ? 'PAST 11 PM CUT-OFF' : 'BEFORE 11 PM CUT-OFF'}).`,
        customInstructions ? `Shop Owner Custom Instructions: ${customInstructions}` : '',
        `Product Catalog: ${JSON.stringify(customerContext.products || [])}`,
        `Customer Context: ${JSON.stringify(compactCustomer)}`,
        'Respond strictly as valid JSON with keys: "reply" (string) and "intent" ("NONE" | "PAUSE_TOMORROW" | "RESUME_TOMORROW").',
        'Set intent to PAUSE_TOMORROW ONLY if the customer explicitly asks to stop/pause/skip tomorrow\'s milk delivery. Set RESUME_TOMORROW ONLY if they explicitly ask to resume/restart tomorrow\'s milk.'
    ]
        .filter(Boolean)
        .join('\n');

    const contents = [
        ...history.map((h) => ({
            role: h.role === 'model' ? 'model' : 'user',
            parts: [{ text: h.text }]
        })),
        {
            role: 'user',
            parts: [{ text: `Customer (${pushName || 'User'}): ${body}` }]
        }
    ];

    return {
        systemInstruction: { parts: [{ text: systemText }] },
        contents,
        generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 400,
            responseMimeType: 'application/json'
        }
    };
}

function parseGeminiJson(rawText) {
    if (!rawText) return null;
    const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

    try {
        const parsed = JSON.parse(cleaned);
        if (parsed && typeof parsed.reply === 'string' && parsed.reply.trim()) {
            const intent = ['PAUSE_TOMORROW', 'RESUME_TOMORROW'].includes(parsed.intent)
                ? parsed.intent
                : 'NONE';
            return { reply: parsed.reply.trim(), intent };
        }
    } catch {
        // If Gemini returned plain text instead of JSON, still use it safely with NONE intent
        if (cleaned.length > 0 && !cleaned.startsWith('{')) {
            return { reply: cleaned, intent: 'NONE' };
        }
    }
    return null;
}

async function callGemini({ body, pushName, customerContext, history, customInstructions }) {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) return null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
        const payload = buildGeminiPrompt({
            body,
            pushName,
            customerContext,
            history,
            customInstructions
        });

        const res = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        if (!res.ok) {
            throw new Error(`Gemini HTTP ${res.status}`);
        }

        const data = await res.json();
        const candidateText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        return parseGeminiJson(candidateText);
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Main incoming message handler for Milkman WhatsApp AI Automation.
 */
export async function handleIncomingMessage({
    chatId = '',
    phone = '',
    body = '',
    pushName = '',
    dryRun = false
} = {}) {
    const text = String(body || '').trim();
    if (!text) {
        return { handled: false, reason: 'empty_message' };
    }

    // 1. Ignore groups and broadcast/status feeds
    if (chatId.endsWith('@g.us') || chatId === 'status@broadcast' || chatId.includes('@broadcast')) {
        return { handled: false, reason: 'ignored_chat_type' };
    }

    // 2. Global enabled toggle
    const settings = getSettings();
    if (!settings.enabled) {
        return { handled: false, reason: 'ai_disabled' };
    }

    const phone10 = normalizePhone10(phone || chatId);
    const chatKey = getChatKey(chatId, phone10);

    // 3. Excluded numbers check
    const excludedSet = new Set((settings.excludedNumbers || []).map((n) => normalizePhone10(n)));
    if (phone10 && excludedSet.has(phone10)) {
        return { handled: false, reason: 'excluded_number', phone10 };
    }

    // 4. Human-takeover cooldown check
    const pausedUntil = getHumanPausedUntil(chatId) || getHumanPausedUntil(phone10);
    if (pausedUntil > Date.now()) {
        return {
            handled: false,
            reason: 'human_takeover_paused',
            pausedUntil,
            phone10
        };
    }

    // 5. Per-chat 3s rate-limit (bypassed in dryRun test simulator)
    const now = Date.now();
    if (!dryRun) {
        const lastReplyAt = lastReplyAtByChat.get(chatKey) || 0;
        if (now - lastReplyAt < RATE_LIMIT_MS) {
            return { handled: false, reason: 'rate_limited', phone10 };
        }
        lastReplyAtByChat.set(chatKey, now);
    }

    // 6. Fetch real Milkman customer context
    const customerContext = await findCustomerContextByPhone(phone10);
    const history = getHistory(chatKey);

    let result = null;
    let source = 'local_rules';

    if ((process.env.GEMINI_API_KEY || '').trim()) {
        try {
            const geminiRes = await callGemini({
                body: text,
                pushName,
                customerContext,
                history,
                customInstructions: settings.customInstructions
            });
            if (geminiRes) {
                source = 'gemini';
                result = geminiRes;

                // Execute safe PAUSE_TOMORROW / RESUME_TOMORROW action if requested
                if (geminiRes.intent === 'PAUSE_TOMORROW' || geminiRes.intent === 'RESUME_TOMORROW') {
                    const action = geminiRes.intent === 'PAUSE_TOMORROW' ? 'pause' : 'resume';
                    if (dryRun) {
                        result.actionResult = { simulated: true, action };
                    } else {
                        const toggleRes = await toggleTomorrowMilkByPhone(phone10, action);
                        result.actionResult = toggleRes;
                        if (!toggleRes.ok) {
                            result.reply = toggleRes.message;
                        }
                    }
                }
            }
        } catch (err) {
            console.warn('[ai-engine.js] Gemini API failed, falling back to local rules:', err.message);
        }
    }

    if (!result) {
        source = 'local_rules';
        result = await runLocalSmartRules({
            body: text,
            pushName,
            phone10,
            customerContext,
            dryRun
        });
    }

    pushHistory(chatKey, text, result.reply);

    appendLog({
        type: 'AI_REPLY',
        chatId: chatKey,
        phone: phone10,
        pushName: pushName || customerContext.user?.name || '',
        userMessage: text,
        reply: result.reply,
        intent: result.intent || 'NONE',
        source,
        dryRun: Boolean(dryRun),
        customerFound: Boolean(customerContext.found)
    });

    return {
        handled: true,
        reply: result.reply,
        intent: result.intent || 'NONE',
        source,
        phone10,
        customerFound: Boolean(customerContext.found),
        actionResult: result.actionResult || null,
        dryRun: Boolean(dryRun)
    };
}
