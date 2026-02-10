// ===== ZK Age Verification — Website Verifier =====
// Handles: proof reception, snarkjs verification, UI state management

// ===== Configuration =====
let MIN_AGE = 18;
const VERIFICATION_KEY_URL = 'verification_key.json';

let verificationKey = null;

// ===== Initialize =====
document.addEventListener('DOMContentLoaded', async () => {
    // Load verification key
    try {
        const res = await fetch(VERIFICATION_KEY_URL);
        verificationKey = await res.json();
        console.log('[ZKVerify] Verification key loaded');
    } catch (err) {
        console.error('[ZKVerify] Failed to load verification key:', err);
    }

    // Create background particles
    createParticles();

    // Wire up button event listeners (no inline onclick — CSP compliant)
    document.getElementById('verifyBtn')?.addEventListener('click', requestProof);
    document.getElementById('viewContentBtn')?.addEventListener('click', showContent);
    document.getElementById('tryAgainBtn')?.addEventListener('click', resetState);
    document.getElementById('retryBtn')?.addEventListener('click', resetState);
    document.getElementById('toggleRawProofBtn')?.addEventListener('click', toggleRawProof);

    // Wire up age threshold buttons
    document.querySelectorAll('.threshold-btn').forEach(btn => {
        btn.addEventListener('click', () => setMinAge(btn));
    });

    // Listen for proofs from extension via postMessage
    window.addEventListener('message', handleProofMessage);

    // Also announce that this page supports ZK age verification
    window.postMessage({ type: 'ZK_AGE_VERIFY_PAGE_READY', minAge: MIN_AGE }, '*');
});

// ===== Background Particles =====
function createParticles() {
    const container = document.getElementById('particles');
    if (!container) return;

    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.animationDuration = (8 + Math.random() * 12) + 's';
        particle.style.animationDelay = Math.random() * 10 + 's';
        particle.style.width = particle.style.height = (2 + Math.random() * 3) + 'px';

        // Randomize color
        const colors = ['#6C5CE7', '#00D2FF', '#00F5A0'];
        particle.style.background = colors[Math.floor(Math.random() * colors.length)];
        container.appendChild(particle);
    }
}

// ===== Age Threshold Selector =====
function setMinAge(btn) {
    const age = parseInt(btn.dataset.age);
    MIN_AGE = age;

    // Update button states
    document.querySelectorAll('.threshold-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    // Update display text
    const ageDisplay = document.getElementById('ageDisplay');
    if (ageDisplay) ageDisplay.textContent = `${age} or older`;

    console.log('[ZKVerify] Age threshold set to:', age);
}

// ===== Request Proof from Extension =====
function requestProof() {
    console.log('[ZKVerify] Requesting age proof from extension...');

    const now = new Date();
    const request = {
        type: 'ZK_AGE_VERIFY_REQUEST',
        minAge: MIN_AGE,
        currentYear: now.getFullYear(),
        currentMonth: now.getMonth() + 1,
        currentDay: now.getDate()
    };

    // Send request via postMessage (content script will catch this)
    window.postMessage(request, '*');

    // Show verifying state
    showState('stateVerifying');
    animateVerificationSteps();

    // Timeout: if no response in 30 seconds, show no-extension state
    window._verifyTimeout = setTimeout(() => {
        showState('stateNoExtension');
    }, 30000);
}

// ===== Handle Messages from extension =====
async function handleProofMessage(event) {
    if (!event.data || !event.data.type) return;

    // Handle proof generation request from extension content script
    if (event.data.type === 'ZK_GENERATE_PROOF_IN_PAGE') {
        await generateProofInPage(event.data);
        return;
    }

    // Handle proof response (verification)
    if (event.data.type !== 'ZK_AGE_VERIFY_RESPONSE') return;

    console.log('[ZKVerify] Received proof response');
    clearTimeout(window._verifyTimeout);

    const { proof, publicSignals, error } = event.data;

    if (error) {
        console.error('[ZKVerify] Proof error:', error);
        showState('stateDenied');
        return;
    }

    if (!proof || !publicSignals) {
        console.error('[ZKVerify] Missing proof or public signals');
        showState('stateDenied');
        return;
    }

    // Animate step 2
    activateStep('step2');
    await delay(600);

    // Validate public signals
    // Public signals: [isOldEnough, currentYear, currentMonth, currentDay, minAge]
    const [isOldEnough, pYear, pMonth, pDay, pMinAge] = publicSignals.map(Number);

    const now = new Date();
    const validSignals = (
        isOldEnough === 1 &&
        pYear === now.getFullYear() &&
        pMonth === (now.getMonth() + 1) &&
        pDay === now.getDate() &&
        pMinAge === MIN_AGE
    );

    if (!validSignals) {
        console.warn('[ZKVerify] Invalid public signals:', publicSignals);
        showState('stateDenied');
        return;
    }

    // Animate step 3
    activateStep('step3');
    await delay(400);

    // Verify the Groth16 proof
    try {
        if (!verificationKey) {
            throw new Error('Verification key not loaded');
        }

        console.log('[ZKVerify] Verifying Groth16 proof...');
        const isValid = await snarkjs.groth16.verify(verificationKey, publicSignals, proof);

        if (isValid) {
            console.log('[ZKVerify] ✅ Proof is VALID — age verified!');
            await delay(500);
            showState('stateGranted');
            showProofDetails(proof, publicSignals, true);
        } else {
            console.log('[ZKVerify] ❌ Proof is INVALID');
            showState('stateDenied');
            showProofDetails(proof, publicSignals, false);
        }
    } catch (err) {
        console.error('[ZKVerify] Verification error:', err);
        showState('stateDenied');
    }
}

// ===== UI State Management =====
function showState(stateId) {
    const states = ['stateDefault', 'stateVerifying', 'stateGranted', 'stateDenied', 'stateNoExtension'];
    states.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('hidden', id !== stateId);
    });
}

function resetState() {
    showState('stateDefault');
    document.getElementById('proofDetails')?.classList.add('hidden');
}

function showContent() {
    document.querySelector('.container').classList.add('hidden');
    const contentPage = document.getElementById('contentPage');
    contentPage.classList.remove('hidden');
}

// ===== Verification Step Animation =====
function animateVerificationSteps() {
    const steps = ['step1', 'step2', 'step3'];
    steps.forEach(id => {
        const el = document.getElementById(id);
        el.classList.remove('active', 'done');
    });
    document.getElementById('step1').classList.add('active');
}

function activateStep(stepId) {
    // Mark previous steps as done
    const steps = ['step1', 'step2', 'step3'];
    const idx = steps.indexOf(stepId);

    for (let i = 0; i < steps.length; i++) {
        const el = document.getElementById(steps[i]);
        if (i < idx) {
            el.classList.remove('active');
            el.classList.add('done');
        } else if (i === idx) {
            el.classList.add('active');
            el.classList.remove('done');
        } else {
            el.classList.remove('active', 'done');
        }
    }
}

// ===== Proof Details Panel =====
function showProofDetails(proof, publicSignals, isValid) {
    const panel = document.getElementById('proofDetails');
    if (!panel) return;

    panel.classList.remove('hidden');

    const now = new Date();
    document.getElementById('detailDate').textContent = now.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric'
    });
    document.getElementById('detailMinAge').textContent = publicSignals[4] + ' years';

    const validEl = document.getElementById('detailValid');
    validEl.textContent = isValid ? 'Yes ✓' : 'No ✗';
    validEl.className = 'detail-value ' + (isValid ? 'detail-safe' : '');
    validEl.style.color = isValid ? '' : 'var(--accent-red)';

    // Prepare raw proof display
    const rawData = {
        proof: proof,
        publicSignals: publicSignals,
        interpretation: {
            isOldEnough: publicSignals[0] === '1' ? true : false,
            verificationDate: `${publicSignals[1]}-${publicSignals[2].padStart(2, '0')}-${publicSignals[3].padStart(2, '0')}`,
            minimumAge: publicSignals[4],
            birthdateRevealed: 'NONE — private input protected by zero-knowledge proof'
        }
    };
    document.getElementById('rawProof').textContent = JSON.stringify(rawData, null, 2);
}
// ===== Proof Generation in Page Context =====
// Called when the extension's content script delegates proof generation here.
// snarkjs is already loaded via CDN in this page context.
async function generateProofInPage(data) {
    const { circuitInput, wasmUrl, zkeyUrl } = data;

    console.log('[ZKVerify] Generating proof in page context...');
    console.log('[ZKVerify] Circuit input (public only):', {
        currentYear: circuitInput.currentYear,
        currentMonth: circuitInput.currentMonth,
        currentDay: circuitInput.currentDay,
        minAge: circuitInput.minAge,
        birthdate: '*** PRIVATE ***'
    });

    try {
        // Fetch WASM and zkey from extension resources
        const [wasmResponse, zkeyResponse] = await Promise.all([
            fetch(wasmUrl),
            fetch(zkeyUrl)
        ]);

        const wasmBuffer = await wasmResponse.arrayBuffer();
        const zkeyBuffer = await zkeyResponse.arrayBuffer();

        // Generate proof using snarkjs (loaded via CDN in this page)
        const { proof, publicSignals } = await snarkjs.groth16.fullProve(
            circuitInput,
            new Uint8Array(wasmBuffer),
            new Uint8Array(zkeyBuffer)
        );

        console.log('[ZKVerify] ✅ Proof generated successfully');
        console.log('[ZKVerify] Public signals:', publicSignals);

        // Post the proof back (will be caught by handleProofMessage)
        window.postMessage({
            type: 'ZK_AGE_VERIFY_RESPONSE',
            proof: proof,
            publicSignals: publicSignals
        }, '*');

    } catch (err) {
        console.error('[ZKVerify] Proof generation failed:', err);

        let errorMsg = err.message || 'Unknown proof generation error';
        if (errorMsg.includes('Assert Failed') || errorMsg.includes('constraint')) {
            errorMsg = 'Age requirement not met. The proof cannot be generated.';
        }

        window.postMessage({
            type: 'ZK_AGE_VERIFY_RESPONSE',
            error: errorMsg
        }, '*');
    }
}

function toggleRawProof() {
    const raw = document.getElementById('rawProof');
    raw.classList.toggle('hidden');
}

// ===== Utility =====
function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
