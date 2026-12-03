/**
 * MILKMAN DAIRY - REGULAR RUNNING BILLING PLAN MODULE (regular-plan.js)
 * Isolated module for enrolling in the Pay-As-You-Drink Daily Khata Plan.
 */
(function () {
    'use strict';

    const getApiBase = () => {
        if (window.API_BASE) return window.API_BASE;
        if (window.location.protocol === 'file:') return 'http://localhost:8080';
        if ((window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && window.location.port !== '8080') {
            return `http://${window.location.hostname}:8080`;
        }
        return window.location.origin;
    };

    function initRegularPlanBuilder() {
        const ribbonCard = document.getElementById('ribbonRegularPlanCard');
        const openBtn = document.getElementById('btnOpenRegularPlanSheet');
        const modal = document.getElementById('regularPlanSheetModal');
        const backdrop = document.getElementById('regularSheetBackdrop');
        const closeBtn = document.getElementById('closeRegularPlanSheetBtn');
        const activateBtn = document.getElementById('btnActivateRegularPlan');

        if (!modal) return;

        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        const regState = {
            milkType: 'cow',
            milkName: 'Pure Desi Cow Milk',
            baseRate: 56,
            dailyLiters: 1.0,
            startDate: tomorrowStr
        };

        const choiceCow = document.getElementById('regChoiceCow');
        const choiceBuffalo = document.getElementById('regChoiceBuffalo');
        const qtyPills = document.querySelectorAll('.reg-qty-pill');
        const dateInput = document.getElementById('regStartDateInput');
        const areaSelect = document.getElementById('regAreaSelect');
        const houseInput = document.getElementById('regHouseInput');
        const landmarkInput = document.getElementById('regLandmarkInput');
        const savedAddrBanner = document.getElementById('regSavedAddrBanner');
        const savedAddrText = document.getElementById('regSavedAddrText');
        const manualAddrFields = document.getElementById('regManualAddrFields');
        const summaryHeadline = document.getElementById('regSummaryHeadline');
        const summarySub = document.getElementById('regSummarySub');

        if (dateInput) {
            dateInput.min = tomorrowStr;
            dateInput.value = tomorrowStr;
        }

        function updateRegSummary() {
            const estDaily = Math.round(regState.dailyLiters * regState.baseRate);
            if (summaryHeadline) {
                summaryHeadline.textContent = `${regState.milkName} • ${regState.dailyLiters}L / Day`;
            }
            if (summarySub) {
                summarySub.textContent = `Starts ${regState.startDate} • Base Rate: ₹${regState.baseRate}/L (~₹${estDaily}/day when delivered)`;
            }
        }

        let loadedAreas = false;
        let savedAddressData = null;

        async function loadUserAndAreas() {
            const API_BASE = getApiBase();
            if (!loadedAreas && areaSelect) {
                try {
                    const res = await fetch(`${API_BASE}/api/areas`);
                    const data = await res.json();
                    if (data.success && Array.isArray(data.areas)) {
                        areaSelect.innerHTML = '<option value="">Select delivery area...</option>' +
                            data.areas.map(a => `<option value="${a.name}">${a.name}</option>`).join('');
                        loadedAreas = true;
                    }
                } catch (e) {
                    console.error('Regular Plan areas load failed:', e);
                }
            }

            try {
                const rawUser = localStorage.getItem('milkmanUser');
                if (rawUser) {
                    const u = JSON.parse(rawUser);
                    const phone = (u.phone || u.phoneNumber || '').replace(/\D/g, '');
                    if (phone) {
                        const email = `${phone}@milkman.local`;
                        const res = await fetch(`${API_BASE}/api/custom/user-address?email=${encodeURIComponent(email)}`);
                        const data = await res.json();
                        if (data.success && data.hasSavedAddress && data.address) {
                            savedAddressData = data.address;
                            if (savedAddrBanner && savedAddrText && manualAddrFields) {
                                savedAddrText.textContent = `${data.address.houseNo || ''}${data.address.landmark ? ', ' + data.address.landmark : ''} (${data.address.deliveryArea})`;
                                savedAddrBanner.style.display = 'flex';
                                manualAddrFields.style.display = 'none';
                            }
                            return;
                        }
                    }
                }
            } catch (_) {}

            savedAddressData = null;
            if (savedAddrBanner) savedAddrBanner.style.display = 'none';
            if (manualAddrFields) manualAddrFields.style.display = 'grid';
        }

        function openSheet() {
            const userSession = localStorage.getItem('milkmanUser');
            if (!userSession) {
                if (window.customAlert) {
                    window.customAlert('Login Required', 'Regular Billing Plan start karne ke liye pehle login karein!');
                }
                window.location.hash = 'login';
                if (window.showAuthStep) window.showAuthStep(1);
                return;
            }
            modal.classList.add('active');
            modal.setAttribute('aria-hidden', 'false');
            document.body.style.overflow = 'hidden';
            updateRegSummary();
            loadUserAndAreas();
        }

        function closeSheet() {
            modal.classList.remove('active');
            modal.setAttribute('aria-hidden', 'true');
            document.body.style.overflow = '';
        }

        if (ribbonCard) ribbonCard.addEventListener('click', openSheet);
        if (openBtn) openBtn.addEventListener('click', (e) => { e.stopPropagation(); openSheet(); });
        if (backdrop) backdrop.addEventListener('click', closeSheet);
        if (closeBtn) closeBtn.addEventListener('click', closeSheet);

        const changeAddrBtn = document.getElementById('regChangeAddrBtn');
        if (changeAddrBtn) {
            changeAddrBtn.addEventListener('click', () => {
                savedAddressData = null;
                if (savedAddrBanner) savedAddrBanner.style.display = 'none';
                if (manualAddrFields) manualAddrFields.style.display = 'grid';
            });
        }

        if (choiceCow) {
            choiceCow.addEventListener('click', () => {
                choiceCow.classList.add('active');
                if (choiceBuffalo) choiceBuffalo.classList.remove('active');
                regState.milkType = 'cow';
                regState.milkName = 'Pure Desi Cow Milk';
                regState.baseRate = 56;
                updateRegSummary();
            });
        }

        if (choiceBuffalo) {
            choiceBuffalo.addEventListener('click', () => {
                choiceBuffalo.classList.add('active');
                if (choiceCow) choiceCow.classList.remove('active');
                regState.milkType = 'buffalo';
                regState.milkName = 'Pure Buffalo Milk';
                regState.baseRate = 66;
                updateRegSummary();
            });
        }

        qtyPills.forEach(pill => {
            pill.addEventListener('click', () => {
                qtyPills.forEach(p => p.classList.remove('active'));
                pill.classList.add('active');
                regState.dailyLiters = parseFloat(pill.getAttribute('data-qty')) || 1.0;
                updateRegSummary();
            });
        });

        if (dateInput) {
            dateInput.addEventListener('change', () => {
                if (dateInput.value) {
                    regState.startDate = dateInput.value;
                    updateRegSummary();
                }
            });
        }

        if (activateBtn) {
            activateBtn.addEventListener('click', async () => {
                const rawUser = localStorage.getItem('milkmanUser');
                if (!rawUser) {
                    closeSheet();
                    window.location.hash = 'login';
                    return;
                }
                const u = JSON.parse(rawUser);
                const phone = (u.phone || u.phoneNumber || '').replace(/\D/g, '');
                const email = phone ? `${phone}@milkman.local` : '';

                let deliveryArea = savedAddressData ? savedAddressData.deliveryArea : (areaSelect ? areaSelect.value : '');
                let houseNo = savedAddressData ? savedAddressData.houseNo : (houseInput ? houseInput.value.trim() : '');
                let landmark = savedAddressData ? (savedAddressData.landmark || '') : (landmarkInput ? landmarkInput.value.trim() : '');

                if (!deliveryArea || !houseNo) {
                    if (window.customAlert) {
                        await window.customAlert('Address Required', 'Kripya apna delivery area aur house number darj karein.');
                    }
                    return;
                }

                activateBtn.disabled = true;
                activateBtn.innerHTML = '<span>⏳ Activating Regular Plan...</span>';

                try {
                    const res = await fetch(`${getApiBase()}/api/subscription/regular/enroll`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            phone,
                            email,
                            name: u.name || 'Valued Subscriber',
                            milkType: regState.milkType,
                            dailyLiters: regState.dailyLiters,
                            startDate: regState.startDate,
                            deliveryArea,
                            houseNo,
                            landmark
                        })
                    });

                    const data = await res.json();
                    if (res.ok && data.success) {
                        u.isSubscribed = true;
                        localStorage.setItem('milkmanUser', JSON.stringify(u));
                        closeSheet();

                        if (window.customConfirm) {
                            const goSub = await window.customConfirm(
                                'Regular Plan Activated! 🎉',
                                `Aapka Regular Daily Billing Plan start ho gaya hai!\n• ${regState.milkName} (${regState.dailyLiters}L/day)\n• Rate: ₹${data.ratePerUnit || regState.baseRate}/L\n\nKya aap apna live Milk Passbook & Bill Dashboard abhi dekhna chahte hain?`
                            );
                            if (goSub) {
                                window.location.href = 'subscription.html';
                            }
                        } else {
                            window.location.href = 'subscription.html';
                        }
                    } else {
                        if (window.customAlert) {
                            await window.customAlert('Activation Error', data.error || 'Could not activate Regular Plan');
                        }
                    }
                } catch (err) {
                    console.error('Regular enroll request failed:', err);
                    if (window.customAlert) {
                        await window.customAlert('Connection Error', 'Server se connect nahi ho paya. Kripya dobara koshish karein.');
                    }
                } finally {
                    activateBtn.disabled = false;
                    activateBtn.innerHTML = '<span>Activate Regular Billing Plan (₹0 Upfront)</span>';
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initRegularPlanBuilder);
    } else {
        initRegularPlanBuilder();
    }
})();
