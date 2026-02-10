// ===== ZK Verify — Popup Script =====
// Handles birthdate input, local storage, and status display

document.addEventListener('DOMContentLoaded', () => {
    // Set max date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('birthdateInput').setAttribute('max', today);

    // Wire up button event listeners (CSP blocks inline onclick)
    document.getElementById('saveBtn').addEventListener('click', saveBirthdate);
    document.getElementById('clearBtn').addEventListener('click', clearBirthdate);

    // Load existing birthdate
    loadStoredBirthdate();
});

// ===== Save Birthdate =====
async function saveBirthdate() {
    const input = document.getElementById('birthdateInput');
    const dateStr = input.value;

    if (!dateStr) {
        shakeElement(input);
        return;
    }

    const [year, month, day] = dateStr.split('-').map(Number);

    // Store birthdate components (for circuit input)
    await chrome.storage.local.set({
        birthYear: year,
        birthMonth: month,
        birthDay: day,
        birthdateStored: true,
        birthdateDisplay: dateStr
    });

    console.log('[ZKVerify Popup] Birthdate saved locally');

    // Update UI
    showStoredState(dateStr);

    // Update badge
    chrome.runtime.sendMessage({ type: 'BIRTHDATE_SAVED' });
}

// ===== Clear Birthdate =====
async function clearBirthdate() {
    await chrome.storage.local.remove([
        'birthYear', 'birthMonth', 'birthDay',
        'birthdateStored', 'birthdateDisplay'
    ]);

    console.log('[ZKVerify Popup] Birthdate cleared');

    // Show input section
    document.getElementById('inputSection').classList.remove('hidden');
    document.getElementById('storedSection').classList.add('hidden');

    // Update status badge
    const badge = document.getElementById('statusBadge');
    badge.classList.remove('active');
    document.getElementById('statusText').textContent = 'Not Set';

    // Update badge
    chrome.runtime.sendMessage({ type: 'BIRTHDATE_CLEARED' });
}

// ===== Load Stored Birthdate =====
async function loadStoredBirthdate() {
    const data = await chrome.storage.local.get(['birthdateStored', 'birthdateDisplay']);

    if (data.birthdateStored && data.birthdateDisplay) {
        showStoredState(data.birthdateDisplay);
    }
}

// ===== UI Helpers =====
function showStoredState(dateStr) {
    document.getElementById('inputSection').classList.add('hidden');
    document.getElementById('storedSection').classList.remove('hidden');

    // Format date for display
    const date = new Date(dateStr + 'T00:00:00');
    const formatted = date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    });
    document.getElementById('storedDate').textContent = formatted;

    // Update status badge
    const badge = document.getElementById('statusBadge');
    badge.classList.add('active');
    document.getElementById('statusText').textContent = 'Ready';
}

function shakeElement(el) {
    el.style.animation = 'none';
    el.offsetHeight; // Trigger reflow
    el.style.animation = 'shake 0.4s ease';
    el.style.borderColor = '#FF6B6B';
    setTimeout(() => { el.style.borderColor = ''; }, 1000);
}
