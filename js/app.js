/**
 * Simone - Main application
 * Handles screen navigation between the menu and individual games.
 */

const App = (() => {
    const screens = {
        menu: document.getElementById('menu-screen'),
        game: document.getElementById('game-screen'),
    };
    const gameContainer = document.getElementById('game-container');
    const backButton = document.getElementById('back-button');

    // Registry of available games. Each game module must expose:
    //   mount(container)  -> renders the game inside the container
    //   unmount()         -> cleans up (timers, listeners, audio...)
    const games = {};

    let currentGame = null;

    function registerGame(id, gameModule) {
        games[id] = gameModule;
    }

    function showScreen(name) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        screens[name].classList.add('active');
    }

    function openGame(id) {
        const game = games[id];
        if (!game) return;
        currentGame = game;
        gameContainer.innerHTML = '';
        showScreen('game');
        game.mount(gameContainer);
    }

    function closeGame() {
        if (currentGame && typeof currentGame.unmount === 'function') {
            currentGame.unmount();
        }
        currentGame = null;
        gameContainer.innerHTML = '';
        showScreen('menu');
    }

    function init() {
        document.querySelectorAll('.game-card[data-game]').forEach(card => {
            card.addEventListener('click', () => openGame(card.dataset.game));
        });
        backButton.addEventListener('click', closeGame);
    }

    return { init, registerGame, openGame, closeGame };
})();

document.addEventListener('DOMContentLoaded', () => App.init());
