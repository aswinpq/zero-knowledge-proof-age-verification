// ===== ZK Verify — Background Service Worker =====
// Manages badge state and relays messages between popup and content scripts

// Import snarkjs at top level (required by Manifest V3)
// NOTE: Proof generation is handled by the content script / page context
// because service workers have limited WASM support

// ===== Badge Management =====
chrome.runtime.onInstalled.addListener(() => {
    console.log('[ZKVerify] Extension installed');
    updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
    updateBadge();
});

async function updateBadge() {
    const data = await chrome.storage.local.get(['birthdateStored']);
    if (data.birthdateStored) {
        chrome.action.setBadgeText({ text: '✓' });
        chrome.action.setBadgeBackgroundColor({ color: '#00F5A0' });
    } else {
        chrome.action.setBadgeText({ text: '' });
    }
}

// ===== Message Handler =====
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.type) {
        case 'BIRTHDATE_SAVED':
            updateBadge();
            break;

        case 'BIRTHDATE_CLEARED':
            chrome.action.setBadgeText({ text: '' });
            break;

        case 'GET_BIRTHDATE':
            // Content script requests stored birthdate for proof generation
            chrome.storage.local.get(
                ['birthYear', 'birthMonth', 'birthDay', 'birthdateStored']
            ).then(data => {
                sendResponse(data);
            });
            return true; // Keep channel open for async

        default:
            break;
    }
});
