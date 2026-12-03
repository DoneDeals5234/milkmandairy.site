/**
 * MILKMAN LOCALHOST VISUAL DEV EDITOR (V2 - Direct Auto-Save to Code)
 * ------------------------------------------------------------------
 * Strictly active ONLY on localhost / 127.0.0.1.
 * Completely disabled on production domains for security & zero impact.
 * Features:
 *  1. Typography (Font size slider, color, contentEditable inline text)
 *  2. Dimensions & Shape (Width, Height, Border-radius, Padding, Background)
 *  3. Drag & Drop Position (Desktop mouse + Mobile touch events)
 *  4. Direct Auto-Save on Enter (Saves directly to css/dev-custom-overrides.css via backend API)
 *  5. Mobile Responsive View (Collapsible bottom-sheet inspector for mobile screens)
 */

(function () {
    'use strict';

    // 1. AIRTIGHT LOCALHOST GUARD
    const isLocalhost = ['localhost', '127.0.0.1', '::1', ''].includes(window.location.hostname);
    if (!isLocalhost) {
        return; // Exit immediately in production
    }

    let isEditorActive = false;
    let selectedElement = null;
    let hoveredElement = null;
    let isDraggingElement = false;
    let dragStartPos = { x: 0, y: 0 };
    let elementStartTransform = { x: 0, y: 0 };

    // Record of all changes: Map<Element, { selector: string, changes: Object, originalText: string, newText: string }>
    const sessionChanges = new Map();

    // Helper to generate a clean, specific CSS selector
    function getSelector(el) {
        if (!el || el === document.body || el === document.documentElement) return 'body';
        if (el.id) return `#${el.id}`;
        
        let path = [];
        let curr = el;
        while (curr && curr !== document.body && curr !== document.documentElement && path.length < 3) {
            let name = curr.tagName.toLowerCase();
            if (curr.id) {
                path.unshift(`#${curr.id}`);
                break;
            } else if (curr.classList && curr.classList.length > 0) {
                const cleanClasses = Array.from(curr.classList)
                    .filter(c => !c.startsWith('__mdev_'))
                    .slice(0, 2)
                    .join('.');
                if (cleanClasses) {
                    path.unshift(`${name}.${cleanClasses}`);
                } else {
                    path.unshift(name);
                }
            } else {
                path.unshift(name);
            }
            curr = curr.parentElement;
        }
        return path.join(' > ') || el.tagName.toLowerCase();
    }

    // Helper to get or create change record
    function getChangeRecord(el) {
        if (!sessionChanges.has(el)) {
            const comp = window.getComputedStyle(el);
            sessionChanges.set(el, {
                selector: getSelector(el),
                original: {
                    fontSize: comp.fontSize,
                    color: comp.color,
                    backgroundColor: comp.backgroundColor,
                    borderRadius: comp.borderRadius,
                    padding: comp.padding,
                    width: comp.width,
                    height: comp.height,
                    transform: el.style.transform || ''
                },
                changes: {},
                originalText: el.innerText,
                newText: null
            });
        }
        return sessionChanges.get(el);
    }

    // Inject styles for the Dev Editor UI
    const devStyles = document.createElement('style');
    devStyles.id = 'milkman-dev-editor-styles';
    devStyles.textContent = `
        /* Hover Outline */
        .__mdev_hovered {
            outline: 2px dashed #0066FF !important;
            outline-offset: 3px !important;
            cursor: crosshair !important;
        }
        /* Selected Outline */
        .__mdev_selected {
            outline: 3px solid #2563EB !important;
            outline-offset: 3px !important;
            box-shadow: 0 0 16px rgba(37, 99, 235, 0.4) !important;
        }

        /* Launcher Pill */
        #mdev-launcher-pill {
            position: fixed;
            bottom: 24px;
            right: 24px;
            z-index: 999998;
            background: #0F172A;
            color: #FFFFFF;
            border: 1.5px solid #334155;
            padding: 9px 15px;
            border-radius: 50px;
            font-size: 0.82rem;
            font-weight: 700;
            font-family: system-ui, -apple-system, sans-serif;
            cursor: pointer;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
            display: flex;
            align-items: center;
            gap: 8px;
            user-select: none;
            transition: transform 0.15s ease, background-color 0.15s ease;
        }
        #mdev-launcher-pill:hover {
            background: #1E293B;
            transform: translateY(-2px);
        }
        #mdev-launcher-pill.active {
            background: #2563EB;
            border-color: #60A5FA;
        }

        /* Top Active Banner */
        #mdev-active-banner {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 999997;
            background: linear-gradient(90deg, #1E1B4B, #1E3A8A);
            color: #E0E7FF;
            padding: 6px 16px;
            font-size: 0.8rem;
            font-family: system-ui, -apple-system, sans-serif;
            display: none;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #3B82F6;
            box-shadow: 0 4px 14px rgba(0,0,0,0.25);
        }

        /* Inspector Floating Panel (Desktop) */
        #mdev-inspector-panel {
            position: fixed;
            top: 48px;
            right: 20px;
            width: 330px;
            max-height: calc(100vh - 75px);
            overflow-y: auto;
            background: rgba(15, 23, 42, 0.97);
            backdrop-filter: blur(14px);
            border: 1.5px solid #334155;
            border-radius: 16px;
            color: #F8FAFC;
            font-family: system-ui, -apple-system, sans-serif;
            z-index: 999999;
            box-shadow: 0 20px 45px rgba(0, 0, 0, 0.5);
            display: none;
            flex-direction: column;
            user-select: none;
        }

        /* Mobile View Adaptability */
        @media (max-width: 768px) {
            #mdev-launcher-pill {
                bottom: 80px;
                right: 12px;
                padding: 7px 12px;
                font-size: 0.75rem;
            }
            #mdev-inspector-panel {
                top: auto;
                bottom: 0;
                left: 0;
                right: 0;
                width: 100%;
                max-height: 65vh;
                border-radius: 20px 20px 0 0;
                border-bottom: none;
            }
        }

        .mdev-panel-header {
            padding: 12px 16px;
            border-bottom: 1px solid #334155;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: rgba(30, 41, 59, 0.6);
            position: sticky;
            top: 0;
            z-index: 2;
        }
        .mdev-target-tag {
            font-size: 0.76rem;
            font-family: monospace;
            background: #1E293B;
            border: 1px solid #475569;
            padding: 3px 8px;
            border-radius: 6px;
            color: #93C5FD;
            max-width: 220px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .mdev-close-btn {
            background: transparent;
            border: none;
            color: #94A3B8;
            font-size: 1.25rem;
            cursor: pointer;
            padding: 0 4px;
            line-height: 1;
        }
        .mdev-close-btn:hover {
            color: #EF4444;
        }

        .mdev-panel-body {
            padding: 14px 16px;
            display: flex;
            flex-direction: column;
            gap: 13px;
        }

        .mdev-section-title {
            font-size: 0.7rem;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #94A3B8;
            margin-bottom: 6px;
        }

        .mdev-control-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            font-size: 0.8rem;
        }
        .mdev-control-row label {
            color: #CBD5E1;
            font-weight: 500;
            flex: 1;
        }
        .mdev-control-row input[type="range"] {
            flex: 1.3;
            accent-color: #2563EB;
            cursor: pointer;
        }
        .mdev-val-display {
            font-family: monospace;
            font-size: 0.74rem;
            color: #93C5FD;
            min-width: 48px;
            text-align: right;
        }
        .mdev-control-row input[type="color"] {
            width: 32px;
            height: 26px;
            border: 1px solid #475569;
            border-radius: 6px;
            background: transparent;
            cursor: pointer;
            padding: 0;
        }

        .mdev-btn {
            padding: 8px 12px;
            border-radius: 8px;
            font-size: 0.78rem;
            font-weight: 700;
            cursor: pointer;
            border: none;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            transition: background-color 0.15s ease, transform 0.15s ease;
        }
        .mdev-btn:active {
            transform: scale(0.98);
        }
        .mdev-btn-primary {
            background: linear-gradient(135deg, #2563EB, #1D4ED8);
            color: #FFFFFF;
            width: 100%;
            box-shadow: 0 4px 12px rgba(37, 99, 235, 0.35);
        }
        .mdev-btn-primary:hover {
            background: #1D4ED8;
        }
        .mdev-btn-save {
            background: linear-gradient(135deg, #10B981, #059669);
            color: #FFFFFF;
            width: 100%;
            font-size: 0.85rem;
            padding: 10px 14px;
            box-shadow: 0 4px 14px rgba(16, 185, 129, 0.4);
        }
        .mdev-btn-save:hover {
            background: #059669;
        }
        .mdev-btn-secondary {
            background: #1E293B;
            border: 1px solid #475569;
            color: #F8FAFC;
        }
        .mdev-btn-secondary:hover {
            background: #334155;
        }
        .mdev-btn-secondary.active {
            background: #059669;
            border-color: #10B981;
            color: #FFFFFF;
        }

        .mdev-toast {
            position: fixed;
            bottom: 85px;
            right: 24px;
            background: #065F46;
            border: 1.5px solid #10B981;
            color: #FFFFFF;
            padding: 12px 20px;
            border-radius: 12px;
            font-size: 0.85rem;
            font-weight: 700;
            font-family: system-ui, -apple-system, sans-serif;
            box-shadow: 0 12px 30px rgba(0,0,0,0.4);
            z-index: 1000000;
            display: none;
            max-width: 90vw;
            animation: mdevFadeIn 0.2s ease;
        }
        @keyframes mdevFadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
    `;
    document.head.appendChild(devStyles);

    // Root Container for Editor DOM
    const rootContainer = document.createElement('div');
    rootContainer.id = 'milkman-dev-editor-root';
    rootContainer.innerHTML = `
        <!-- Launcher Pill -->
        <div id="mdev-launcher-pill" title="Press Ctrl+E to toggle">
            <span>🛠️</span>
            <span>Visual Dev Mode</span>
            <span style="font-size: 0.68rem; opacity: 0.7; font-family: monospace;">Ctrl+E</span>
        </div>

        <!-- Active Top Banner -->
        <div id="mdev-active-banner">
            <div>
                <strong>🛠️ DEV MODE ACTIVE:</strong>
                <span style="opacity: 0.9; margin-left: 6px;">Click any block. Enter saves directly to code.</span>
            </div>
            <div style="display: flex; gap: 8px;">
                <button type="button" class="mdev-btn mdev-btn-save" id="mdev-quick-save-btn" style="padding: 4px 10px; font-size: 0.72rem; width: auto;">
                    💾 Save to Code (Enter)
                </button>
                <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-exit-btn" style="padding: 4px 10px; font-size: 0.72rem;">
                    Exit (Ctrl+E)
                </button>
            </div>
        </div>

        <!-- Inspector Panel -->
        <div id="mdev-inspector-panel">
            <div class="mdev-panel-header">
                <div class="mdev-target-tag" id="mdev-inspect-tag">No element</div>
                <button type="button" class="mdev-close-btn" id="mdev-panel-close">✕</button>
            </div>
            
            <div class="mdev-panel-body">
                <!-- Direct Save to Code Action Button -->
                <div>
                    <button type="button" class="mdev-btn mdev-btn-save" id="mdev-save-btn">
                        💾 Save Directly to Code (Enter)
                    </button>
                    <div style="font-size: 0.68rem; color: #94A3B8; text-align: center; margin-top: 5px;">
                        Writes changes to disk file (Persists on reload!)
                    </div>
                </div>

                <!-- Dimensions & Block Sizing Section -->
                <div style="border-top: 1px solid #334155; padding-top: 10px;">
                    <div class="mdev-section-title">Block Size (Width &amp; Height)</div>
                    <div class="mdev-control-row">
                        <label>Width</label>
                        <input type="range" id="mdev-width" min="40" max="1200" step="10" value="300">
                        <span class="mdev-val-display" id="mdev-width-val">auto</span>
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-width-auto-btn" style="padding: 2px 6px; font-size: 0.68rem;">Auto</button>
                    </div>
                    <div class="mdev-control-row" style="margin-top: 8px;">
                        <label>Height</label>
                        <input type="range" id="mdev-height" min="20" max="800" step="5" value="100">
                        <span class="mdev-val-display" id="mdev-height-val">auto</span>
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-height-auto-btn" style="padding: 2px 6px; font-size: 0.68rem;">Auto</button>
                    </div>
                </div>

                <!-- Typography Section -->
                <div style="border-top: 1px solid #334155; padding-top: 10px;">
                    <div class="mdev-section-title">Typography &amp; Text</div>
                    <div class="mdev-control-row">
                        <label>Font Size</label>
                        <input type="range" id="mdev-font-size" min="10" max="80" step="1" value="16">
                        <span class="mdev-val-display" id="mdev-font-size-val">16px</span>
                    </div>
                    <div class="mdev-control-row" style="margin-top: 8px;">
                        <label>Text Color</label>
                        <input type="color" id="mdev-text-color" value="#000000">
                        <span class="mdev-val-display" id="mdev-text-color-val">#000000</span>
                    </div>
                    <div style="margin-top: 8px;">
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-inline-edit-btn" style="width: 100%;">
                            ✏️ Edit Text Directly on Screen
                        </button>
                    </div>
                </div>

                <!-- Shape & Spacing Section -->
                <div style="border-top: 1px solid #334155; padding-top: 10px;">
                    <div class="mdev-section-title">Shape &amp; Spacing</div>
                    <div class="mdev-control-row">
                        <label>Corner Radius</label>
                        <input type="range" id="mdev-radius" min="0" max="60" step="1" value="0">
                        <span class="mdev-val-display" id="mdev-radius-val">0px</span>
                    </div>
                    <div class="mdev-control-row" style="margin-top: 8px;">
                        <label>Padding</label>
                        <input type="range" id="mdev-padding" min="0" max="60" step="1" value="0">
                        <span class="mdev-val-display" id="mdev-padding-val">0px</span>
                    </div>
                    <div class="mdev-control-row" style="margin-top: 8px;">
                        <label>Background</label>
                        <input type="color" id="mdev-bg-color" value="#ffffff">
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-bg-clear-btn" style="padding: 2px 6px; font-size: 0.7rem;">None</button>
                    </div>
                </div>

                <!-- Drag & Move Section -->
                <div style="border-top: 1px solid #334155; padding-top: 10px;">
                    <div class="mdev-section-title">Drag &amp; Position (Mouse / Touch)</div>
                    <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-drag-mode-btn" style="width: 100%;">
                        ✋ Click / Touch &amp; Drag Block
                    </button>
                    <div style="display: flex; gap: 8px; margin-top: 8px;">
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-reset-pos-btn" style="flex: 1; font-size: 0.72rem;">
                            Reset Pos
                        </button>
                        <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-reset-all-btn" style="flex: 1; font-size: 0.72rem; color: #FCA5A5;">
                            Reset Block
                        </button>
                    </div>
                </div>

                <!-- Clipboard Copy Backup -->
                <div style="border-top: 1px solid #334155; padding-top: 10px;">
                    <button type="button" class="mdev-btn mdev-btn-secondary" id="mdev-export-btn" style="width: 100%; font-size: 0.74rem;">
                        📋 Copy CSS to Clipboard (Backup)
                    </button>
                </div>
            </div>
        </div>

        <!-- Toast notification -->
        <div class="mdev-toast" id="mdev-toast">Changes saved directly to code files! ✓</div>
    `;
    document.body.appendChild(rootContainer);

    // Cache elements
    const launcherPill = document.getElementById('mdev-launcher-pill');
    const activeBanner = document.getElementById('mdev-active-banner');
    const inspectorPanel = document.getElementById('mdev-inspector-panel');
    const inspectTag = document.getElementById('mdev-inspect-tag');
    const panelClose = document.getElementById('mdev-panel-close');
    const exitBtn = document.getElementById('mdev-exit-btn');
    const quickSaveBtn = document.getElementById('mdev-quick-save-btn');
    const saveBtn = document.getElementById('mdev-save-btn');
    const exportBtn = document.getElementById('mdev-export-btn');
    const toast = document.getElementById('mdev-toast');

    // Controls
    const widthSlider = document.getElementById('mdev-width');
    const widthVal = document.getElementById('mdev-width-val');
    const widthAutoBtn = document.getElementById('mdev-width-auto-btn');
    const heightSlider = document.getElementById('mdev-height');
    const heightVal = document.getElementById('mdev-height-val');
    const heightAutoBtn = document.getElementById('mdev-height-auto-btn');

    const fontSizeSlider = document.getElementById('mdev-font-size');
    const fontSizeVal = document.getElementById('mdev-font-size-val');
    const textColorInput = document.getElementById('mdev-text-color');
    const textColorVal = document.getElementById('mdev-text-color-val');
    const inlineEditBtn = document.getElementById('mdev-inline-edit-btn');
    const radiusSlider = document.getElementById('mdev-radius');
    const radiusVal = document.getElementById('mdev-radius-val');
    const paddingSlider = document.getElementById('mdev-padding');
    const paddingVal = document.getElementById('mdev-padding-val');
    const bgColorInput = document.getElementById('mdev-bg-color');
    const bgClearBtn = document.getElementById('mdev-bg-clear-btn');
    const dragModeBtn = document.getElementById('mdev-drag-mode-btn');
    const resetPosBtn = document.getElementById('mdev-reset-pos-btn');
    const resetAllBtn = document.getElementById('mdev-reset-all-btn');

    let dragModeActive = false;

    // Toast Helper
    function showToast(msg, duration = 3500) {
        toast.textContent = msg;
        toast.style.display = 'block';
        setTimeout(() => {
            toast.style.display = 'none';
        }, duration);
    }

    // Toggle Visual Dev Mode
    function toggleDevMode(forceState) {
        isEditorActive = typeof forceState === 'boolean' ? forceState : !isEditorActive;
        
        if (isEditorActive) {
            launcherPill.classList.add('active');
            activeBanner.style.display = 'flex';
            document.body.style.paddingTop = '32px';
            showToast('🛠️ Visual Dev Mode Active! Click any block.');
        } else {
            launcherPill.classList.remove('active');
            activeBanner.style.display = 'none';
            inspectorPanel.style.display = 'none';
            document.body.style.paddingTop = '';
            if (selectedElement) {
                selectedElement.classList.remove('__mdev_selected');
                selectedElement.removeAttribute('contenteditable');
                selectedElement = null;
            }
            if (hoveredElement) {
                hoveredElement.classList.remove('__mdev_hovered');
                hoveredElement = null;
            }
            dragModeActive = false;
        }
    }

    // Helper: RGB to Hex
    function rgbToHex(rgb) {
        if (!rgb || rgb === 'transparent') return '#ffffff';
        const vals = rgb.match(/\d+/g);
        if (!vals || vals.length < 3) return '#000000';
        return '#' + vals.slice(0, 3).map(x => parseInt(x, 10).toString(16).padStart(2, '0')).join('');
    }

    // Load Element
    function loadElementIntoInspector(el) {
        selectedElement = el;
        const selector = getSelector(el);
        inspectTag.textContent = selector;
        inspectTag.title = selector;

        const comp = window.getComputedStyle(el);

        // Width & Height
        const curW = parseInt(comp.width, 10) || 300;
        widthSlider.value = Math.min(Math.max(curW, 40), 1200);
        widthVal.textContent = el.style.width ? el.style.width : `${curW}px`;

        const curH = parseInt(comp.height, 10) || 100;
        heightSlider.value = Math.min(Math.max(curH, 20), 800);
        heightVal.textContent = el.style.height ? el.style.height : `${curH}px`;

        // Font size
        const fSize = parseInt(comp.fontSize, 10) || 16;
        fontSizeSlider.value = fSize;
        fontSizeVal.textContent = `${fSize}px`;

        // Text color
        const tColor = rgbToHex(comp.color);
        textColorInput.value = tColor;
        textColorVal.textContent = tColor;

        // Border radius
        const bRad = parseInt(comp.borderRadius, 10) || 0;
        radiusSlider.value = bRad;
        radiusVal.textContent = `${bRad}px`;

        // Padding
        const pad = parseInt(comp.paddingTop, 10) || 0;
        paddingSlider.value = pad;
        paddingVal.textContent = `${pad}px`;

        // Bg Color
        const bColor = rgbToHex(comp.backgroundColor);
        bgColorInput.value = bColor;

        // Button States
        inlineEditBtn.classList.remove('active');
        inlineEditBtn.textContent = '✏️ Edit Text Directly on Screen';
        dragModeActive = false;
        dragModeBtn.classList.remove('active');
        dragModeBtn.textContent = '✋ Click / Touch & Drag Block';

        inspectorPanel.style.display = 'flex';
    }

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
        // Ctrl+E toggles
        if ((e.ctrlKey || e.metaKey) && (e.key === 'e' || e.key === 'E')) {
            e.preventDefault();
            toggleDevMode();
            return;
        }

        // Enter key saves directly to code
        if (isEditorActive && e.key === 'Enter' && !e.target.isContentEditable && e.target.tagName !== 'INPUT') {
            e.preventDefault();
            saveChangesDirectlyToCode();
            return;
        }

        // Esc key closes inspector
        if (isEditorActive && e.key === 'Escape') {
            if (selectedElement) {
                selectedElement.classList.remove('__mdev_selected');
                selectedElement.removeAttribute('contenteditable');
                selectedElement = null;
                inspectorPanel.style.display = 'none';
            } else {
                toggleDevMode(false);
            }
        }
    });

    launcherPill.addEventListener('click', () => toggleDevMode());
    exitBtn.addEventListener('click', () => toggleDevMode(false));
    panelClose.addEventListener('click', () => {
        if (selectedElement) selectedElement.classList.remove('__mdev_selected');
        selectedElement = null;
        inspectorPanel.style.display = 'none';
    });

    // Hover
    document.addEventListener('mouseover', (e) => {
        if (!isEditorActive) return;
        if (rootContainer.contains(e.target)) return;
        if (hoveredElement && hoveredElement !== e.target) {
            hoveredElement.classList.remove('__mdev_hovered');
        }
        hoveredElement = e.target;
        hoveredElement.classList.add('__mdev_hovered');
    });

    document.addEventListener('mouseout', (e) => {
        if (!isEditorActive) return;
        if (hoveredElement) {
            hoveredElement.classList.remove('__mdev_hovered');
            hoveredElement = null;
        }
    });

    // Click Selection
    document.addEventListener('click', (e) => {
        if (!isEditorActive) return;
        if (rootContainer.contains(e.target)) return;

        e.preventDefault();
        e.stopPropagation();

        if (selectedElement) {
            selectedElement.classList.remove('__mdev_selected');
            selectedElement.removeAttribute('contenteditable');
        }

        const target = e.target;
        target.classList.add('__mdev_selected');
        loadElementIntoInspector(target);
    }, true);

    // Width & Height Controls
    widthSlider.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = `${e.target.value}px`;
        widthVal.textContent = val;
        selectedElement.style.width = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['width'] = val;
    });

    widthAutoBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        selectedElement.style.width = 'auto';
        widthVal.textContent = 'auto';
        const rec = getChangeRecord(selectedElement);
        rec.changes['width'] = 'auto';
    });

    heightSlider.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = `${e.target.value}px`;
        heightVal.textContent = val;
        selectedElement.style.height = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['height'] = val;
    });

    heightAutoBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        selectedElement.style.height = 'auto';
        heightVal.textContent = 'auto';
        const rec = getChangeRecord(selectedElement);
        rec.changes['height'] = 'auto';
    });

    // Font Size
    fontSizeSlider.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = `${e.target.value}px`;
        fontSizeVal.textContent = val;
        selectedElement.style.fontSize = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['font-size'] = val;
    });

    // Text Color
    textColorInput.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = e.target.value;
        textColorVal.textContent = val;
        selectedElement.style.color = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['color'] = val;
    });

    // Corner Radius
    radiusSlider.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = `${e.target.value}px`;
        radiusVal.textContent = val;
        selectedElement.style.borderRadius = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['border-radius'] = val;
    });

    // Padding
    paddingSlider.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = `${e.target.value}px`;
        paddingVal.textContent = val;
        selectedElement.style.padding = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['padding'] = val;
    });

    // Bg Color
    bgColorInput.addEventListener('input', (e) => {
        if (!selectedElement) return;
        const val = e.target.value;
        selectedElement.style.backgroundColor = val;
        const rec = getChangeRecord(selectedElement);
        rec.changes['background-color'] = val;
    });

    bgClearBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        selectedElement.style.backgroundColor = 'transparent';
        const rec = getChangeRecord(selectedElement);
        rec.changes['background-color'] = 'transparent';
    });

    // Inline Text Editing
    inlineEditBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        const isEditing = selectedElement.isContentEditable;
        if (isEditing) {
            selectedElement.removeAttribute('contenteditable');
            inlineEditBtn.classList.remove('active');
            inlineEditBtn.textContent = '✏️ Edit Text Directly on Screen';
            const rec = getChangeRecord(selectedElement);
            rec.newText = selectedElement.innerText.trim();
        } else {
            selectedElement.setAttribute('contenteditable', 'true');
            selectedElement.focus();
            inlineEditBtn.classList.add('active');
            inlineEditBtn.textContent = '✓ Done Editing Text';
            selectedElement.addEventListener('blur', () => {
                const rec = getChangeRecord(selectedElement);
                rec.newText = selectedElement.innerText.trim();
            }, { once: true });
        }
    });

    // Drag Mode Toggle
    dragModeBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        dragModeActive = !dragModeActive;
        if (dragModeActive) {
            dragModeBtn.classList.add('active');
            dragModeBtn.textContent = '✋ Dragging ACTIVE: Drag with mouse / touch!';
            selectedElement.style.cursor = 'move';
        } else {
            dragModeBtn.classList.remove('active');
            dragModeBtn.textContent = '✋ Click / Touch & Drag Block';
            selectedElement.style.cursor = '';
        }
    });

    // Desktop Mouse Drag
    document.addEventListener('pointerdown', (e) => {
        if (!isEditorActive || !dragModeActive || !selectedElement) return;
        if (!selectedElement.contains(e.target) && selectedElement !== e.target) return;
        if (rootContainer.contains(e.target)) return;

        isDraggingElement = true;
        dragStartPos = { x: e.clientX, y: e.clientY };

        const curTransform = selectedElement.style.transform || '';
        const match = curTransform.match(/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)/);
        if (match) {
            elementStartTransform = { x: parseFloat(match[1]), y: parseFloat(match[2]) };
        } else {
            elementStartTransform = { x: 0, y: 0 };
        }

        e.preventDefault();
    });

    document.addEventListener('pointermove', (e) => {
        if (!isDraggingElement || !selectedElement) return;
        const dx = e.clientX - dragStartPos.x;
        const dy = e.clientY - dragStartPos.y;
        const newX = Math.round(elementStartTransform.x + dx);
        const newY = Math.round(elementStartTransform.y + dy);

        selectedElement.style.transform = `translate(${newX}px, ${newY}px)`;
        const rec = getChangeRecord(selectedElement);
        rec.changes['transform'] = `translate(${newX}px, ${newY}px)`;
    });

    document.addEventListener('pointerup', () => {
        if (isDraggingElement) isDraggingElement = false;
    });

    // Mobile Touch Drag Support
    document.addEventListener('touchstart', (e) => {
        if (!isEditorActive || !dragModeActive || !selectedElement) return;
        if (!e.touches || e.touches.length === 0) return;
        const touch = e.touches[0];
        if (!selectedElement.contains(touch.target) && selectedElement !== touch.target) return;
        if (rootContainer.contains(touch.target)) return;

        isDraggingElement = true;
        dragStartPos = { x: touch.clientX, y: touch.clientY };

        const curTransform = selectedElement.style.transform || '';
        const match = curTransform.match(/translate\(([-0-9.]+)px,\s*([-0-9.]+)px\)/);
        if (match) {
            elementStartTransform = { x: parseFloat(match[1]), y: parseFloat(match[2]) };
        } else {
            elementStartTransform = { x: 0, y: 0 };
        }
    }, { passive: true });

    document.addEventListener('touchmove', (e) => {
        if (!isDraggingElement || !selectedElement) return;
        if (!e.touches || e.touches.length === 0) return;
        const touch = e.touches[0];
        const dx = touch.clientX - dragStartPos.x;
        const dy = touch.clientY - dragStartPos.y;
        const newX = Math.round(elementStartTransform.x + dx);
        const newY = Math.round(elementStartTransform.y + dy);

        selectedElement.style.transform = `translate(${newX}px, ${newY}px)`;
        const rec = getChangeRecord(selectedElement);
        rec.changes['transform'] = `translate(${newX}px, ${newY}px)`;
    }, { passive: true });

    document.addEventListener('touchend', () => {
        if (isDraggingElement) isDraggingElement = false;
    });

    // Reset Position
    resetPosBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        selectedElement.style.transform = '';
        const rec = getChangeRecord(selectedElement);
        delete rec.changes['transform'];
        showToast('Position reset to default.');
    });

    // Reset Block
    resetAllBtn.addEventListener('click', () => {
        if (!selectedElement) return;
        const rec = sessionChanges.get(selectedElement);
        if (rec) {
            selectedElement.style.fontSize = '';
            selectedElement.style.color = '';
            selectedElement.style.backgroundColor = '';
            selectedElement.style.borderRadius = '';
            selectedElement.style.padding = '';
            selectedElement.style.width = '';
            selectedElement.style.height = '';
            selectedElement.style.transform = '';
            if (rec.originalText) selectedElement.innerText = rec.originalText;
            sessionChanges.delete(selectedElement);
            loadElementIntoInspector(selectedElement);
            showToast('Block reset to original.');
        }
    });

    // Build Clean CSS Rules from Session
    function buildCssRules() {
        const blocks = [];
        sessionChanges.forEach((data, el) => {
            const hasStyleChanges = Object.keys(data.changes).length > 0;
            if (hasStyleChanges) {
                const props = [];
                for (const [prop, val] of Object.entries(data.changes)) {
                    props.push(`    ${prop}: ${val} !important;`);
                }
                blocks.push(`${data.selector} {\n${props.join('\n')}\n}`);
            }
        });
        return blocks.join('\n\n');
    }

    // DIRECT AUTO-SAVE TO BACKEND DISK
    async function saveChangesDirectlyToCode() {
        const cssRules = buildCssRules();
        const changesList = Array.from(sessionChanges.values()).filter(d => Object.keys(d.changes).length > 0 || (d.newText && d.newText !== d.originalText));

        if (changesList.length === 0) {
            showToast('No changes made yet! Adjust some blocks first.');
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = '⏳ Saving to Code...';

        try {
            const res = await fetch('/api/dev/save-visual-changes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    cssRules: cssRules,
                    changes: changesList
                })
            });

            const data = await res.json();
            if (res.ok && data.success) {
                showToast(`✅ SAVED DIRECTLY TO CODE! (${changesList.length} blocks updated. Reload par bhi bana rahega!)`, 5000);
            } else {
                showToast(`⚠️ Server error: ${data.error || 'Failed to save'}`);
            }
        } catch (err) {
            console.error('Save to code error:', err);
            showToast('⚠️ Could not connect to backend server. Make sure `node backend/server.js` is running!');
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = '💾 Save Directly to Code (Enter)';
        }

        // Also copy to clipboard as backup
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cssRules).catch(() => {});
        }
    }

    quickSaveBtn.addEventListener('click', saveChangesDirectlyToCode);
    saveBtn.addEventListener('click', saveChangesDirectlyToCode);

    // Export to Clipboard Button (Backup)
    exportBtn.addEventListener('click', () => {
        const cssRules = buildCssRules();
        if (!cssRules) {
            showToast('No changes made yet!');
            return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(cssRules).then(() => {
                showToast('✓ CSS copied to clipboard!');
            });
        }
    });

    console.log('%c[Milkman Dev Editor V2]%c Active on localhost. Press Ctrl+E to toggle.', 'color: #0066FF; font-weight: bold;', 'color: #475569;');
})();
