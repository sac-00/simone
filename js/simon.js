/**
 * Simone - Simon game module
 * Classic memory game: repeat the growing sequence of colors and sounds.
 */

const SimonGame = (() => {
    const COLORS = ['red', 'green', 'blue', 'yellow'];

    // One frequency per pad (musical notes: E4, A4, C#5, E5)
    const FREQUENCIES = {
        red: 329.63,
        green: 440.0,
        blue: 554.37,
        yellow: 659.25,
    };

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

    function playTone(color, duration) {
        ensureAudio();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = FREQUENCIES[color];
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

    function lightPad(color, duration) {
        const pad = pads[color];
        pad.classList.add('lit');
        playTone(color, duration);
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
        document.querySelector('.simon-board')?.classList.toggle('locked', locked);
    }

    function clearTimers() {
        timers.forEach(clearTimeout);
        timers = [];
    }

    function nextRound() {
        sequence.push(COLORS[Math.floor(Math.random() * 4)]);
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

        sequence.forEach((color, i) => {
            const timer = setTimeout(() => lightPad(color, litDuration), i * t);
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

    function handlePadClick(color) {
        if (!acceptingInput) {
            playTone(color, 150);
            return;
        }

        lightPad(color, 300);

        if (color === sequence[playerIndex]) {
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
        COLORS.forEach(c => pads[c].classList.add('lit'));
        const t1 = setTimeout(() => {
            COLORS.forEach(c => pads[c].classList.remove('lit'));
        }, 400);
        timers.push(t1);

        setStatus(`Perdu ! Score : ${score}${score >= highScore && score > 0 ? ' (record !)' : ''}`);
        startBtn.textContent = 'Rejouer';
        startBtn.style.display = '';
    }

    function startGame() {
        clearTimers();
        ensureAudio();
        playTone('green', 120);
        const soundTimer = setTimeout(() => playTone('yellow', 180), 120);
        timers.push(soundTimer);
        sequence = [];
        playerIndex = 0;
        score = 0;
        updateScore();
        startBtn.style.display = 'none';
        COLORS.forEach(c => pads[c].classList.remove('lit'));
        const t = setTimeout(nextRound, 500);
        timers.push(t);
    }

    function mount(el) {
        container = el;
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
                <div class="simon-board locked">
                    <button class="simon-pad simon-pad-green" data-color="green" aria-label="Vert"></button>
                    <button class="simon-pad simon-pad-red" data-color="red" aria-label="Rouge"></button>
                    <button class="simon-pad simon-pad-yellow" data-color="yellow" aria-label="Jaune"></button>
                    <button class="simon-pad simon-pad-blue" data-color="blue" aria-label="Bleu"></button>
                </div>
                <div class="simon-controls">
                    <button class="simon-btn" id="simon-start">Start</button>
                </div>
            </div>
        `;

        pads = {};
        container.querySelectorAll('.simon-pad').forEach(pad => {
            const color = pad.dataset.color;
            pads[color] = pad;
            pad.addEventListener('click', () => handlePadClick(color));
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
})();

App.registerGame('simon', SimonGame);
