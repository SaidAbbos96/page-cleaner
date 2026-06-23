// Content script to remove ads and unwanted elements
// Runs at document_start as specified in manifest.json

(function () {
    // Load local configuration
    const localConfig = typeof pageCleanerConfig !== 'undefined' ? pageCleanerConfig : {
        domains: {},
        globalSelectors: []
    };

    // Remote configuration (loaded from background)
    let remoteConfig = null;
    let useRemoteConfig = false;

    // Get current domain
    const currentDomain = window.location.hostname.replace('www.', '');

    // Performance tracking
    let lastRun = 0;
    const minInterval = 100; // Minimum interval between runs in ms

    // Function to get effective configuration (remote or local)
    function getEffectiveConfig() {
        if (useRemoteConfig && remoteConfig) {
            return remoteConfig;
        }
        return localConfig;
    }

    // Function to remove elements by selector
    function removeElements(selectors) {
        let removedCount = 0;
        selectors.forEach(selector => {
            try {
                const elements = document.querySelectorAll(selector);
                elements.forEach(element => {
                    // Hide immediately to prevent flickering
                    element.style.display = 'none';
                    // Remove from DOM
                    element.remove();
                    removedCount++;
                });
            } catch (error) {
                console.warn(`Page Cleaner: Error removing elements with selector ${selector}`, error);
            }
        });

        if (removedCount > 0) {
            console.log(`Page Cleaner: Removed ${removedCount} elements`);
        }

        return removedCount;
    }

    // Function to clean page
    function cleanPage() {
        // Throttle execution
        const now = Date.now();
        if (now - lastRun < minInterval) {
            return;
        }
        lastRun = now;

        // Get the effective configuration
        const config = getEffectiveConfig();

        let totalRemoved = 0;

        // Remove global selectors
        if (config.globalSelectors && config.globalSelectors.length > 0) {
            totalRemoved += removeElements(config.globalSelectors);
        }

        // Remove domain-specific selectors
        if (config.domains && config.domains[currentDomain]) {
            totalRemoved += removeElements(config.domains[currentDomain]);
        }

        // Update statistics if we removed elements
        if (totalRemoved > 0) {
            chrome.runtime.sendMessage({
                action: "updateStats",
                count: totalRemoved
            });

            if (observer) {
                console.log(`Page Cleaner: Cleaning completed, removed ${totalRemoved} elements`);
            }
        }
    }

    // Create a MutationObserver to handle dynamically added content
    let observer;

    // Initialize observer after page load
    function initObserver() {
        observer = new MutationObserver(function (mutations) {
            let shouldClean = false;

            // Check if any relevant mutations occurred
            for (let mutation of mutations) {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    shouldClean = true;
                    break;
                }
            }

            if (shouldClean) {
                // Use a small delay to batch multiple mutations
                setTimeout(cleanPage, 10);
            }
        });

        // Start observing
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Request configuration from background script
    chrome.runtime.sendMessage({ action: "getConfig" }, function (response) {
        if (response && response.status === "ready") {
            useRemoteConfig = response.useRemoteConfig || false;
            remoteConfig = response.remoteConfig || null;
            console.log('Page Cleaner: Configuration loaded', { useRemoteConfig, remoteConfig });
        }

        // Run on initial load
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                cleanPage();
                initObserver();
            });
        } else {
            cleanPage();
            initObserver();
        }
    });

    // Also run when the page is fully loaded
    window.addEventListener('load', cleanPage);

    // Listen for messages from popup or background
    chrome.runtime.onMessage.addListener(function (request, sender, sendResponse) {
        if (request.action === "cleanNow") {
            cleanPage();
            sendResponse({ status: "cleaned" });
        }

        // Handle configuration updates
        if (request.action === "configUpdated") {
            useRemoteConfig = request.useRemoteConfig || false;
            remoteConfig = request.remoteConfig || null;
            console.log('Page Cleaner: Configuration updated', { useRemoteConfig, remoteConfig });
            cleanPage(); // Clean again with new config
            sendResponse({ status: "applied" });
        }
    });

    console.log('Page Cleaner initialized for domain:', currentDomain);
})();

// URL Generator for onlinetestpad.com
(function () {
    // Check if we're on the onlinetestpad.com domain
    const hostname = window.location.hostname;
    if (!hostname.includes('onlinetestpad.com')) {
        return;
    }

    console.log('URL Generator: Initialized for onlinetestpad.com');

    // Wait for page to load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initURLGenerator);
    } else {
        initURLGenerator();
    }

    function initURLGenerator() {
        // Create floating button
        const floatingBtn = document.createElement('div');
        floatingBtn.id = 'url-generator-btn';
        floatingBtn.innerHTML = '🔗';
        floatingBtn.title = 'URL Generator';

        // Create popup container
        const popup = document.createElement('div');
        popup.id = 'url-generator-popup';
        popup.innerHTML = `
            <div class="url-gen-header">
                <h3>URL Generator</h3>
            </div>
            <div class="url-gen-content">
                <div class="url-gen-control">
                    <label>Belgilar soni: <span id="char-count-display">35</span></label>
                    <input type="range" id="char-count" min="10" max="60" value="35" />
                </div>
                <div class="url-gen-result">
                    <input type="text" id="generated-url" readonly />
                </div>
                <div class="url-gen-actions">
                    <button id="regenerate-btn">🔄 Regenerate</button>
                    <button id="copy-btn">📋 Copy</button>
                </div>
            </div>
        `;

        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            #url-generator-btn {
                position: fixed;
                bottom: 20px;
                right: 20px;
                width: 50px;
                height: 50px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 24px;
                cursor: pointer;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                z-index: 999999;
                transition: transform 0.2s, box-shadow 0.2s;
            }

            #url-generator-btn:hover {
                transform: scale(1.1);
                box-shadow: 0 6px 16px rgba(0, 0, 0, 0.4);
            }

            #url-generator-btn:active {
                transform: scale(0.95);
            }

            #url-generator-popup {
                position: fixed;
                bottom: 80px;
                right: 20px;
                width: 320px;
                background: white;
                border-radius: 12px;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
                z-index: 999998;
                display: none;
                overflow: hidden;
                animation: slideIn 0.3s ease-out;
            }

            #url-generator-popup.show {
                display: block;
            }

            @keyframes slideIn {
                from {
                    opacity: 0;
                    transform: translateY(20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            .url-gen-header {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 15px;
                text-align: center;
            }

            .url-gen-header h3 {
                margin: 0;
                font-size: 18px;
                font-weight: 600;
            }

            .url-gen-content {
                padding: 20px;
            }

            .url-gen-control {
                margin-bottom: 15px;
            }

            .url-gen-control label {
                display: block;
                margin-bottom: 8px;
                font-size: 14px;
                color: #333;
                font-weight: 500;
            }

            #char-count-display {
                color: #667eea;
                font-weight: bold;
            }

            #char-count {
                width: 100%;
                cursor: pointer;
            }

            .url-gen-result {
                margin-bottom: 15px;
            }

            #generated-url {
                width: 100%;
                padding: 12px;
                border: 2px solid #e0e0e0;
                border-radius: 8px;
                font-size: 14px;
                font-family: monospace;
                box-sizing: border-box;
                background: #f8f9fa;
                color: #333;
            }

            #generated-url:focus {
                outline: none;
                border-color: #667eea;
            }

            .url-gen-actions {
                display: flex;
                gap: 10px;
            }

            .url-gen-actions button {
                flex: 1;
                padding: 10px;
                border: none;
                border-radius: 8px;
                font-size: 14px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s;
            }

            #regenerate-btn {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
            }

            #regenerate-btn:hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
            }

            #copy-btn {
                background: #f0f0f0;
                color: #333;
            }

            #copy-btn:hover {
                background: #e0e0e0;
                transform: translateY(-2px);
            }

            #copy-btn:active, #regenerate-btn:active {
                transform: translateY(0);
            }

            #copy-btn.copied {
                background: #4caf50;
                color: white;
            }
        `;

        // Append elements to page
        document.head.appendChild(style);
        document.body.appendChild(floatingBtn);
        document.body.appendChild(popup);

        // Get elements
        const charCountSlider = document.getElementById('char-count');
        const charCountDisplay = document.getElementById('char-count-display');
        const generatedUrlInput = document.getElementById('generated-url');
        const regenerateBtn = document.getElementById('regenerate-btn');
        const copyBtn = document.getElementById('copy-btn');

        // Generate URL function
        function generateURL(length) {
            const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-';
            let result = '';

            // Ensure it starts with a letter
            const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
            result += letters.charAt(Math.floor(Math.random() * letters.length));

            // Generate the rest
            for (let i = 1; i < length; i++) {
                result += chars.charAt(Math.floor(Math.random() * chars.length));
            }

            return result;
        }

        // Update URL
        function updateURL() {
            const length = parseInt(charCountSlider.value);
            const url = generateURL(length);
            generatedUrlInput.value = url;
        }

        // Initial generation
        updateURL();

        // Event listeners
        charCountSlider.addEventListener('input', function () {
            charCountDisplay.textContent = this.value;
            updateURL();
        });

        regenerateBtn.addEventListener('click', function () {
            updateURL();
        });

        copyBtn.addEventListener('click', function () {
            generatedUrlInput.select();
            document.execCommand('copy');

            // Visual feedback
            this.textContent = '✓ Copied!';
            this.classList.add('copied');

            setTimeout(() => {
                this.textContent = '📋 Copy';
                this.classList.remove('copied');
            }, 2000);
        });

        // Toggle popup
        floatingBtn.addEventListener('click', function () {
            const isCurrentlyHidden = !popup.classList.contains('show');
            if (isCurrentlyHidden) {
                updateURL(); // Generate new URL when opening
            }
            popup.classList.toggle('show');
        });

        // Close popup when clicking outside
        document.addEventListener('click', function (e) {
            if (!popup.contains(e.target) && !floatingBtn.contains(e.target)) {
                popup.classList.remove('show');
            }
        });

        console.log('URL Generator: Ready');
    }
})();