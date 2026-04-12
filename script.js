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
const GROUND_Y = canvas.height - 50; // Where ground starts

// Game objects
let ball = {
    x: canvas.width / 2, y: canvas.height / 2,
    vx: 3, vy: 0,
    radius: 15,
    color: '#FFD700' // Yellow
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

// Goal definitions (used for collision and drawing)
let goals = {
    left: { x: 10, y: canvas.height / 2 - 60, width: 30, height: 120 },
    right: { x: canvas.width - 40, y: canvas.height / 2 - 60, width: 30, height: 120 }
};

// ========== DRAWING FUNCTIONS (Enhanced) ==========
function drawSky() {
    // Create vertical gradient for sky
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#1e90ff');   // Dodger blue at top
    gradient.addColorStop(0.7, '#87ceeb'); // Sky blue
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, GROUND_Y);
}

function drawGround() {
    // Brown ground
    ctx.fillStyle = '#8B4513'; // Saddle brown
    ctx.fillRect(0, GROUND_Y, canvas.width, canvas.height - GROUND_Y);
    
    // Grass edge (optional detail)
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, GROUND_Y - 3, canvas.width, 3);
}

function drawSun() {
    ctx.beginPath();
    ctx.arc(120, 80, 45, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD700';
    ctx.shadowColor = '#FFA500';
    ctx.shadowBlur = 30;
    ctx.fill();
    ctx.shadowBlur = 0;
    
    // Sun rays
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 4;
    for (let i = 0; i < 12; i++) {
        let angle = i * (Math.PI / 6);
        let dx = Math.cos(angle) * 60;
        let dy = Math.sin(angle) * 60;
        ctx.beginPath();
        ctx.moveTo(120 + Math.cos(angle) * 50, 80 + Math.sin(angle) * 50);
        ctx.lineTo(120 + dx, 80 + dy);
        ctx.stroke();
    }
}

function drawGoals() {
    // Left goal posts
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    
    // Left goal frame
    ctx.beginPath();
    ctx.moveTo(goals.left.x, goals.left.y);
    ctx.lineTo(goals.left.x, goals.left.y + goals.left.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(goals.left.x + goals.left.width, goals.left.y);
    ctx.lineTo(goals.left.x + goals.left.width, goals.left.y + goals.left.height);
    ctx.stroke();
    // Crossbar
    ctx.beginPath();
    ctx.moveTo(goals.left.x - 5, goals.left.y);
    ctx.lineTo(goals.left.x + goals.left.width + 5, goals.left.y);
    ctx.stroke();
    
    // Right goal frame
    ctx.beginPath();
    ctx.moveTo(goals.right.x, goals.right.y);
    ctx.lineTo(goals.right.x, goals.right.y + goals.right.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(goals.right.x + goals.right.width, goals.right.y);
    ctx.lineTo(goals.right.x + goals.right.width, goals.right.y + goals.right.height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(goals.right.x - 5, goals.right.y);
    ctx.lineTo(goals.right.x + goals.right.width + 5, goals.right.y);
    ctx.stroke();
    
    // Net effect (semi-transparent mesh)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(goals.left.x, goals.left.y, goals.left.width, goals.left.height);
    ctx.fillRect(goals.right.x, goals.right.y, goals.right.width, goals.right.height);
}

function drawBall() {
    // Ball shadow on ground
    ctx.beginPath();
    ctx.ellipse(ball.x, GROUND_Y + 5, ball.radius * 0.8, 5, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fill();
    
    // Ball
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();
    // Highlight
    ctx.beginPath();
    ctx.arc(ball.x - 5, ball.y - 5, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF8DC';
    ctx.fill();
}

function drawPlayers() {
    // Player shadow
    [players.left, players.right].forEach(p => {
        ctx.beginPath();
        ctx.ellipse(p.x, GROUND_Y + 3, 30, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fill();
    });

    // Left player (hemisphere with eyes)
    ctx.beginPath();
    ctx.arc(players.left.x, players.left.y, 30, 0, Math.PI, true);
    ctx.fillStyle = players.left.color;
    ctx.fill();
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(players.left.x - 10, players.left.y - 15, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.left.x + 10, players.left.y - 15, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(players.left.x - 10, players.left.y - 15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.left.x + 10, players.left.y - 15, 3, 0, Math.PI * 2);
    ctx.fill();

    // Right player
    ctx.beginPath();
    ctx.arc(players.right.x, players.right.y, 30, 0, Math.PI, true);
    ctx.fillStyle = players.right.color;
    ctx.fill();
    ctx.strokeStyle = '#2c3e50';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(players.right.x - 10, players.right.y - 15, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.right.x + 10, players.right.y - 15, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(players.right.x - 10, players.right.y - 15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(players.right.x + 10, players.right.y - 15, 3, 0, Math.PI * 2);
    ctx.fill();
}

// ========== PHYSICS & MOVEMENT ==========
function updateBall() {
    ball.x += ball.vx;
    ball.y += ball.vy;
    
    ball.vy += GRAVITY;
    ball.vx *= 0.99;
    
    // Ground bounce
    if (ball.y + ball.radius > GROUND_Y) {
        ball.y = GROUND_Y - ball.radius;
        ball.vy *= -0.7;
    }
    
    // Ceiling bounce (optional)
    if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.vy *= -0.5;
    }
}

function updatePlayers() {
    players.left.vy += GRAVITY;
    players.right.vy += GRAVITY;
    players.left.y += players.left.vy;
    players.right.y += players.right.vy;
    
    // Ground collision for players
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

// ========== COLLISION ==========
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
    
    // Left goal (score for right player)
    if (ball.x - ball.radius < goals.left.x + goals.left.width &&
        ball.y > goals.left.y && ball.y < goals.left.y + goals.left.height) {
        players.right.score++;
        updateScore();
        resetBall();
    }
    // Right goal (score for left player)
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
    } else {
        speed = 0.15;
        reactionDelay = 2;
    }
    
    if (Math.random() < 0.1 * reactionDelay) return;
    
    aiPlayer.y += diffY * speed;
    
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
    drawGround();
    drawGoals();
    
    updateBall();
    updatePlayers();
    checkCollisions();
    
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
        case 'w': jump(players.left); break;
        case 'ArrowUp': if (gameMode === '2p') jump(players.right); break;
        case 'a': players.left.x = Math.max(50, players.left.x - 10); break;
        case 'd': players.left.x = Math.min(canvas.width / 2 - 50, players.left.x + 10); break;
        case 'ArrowLeft': if (gameMode === '2p') players.right.x = Math.max(canvas.width / 2 + 50, players.right.x - 10); break;
        case 'ArrowRight': if (gameMode === '2p') players.right.x = Math.min(canvas.width - 50, players.right.x + 10); break;
    }
});
