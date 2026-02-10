// ===== ZK Verify — Content Script =====
// Bridges communication between the web page and the extension
// Retrieves birthdate from local storage and delegates proof generation to page

console.log('[ZKVerify Content] Content script loaded');

// ===== Listen for messages from the web page =====
window.addEventListener('message', async (event) => {
    // Only accept messages from the same window
    if (event.source !== window) return;

    const data = event.data;
    if (!data || !data.type) return;

    switch (data.type) {
        case 'ZK_AGE_VERIFY_REQUEST':
            console.log('[ZKVerify Content] Received age verification request from page');
            await handleVerificationRequest(data);
            break;

        case 'ZK_AGE_VERIFY_PAGE_READY':
            console.log('[ZKVerify Content] Page reports ready for ZK verification, minAge:', data.minAge);
            break;
    }
});

// ===== Handle Verification Request =====
async function handleVerificationRequest(request) {
    const { minAge, currentYear, currentMonth, currentDay } = request;

    try {
        // Safety check — chrome APIs available?
        if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.local) {
            throw new Error('Extension context lost. Please refresh this page.');
        }

        console.log('[ZKVerify Content] Getting birthdate from chrome.storage.local...');

        // Read birthdate directly from chrome.storage.local (content scripts have access)
        const data = await chrome.storage.local.get(
            ['birthYear', 'birthMonth', 'birthDay', 'birthdateStored']
        );

        if (!data || !data.birthdateStored) {
            window.postMessage({
                type: 'ZK_AGE_VERIFY_RESPONSE',
                error: 'No birthdate stored. Please set your birthdate in the extension popup.'
            }, '*');
            return;
        }

        console.log('[ZKVerify Content] Birthdate retrieved, delegating proof generation to page...');

        // Build circuit input
        const circuitInput = {
            birthYear: data.birthYear.toString(),
            birthMonth: data.birthMonth.toString(),
            birthDay: data.birthDay.toString(),
            currentYear: currentYear.toString(),
            currentMonth: currentMonth.toString(),
            currentDay: currentDay.toString(),
            minAge: minAge.toString()
        };

        // Get WASM and zkey URLs from the extension
        const wasmUrl = chrome.runtime.getURL('zkproof/age_verify.wasm');
        const zkeyUrl = chrome.runtime.getURL('zkproof/age_verify_final.zkey');

        // Delegate proof generation to the page context (where snarkjs is loaded via CDN)
        window.postMessage({
            type: 'ZK_GENERATE_PROOF_IN_PAGE',
            circuitInput: circuitInput,
            wasmUrl: wasmUrl,
            zkeyUrl: zkeyUrl
        }, '*');

    } catch (err) {
        console.error('[ZKVerify Content] Error:', err);
        window.postMessage({
            type: 'ZK_AGE_VERIFY_RESPONSE',
            error: err.message || 'Extension error'
        }, '*');
    }
}

// ===== Announce extension presence =====
setTimeout(() => {
    window.postMessage({ type: 'ZK_AGE_VERIFY_EXTENSION_PRESENT' }, '*');
}, 500);
