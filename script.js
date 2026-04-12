// ========== GAME SETUP ==========
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const menu = document.getElementById('menu');
const aiDifficultyDiv = document.getElementById('aiDifficulty');
const scoreBoard = document.getElementById('scoreBoard');
const player1ScoreSpan = document.getElementById('player1Score');
const player2ScoreSpan = document.getElementById('player2Score');
const twoPlayerBtn = document.getElementById('twoPlayerBtn');
const vsAiBtn = document.getElementById('vsAiBtn');
const aiBtns = document.querySelectorAll('[data-diff]');

// Game state
let gameMode = null; // '2p' or 'ai'
let aiDifficulty = 'medium';
let gameActive = false;
let animationFrameId = null;

// Physics constants
const GRAVITY = 0.5;
const JUMP_FORCE = -8;
const GROUND_Y = canvas.height - 50;

// Game objects
let ball = {
    x: canvas.width / 2, y: canvas.height / 2,
    vx: 3, vy: 0,
    radius: 15,
    color: '#FFD700'
};

let players = {
    left: {
        x: 100, y: canvas.height - 100,
        vy: 0,
        color: '#3498db',
        score: 0
    },
    right: {
        x: canvas.width - 130, y: canvas.height - 100,
        vy: 0,
        color: '#e74c3c',
        score: 0
    }
};

let goals = {
    left: { x: 0, y: canvas.height / 2 - 50, width: 20, height: 100 },
    right: { x: canvas.width - 20, y: canvas.height / 2 - 50, width: 20, height: 100 }
};

// ========== DRAWING FUNCTIONS ==========
function drawSky() {
    // Background handled by CSS gradient, nothing to do here
}

function drawSun() {
    ctx.beginPath();
    ctx.arc(100, 100, 50, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700';
    ctx.shadowColor = '#FFA500';
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.shadowBlur = 0;
}

function drawGoals() {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(goals.left.x, goals.left.y, goals.left.width, goals.left.height);
    ctx.fillRect(goals.right.x, goals.right.y, goals.right.width, goals.right.height);
}

function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
}

function drawPlayers() {
    // Left player (hemisphere)
    ctx.beginPath();
    ctx.arc(players.left.x, players.left.y, 30, 0, Math.PI, true);
    ctx.fillStyle = players.left.color;
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(players.left.x - 10, players.left.y - 15, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.left.x + 10, players.left.y - 15, 4, 0, Math.PI * 2);
    ctx.fill();

    // Right player
    ctx.beginPath();
    ctx.arc(players.right.x, players.right.y, 30, 0, Math.PI, true);
    ctx.fillStyle = players.right.color;
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(players.right.x - 10, players.right.y - 15, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.right.x + 10, players.right.y - 15, 4, 0, Math.PI * 2);
    ctx.fill();
}

// ========== PHYSICS & MOVEMENT ==========
function updateBall() {
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Gravity and friction
    ball.vy += GRAVITY;
    ball.vx *= 0.99;

    // Ground bounce
    if (ball.y + ball.radius > GROUND_Y) {
        ball.y = GROUND_Y - ball.radius;
        ball.vy *= -0.7;
    }
}

function updatePlayers() {
    // Gravity for both players
    players.left.vy += GRAVITY;
    players.right.vy += GRAVITY;
    players.left.y += players.left.vy;
    players.right.y += players.right.vy;

    // Ground collision
    if (players.left.y + 30 > GROUND_Y) {
        players.left.y = GROUND_Y - 30;
        players.left.vy = 0;
    }
    if (players.right.y + 30 > GROUND_Y) {
        players.right.y = GROUND_Y - 30;
        players.right.vy = 0;
    }
}

function jump(player) {
    if (player.y + 30 >= GROUND_Y) {
        player.vy = JUMP_FORCE;
    }
}

// ========== COLLISION DETECTION ==========
function checkBallPlayerCollision(player) {
    const dx = ball.x - player.x;
    const dy = ball.y - player.y;
    const distance = Math.sqrt(dx*dx + dy*dy);
    if (distance < ball.radius + 30) {
        const angle = Math.atan2(dy, dx);
        const speed = Math.sqrt(ball.vx*ball.vx + ball.vy*ball.vy);
        ball.vx = Math.cos(angle) * speed * 1.2;
        ball.vy = Math.sin(angle) * speed * 1.2;
        ball.x = player.x + (ball.radius + 30) * Math.cos(angle);
        ball.y = player.y + (ball.radius + 30) * Math.sin(angle);
    }
}

function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.vx = 3 * (Math.random() > 0.5 ? 1 : -1);
    ball.vy = 0;
}

function updateScore() {
    player1ScoreSpan.textContent = `Player 1: ${players.left.score}`;
    player2ScoreSpan.textContent = `Player 2: ${players.right.score}`;
}

function checkCollisions() {
    checkBallPlayerCollision(players.left);
    checkBallPlayerCollision(players.right);

    // Goal for right player (ball hits left goal)
    if (ball.x - ball.radius < goals.left.x + goals.left.width &&
        ball.y > goals.left.y && ball.y < goals.left.y + goals.left.height) {
        players.right.score++;
        updateScore();
        resetBall();
    }
    // Goal for left player (ball hits right goal)
    if (ball.x + ball.radius > goals.right.x &&
        ball.y > goals.right.y && ball.y < goals.right.y + goals.right.height) {
        players.left.score++;
        updateScore();
        resetBall();
    }
}

// ========== AI OPPONENT ==========
function updateAI() {
    const aiPlayer = players.right;
    const targetY = ball.y;
    const diffY = targetY - aiPlayer.y;

    let speed, reactionDelay;
    if (aiDifficulty === 'easy') {
        speed = 0.05;
        reactionDelay = 10;
    } else if (aiDifficulty === 'medium') {
        speed = 0.1;
        reactionDelay = 5;
    } else { // hard
        speed = 0.15;
        reactionDelay = 2;
    }

    // Artificial reaction delay
    if (Math.random() < 0.1 * reactionDelay) return;

    // Move AI toward ball
    aiPlayer.y += diffY * speed;

    // AI jump logic
    if (ball.y < aiPlayer.y - 50 && aiPlayer.y + 30 >= GROUND_Y) {
        jump(aiPlayer);
    }
}

// ========== GAME LOOP ==========
function gameLoop() {
    if (!gameActive) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawSky();
    drawSun();

    updateBall();
    updatePlayers();
    checkCollisions();

    drawGoals();
    drawBall();
    drawPlayers();

    if (gameMode === 'ai') {
        updateAI();
    }

    animationFrameId = requestAnimationFrame(gameLoop);
}

// ========== GAME STATE MANAGEMENT ==========
function resetGame() {
    players.left.score = 0;
    players.right.score = 0;
    updateScore();
    resetBall();
    players.left.y = canvas.height - 100;
    players.right.y = canvas.height - 100;
}

function startGame(mode) {
    gameMode = mode;
    gameActive = true;
    menu.style.display = 'none';
    canvas.style.display = 'block';
    scoreBoard.style.display = 'block';
    resetGame();
    gameLoop();
}

function stopGame() {
    gameActive = false;
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    menu.style.display = 'block';
    canvas.style.display = 'none';
    scoreBoard.style.display = 'none';
}

// ========== EVENT LISTENERS ==========
twoPlayerBtn.addEventListener('click', () => startGame('2p'));

vsAiBtn.addEventListener('click', () => {
    aiDifficultyDiv.style.display = 'block';
});

aiBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        aiDifficulty = e.target.dataset.diff;
        aiDifficultyDiv.style.display = 'none';
        startGame('ai');
    });
});

document.addEventListener('keydown', (e) => {
    if (!gameActive) return;

    switch(e.key) {
        case 'w': // Player 1 jump
            jump(players.left);
            break;
        case 'ArrowUp': // Player 2 jump (only in 2-player mode)
            if (gameMode === '2p') {
                jump(players.right);
            }
            break;
        case 'a': // Player 1 left
            players.left.x = Math.max(50, players.left.x - 10);
            break;
        case 'd': // Player 1 right
            players.left.x = Math.min(canvas.width / 2 - 50, players.left.x + 10);
            break;
        case 'ArrowLeft': // Player 2 left (only in 2p)
            if (gameMode === '2p') {
                players.right.x = Math.max(canvas.width / 2 + 50, players.right.x - 10);
            }
            break;
        case 'ArrowRight': // Player 2 right (only in 2p)
            if (gameMode === '2p') {
                players.right.x = Math.min(canvas.width - 50, players.right.x + 10);
            }
            break;
    }
});