/**
 * Simone - Simon game module
 * Classic memory game: repeat the growing sequence of colors and sounds.
 */

const createSimonGame = (config) => {
    const padIds = config.pads.map(pad => pad.id);
    const frequencies = Object.fromEntries(config.pads.map(pad => [pad.id, pad.frequency]));

    const BASE_TEMPO = 600; // ms per step at score 0
    const MIN_TEMPO = 200;  // fastest playback
    const LIT_DURATION_RATIO = 0.6; // portion of tempo the pad stays lit

    let container = null;
    let pads = {};
    let statusEl = null;
    let scoreEl = null;
    let startBtn = null;

    let sequence = [];
    let playerIndex = 0;
    let score = 0;
    let highScore = 0;
    let playing = false;       // true while the machine plays the sequence
    let acceptingInput = false; // true while waiting for the player
    let audioCtx = null;
    let timers = [];
    let randomBag = [];

    function tempo() {
        return Math.max(MIN_TEMPO, BASE_TEMPO - score * 25);
    }

    function ensureAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function playTone(padId, duration) {
        ensureAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = frequencies[padId];
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration / 1000);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration / 1000);
    }

    function playErrorSound() {
        ensureAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, audioCtx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.5);
    }

    function lightPad(padId, duration) {
        const pad = pads[padId];
        pad.classList.add('lit');
        playTone(padId, duration);
        const t = setTimeout(() => pad.classList.remove('lit'), duration);
        timers.push(t);
    }

    function setStatus(text) {
        statusEl.textContent = text;
    }

    function updateScore() {
        scoreEl.textContent = score;
    }

    function setLocked(locked) {
        container?.querySelector('.simon-board')?.classList.toggle('locked', locked);
    }

    function clearTimers() {
        timers.forEach(clearTimeout);
        timers = [];
    }

    function randomPadId() {
        if (!config.ensureAllPads) {
            return padIds[Math.floor(Math.random() * padIds.length)];
        }
        if (randomBag.length === 0) {
            randomBag = [...padIds];
            for (let i = randomBag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [randomBag[i], randomBag[j]] = [randomBag[j], randomBag[i]];
            }
        }
        return randomBag.pop();
    }

    function nextRound() {
        sequence.push(randomPadId());
        playerIndex = 0;
        playSequence();
    }

    function playSequence() {
        playing = true;
        acceptingInput = false;
        setLocked(true);
        setStatus('Regarde...');
        const t = tempo();
        const litDuration = Math.round(t * LIT_DURATION_RATIO);

        sequence.forEach((padId, i) => {
            const timer = setTimeout(() => lightPad(padId, litDuration), i * t);
            timers.push(timer);
        });

        const endTimer = setTimeout(() => {
            playing = false;
            acceptingInput = true;
            setLocked(false);
            setStatus('À toi !');
        }, sequence.length * t);
        timers.push(endTimer);
    }

    function handlePadClick(padId) {
        if (!acceptingInput) {
            playTone(padId, 150);
            return;
        }

        lightPad(padId, 300);

        if (padId === sequence[playerIndex]) {
            playerIndex++;
            if (playerIndex === sequence.length) {
                // Round complete
                acceptingInput = false;
                setLocked(true);
                score++;
                updateScore();
                if (score > highScore) highScore = score;
                setStatus('Bien joué !');
                const t = setTimeout(nextRound, 1000);
                timers.push(t);
            }
        } else {
            gameOver();
        }
    }

    function gameOver() {
        acceptingInput = false;
        playing = false;
        setLocked(true);
        clearTimers();
        playErrorSound();

        // Flash all pads
        padIds.forEach(id => pads[id].classList.add('lit'));
        const t1 = setTimeout(() => {
            padIds.forEach(id => pads[id].classList.remove('lit'));
        }, 400);
        timers.push(t1);

        setStatus(`Perdu ! Score : ${score}${score >= highScore && score > 0 ? ' (record !)' : ''}`);
        startBtn.textContent = 'Rejouer';
        startBtn.style.display = '';
    }

    function startGame() {
        clearTimers();
        ensureAudio();
        playTone(config.startNotes[0], 120);
        const soundTimer = setTimeout(() => playTone(config.startNotes[1], 180), 120);
        timers.push(soundTimer);
        sequence = [];
        randomBag = [];
        playerIndex = 0;
        score = 0;
        updateScore();
        startBtn.style.display = 'none';
        padIds.forEach(id => pads[id].classList.remove('lit'));
        const t = setTimeout(nextRound, 500);
        timers.push(t);
    }

    function mount(el) {
        container = el;
        const padMarkup = config.pads.map(pad => `
                    <button class="simon-pad ${pad.className}" data-pad="${pad.id}" aria-label="${pad.label}"></button>`).join('');
        container.innerHTML = `
            <div class="simon-wrapper">
                <div class="simon-hud">
                    <div>
                        <div class="simon-score-label">Score</div>
                        <div class="simon-score-value" id="simon-score">0</div>
                    </div>
                    <div>
                        <div class="simon-score-label">Record</div>
                        <div class="simon-score-value" id="simon-highscore">${highScore}</div>
                    </div>
                </div>
                <div class="simon-status" id="simon-status">Appuie sur Start pour jouer</div>
                <div class="simon-board ${config.boardClass} locked">${padMarkup}
                </div>
                <div class="simon-controls">
                    <button class="simon-btn" id="simon-start">Start</button>
                </div>
            </div>
        `;

        pads = {};
        container.querySelectorAll('.simon-pad').forEach(pad => {
            const padId = pad.dataset.pad;
            pads[padId] = pad;
            pad.addEventListener('click', () => handlePadClick(padId));
        });

        statusEl = container.querySelector('#simon-status');
        scoreEl = container.querySelector('#simon-score');
        startBtn = container.querySelector('#simon-start');
        startBtn.addEventListener('click', startGame);

        setLocked(true);
    }

    function unmount() {
        clearTimers();
        acceptingInput = false;
        playing = false;
        if (audioCtx && audioCtx.state !== 'closed') {
            audioCtx.close();
            audioCtx = null;
        }
        container = null;
        pads = {};
    }

    return { mount, unmount };
};

const SimonGame = createSimonGame({
    boardClass: 'simon-board-classic',
    ensureAllPads: true,
    startNotes: ['green', 'yellow'],
    pads: [
        { id: 'green', label: 'Vert', className: 'simon-pad-green', frequency: 440.0 },
        { id: 'red', label: 'Rouge', className: 'simon-pad-red', frequency: 329.63 },
        { id: 'yellow', label: 'Jaune', className: 'simon-pad-yellow', frequency: 659.25 },
        { id: 'blue', label: 'Bleu', className: 'simon-pad-blue', frequency: 554.37 },
    ],
});

const Simon9Game = createSimonGame({
    boardClass: 'simon-board-nine',
    startNotes: ['pad-0', 'pad-8'],
    pads: [
        { id: 'pad-0', label: 'Case 1', className: 'simon-pad-nine', frequency: 261.63 },
        { id: 'pad-1', label: 'Case 2', className: 'simon-pad-nine', frequency: 293.66 },
        { id: 'pad-2', label: 'Case 3', className: 'simon-pad-nine', frequency: 329.63 },
        { id: 'pad-3', label: 'Case 4', className: 'simon-pad-nine', frequency: 349.23 },
        { id: 'pad-4', label: 'Case 5', className: 'simon-pad-nine', frequency: 392.0 },
        { id: 'pad-5', label: 'Case 6', className: 'simon-pad-nine', frequency: 440.0 },
        { id: 'pad-6', label: 'Case 7', className: 'simon-pad-nine', frequency: 493.88 },
        { id: 'pad-7', label: 'Case 8', className: 'simon-pad-nine', frequency: 523.25 },
        { id: 'pad-8', label: 'Case 9', className: 'simon-pad-nine', frequency: 587.33 },
    ],
});

App.registerGame('simon', SimonGame);
App.registerGame('simon9', Simon9Game);
