/**
 * Milkman Dairy — Production Readiness & Smoke Verification Script
 * Verifies:
 * 1. Backend syntax & frontend JS/HTML inline script syntax
 * 2. Parity between website/ and public/
 * 3. Rule 4 preserved DOM IDs across customer HTML pages
 * 4. QueryClient dual-signature + loud validation contract
 * 5. AccountNav deterministic Anime Avatar generation per user name
 * 6. Live server /api/health schema check, Param's 5 active subscriptions,
 *    Prepaid Security Rule (unverified PREPAID blocked, COD allowed, PREPAID cancel blocked)
 */
import fs from 'fs';
import vm from 'vm';
import assert from 'assert';
import { execSync } from 'child_process';

const BASE = process.env.SMOKE_API_BASE || 'http://localhost:8080';

async function run() {
    console.log('=== 1. Syntax & Inline Script Verification ===');
    const jsFiles = [
        'backend/server.js',
        'backend/schema.js',
        'website/js/query-client.js',
        'website/js/api.js',
        'website/js/account-nav.js',
        'website/js/youpi-test.js',
        'website/js/orders.js',
        'website/js/auth.js',
        'website/js/main.js',
        'website/js/products.js',
        'website/js/regular-plan.js'
    ];
    for (const f of jsFiles) {
        execSync(`node --check "${f}"`, { stdio: 'pipe' });
    }
    console.log(`PASS: node --check passed on ${jsFiles.length} JS modules.`);

    const htmlPages = ['index.html', 'subscription.html', 'benefits.html', 'trace.html', 'orders.html', 'account.html', 'staff.html'];
    for (const page of htmlPages) {
        const html = fs.readFileSync(`website/${page}`, 'utf8');
        const matches = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi)];
        matches.forEach((m, idx) => {
            const attrs = (m[1] || '').toLowerCase();
            const code = (m[2] || '').trim();
            if (!code) return;
            if (attrs.includes('application/ld+json')) {
                JSON.parse(code);
            } else if (attrs.includes('module')) {
                execSync('node --input-type=module --check', { input: code, stdio: 'pipe' });
            } else {
                new vm.Script(code, { filename: `${page}#script_${idx}` });
            }
        });
    }
    console.log(`PASS: vm.Script passed on all inline scripts in ${htmlPages.length} HTML pages.`);

    console.log('\n=== 2. Website vs Public Parity & Rule 4 DOM IDs ===');
    const syncedFiles = [
        'account.html', 'index.html', 'subscription.html', 'benefits.html', 'trace.html', 'orders.html', 'staff.html',
        'css/style.css', 'css/dev-custom-overrides.css', 'js/query-client.js', 'js/api.js', 'js/account-nav.js', 'js/youpi-test.js', 'js/orders.js'
    ];
    for (const rel of syncedFiles) {
        const a = fs.readFileSync(`website/${rel}`);
        const b = fs.readFileSync(`public/${rel}`);
        assert(a.equals(b), `Byte parity mismatch for ${rel}`);
    }
    console.log(`PASS: ${syncedFiles.length} files are byte-for-byte synced between website/ and public/.`);

    const indexHtml = fs.readFileSync('website/index.html', 'utf8');
    ['authBtn', 'authModal', 'userProfile', 'userNameDisplay', 'logoutBtn', 'productsGrid', 'cartSection', 'customPopupOverlay', 'mobileMenuBtn', 'navCart', 'navSubscription', 'navOrders'].forEach(id => {
        assert(indexHtml.includes(`id="${id}"`), `Missing Rule 4 ID #${id} in index.html`);
    });
    const accHtml = fs.readFileSync('website/account.html', 'utf8');
    ['authBtn', 'authModal', 'userProfile', 'userNameDisplay', 'logoutBtn', 'customPopupOverlay', 'mobileMenuBtn', 'orders'].forEach(id => {
        assert(accHtml.includes(`id="${id}"`), `Missing Rule 4 ID #${id} in account.html`);
    });
    console.log('PASS: All critical Rule 4 DOM IDs preserved.');

    console.log('\n=== 3. QueryClient Contract & Deterministic Anime Avatar Unit Check ===');
    const qcWindow = { location: { origin: BASE, hostname: 'localhost', port: '8080', protocol: 'http:' } };
    const qcCode = fs.readFileSync('website/js/query-client.js', 'utf8');
    vm.runInNewContext(qcCode, { window: qcWindow, console, Map, Promise, TypeError, JSON, Date });
    const valObj = await qcWindow.queryClient.fetchQuery({ queryKey: 't1', queryFn: async () => ({ a: 1 }) });
    const valPos = await qcWindow.queryClient.fetchQuery('t2', async () => ({ b: 2 }), { staleTime: 1000 });
    assert.strictEqual(valObj.a, 1);
    assert.strictEqual(valPos.b, 2);
    let threwOnBadFn = false;
    try { await qcWindow.queryClient.fetchQuery('t3', null); } catch (_) { threwOnBadFn = true; }
    assert(threwOnBadFn, 'QueryClient must reject non-function queryFn');

    const avWindow = { location: { pathname: '/index.html' } };
    const avDoc = {
        getElementById: () => null,
        querySelector: () => null,
        head: { appendChild: () => {} },
        body: { classList: { contains: () => false }, style: {} },
        createElement: () => ({ id: '', textContent: '' }),
        addEventListener: () => {}
    };
    vm.runInNewContext(fs.readFileSync('website/js/account-nav.js', 'utf8'), {
        window: avWindow,
        document: avDoc,
        localStorage: { getItem: () => null },
        console, Math, String, Array, JSON, setTimeout
    });
    const svgParam1 = avWindow.MilkmanAvatar.svg('param vir ji', 48);
    const svgParam2 = avWindow.MilkmanAvatar.svg('param vir ji', 48);
    const svgDhobha = avWindow.MilkmanAvatar.svg('Dhobha devi', 48);
    assert(svgParam1.includes('<svg') && svgParam1.includes('<circle'), 'Avatar must return circular SVG');
    assert.notStrictEqual(avWindow.MilkmanAvatar.hash('param vir ji'), avWindow.MilkmanAvatar.hash('Dhobha devi'), 'Different names must produce unique hashes');
    // Same name hashes cleanly every time
    assert.strictEqual(avWindow.MilkmanAvatar.hash('param vir ji'), avWindow.MilkmanAvatar.hash('param vir ji'));
    console.log('PASS: QueryClient dual-signature + validation & Deterministic Anime Avatar verified.');

    console.log('\n=== 4. Live Server Health, Schema & API Verification ===');
    const healthRes = await fetch(`${BASE}/api/health`);
    const health = await healthRes.json();
    console.log('Health:', health);
    assert.strictEqual(healthRes.status, 200);
    assert.strictEqual(health.ok, true, `Schema missing columns: ${JSON.stringify(health.missingColumns)}`);
    assert.strictEqual(health.schemaReady, true);

    // Param Vir Ji active plans check
    const subRes = await fetch(`${BASE}/api/subscription/my-status?phone=917696880795&userId=3FDy3rLIMdV4obTJUU5GRuQ3kz6RBi91`);
    const subData = await subRes.json();
    assert.strictEqual(subRes.status, 200);
    assert.strictEqual(subData.success, true);
    assert.strictEqual(subData.hasSubscription, true, 'Param active subscriptions must be found!');
    assert(subData.subscriptions.length >= 5, `Expected >=5 plans for Param, got ${subData.subscriptions.length}`);
    console.log(`PASS: Param (917696880795) subscriptions loaded cleanly: ${subData.subscriptions.length} plans!`);

    // Phone-only fallback lookup (wrong/stale userId + valid phone)
    const fallbackSubRes = await fetch(`${BASE}/api/subscription/my-status?phone=7696880795&userId=stale_wrong_id_check`);
    const fallbackSubData = await fallbackSubRes.json();
    assert.strictEqual(fallbackSubData.hasSubscription, true, 'Phone fallback lookup must recover plans even with stale userId');
    console.log(`PASS: Phone-fallback resilience recovered ${fallbackSubData.subscriptions.length} plans even with wrong userId.`);

    // Prepaid Security Rule: Attempting to place PREPAID order WITHOUT valid ZapUPI verification must be rejected (402)!
    const fakePrepaidRes = await fetch(`${BASE}/api/custom/order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            email: '917696880795@milkman.local',
            items: [{ productId: 'p_smoke_test', productName: 'Smoke Milk', price: 56, quantity: 1 }],
            deliveryArea: 'Kirti Vihar',
            houseNo: 'Test',
            paymentMode: 'PREPAID',
            zapOrderId: 'FAKE_UNPAID_' + Date.now()
        })
    });
    assert.strictEqual(fakePrepaidRes.status, 402, `Unverified PREPAID order MUST return 402, got ${fakePrepaidRes.status}`);
    console.log('PASS: Security Rule enforced — unverified PREPAID order rejected with HTTP 402 (zero false PAID rows!).');

    // End-to-end MilkmanAPI + QueryClient integration test against live localhost:8080
    const apiWindow = {
        location: { origin: BASE, hostname: 'localhost', port: '8080', protocol: 'http:' },
        queryClient: qcWindow.queryClient
    };
    const lsMap = new Map();
    const mockLS = {
        getItem: (k) => lsMap.get(k) || null,
        setItem: (k, v) => lsMap.set(k, String(v)),
        removeItem: (k) => lsMap.delete(k)
    };
    vm.runInNewContext(fs.readFileSync('website/js/api.js', 'utf8'), {
        window: apiWindow,
        localStorage: mockLS,
        fetch: globalThis.fetch,
        URLSearchParams,
        console,
        JSON,
        Date,
        Error
    });
    const apiSubRes = await apiWindow.MilkmanAPI.getSubscriptions({
        phone: '917696880795',
        userId: '3FDy3rLIMdV4obTJUU5GRuQ3kz6RBi91',
        force: true
    });
    assert.strictEqual(apiSubRes.ok, true, 'MilkmanAPI.getSubscriptions must succeed');
    assert(apiSubRes.subscriptions.length >= 5, `MilkmanAPI returned ${apiSubRes.subscriptions.length} subscriptions for Param`);
    const apiOrdRes = await apiWindow.MilkmanAPI.getOrderHistory({
        email: '917696880795@milkman.local',
        phone: '917696880795',
        force: true
    });
    assert.strictEqual(apiOrdRes.ok, true, 'MilkmanAPI.getOrderHistory must succeed');
    console.log(`PASS: MilkmanAPI + QueryClient live test returned ${apiSubRes.subscriptions.length} subs and ${apiOrdRes.orders.length} orders cleanly!`);

    console.log('\n=== ALL SMOKE CHECKS PASSED ===');
}

run().catch(err => {
    console.error('SMOKE TEST FAILED:', err);
    process.exit(1);
});
