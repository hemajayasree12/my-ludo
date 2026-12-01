// ========================================
// 1. GAME SETTINGS
// ========================================
const colors = ["red", "green", "yellow", "blue"];
const starts = [0, 13, 26, 39];
const safeSquares = [0, 8, 13, 21, 26, 34, 39, 47];
const board = document.getElementById("board");
let players = [];
let currentPlayer = 0;
let diceValue = 0;
let canMove = false;
let gameOver = false;
// Token positions:
// -1 = Home
// 0 to 51 = Main track
// 52 to 57 = Finishing lane
// 57 = Finished at centre
// ========================================
// 2. MAIN BOARD TRACK
// ========================================
const track = [
    [6,1],[6,2],[6,3],[6,4],[6,5],
    [5,6],[4,6],[3,6],[2,6],[1,6],
    [0,6],[0,7],[0,8],
    [1,8],[2,8],[3,8],[4,8],[5,8],
    [6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
    [7,14],[8,14],
    [8,13],[8,12],[8,11],[8,10],[8,9],
    [9,8],[10,8],[11,8],[12,8],[13,8],
    [14,8],[14,7],[14,6],
    [13,6],[12,6],[11,6],[10,6],[9,6],
    [8,5],[8,4],[8,3],[8,2],[8,1],
    [8,0],[7,0],[6,0]];
// ========================================
// 3. PLAYER HOME POSITIONS
// ========================================
const homes = {
    red: [
        [1,1],[1,4],[4,1],[4,4]],
    green: [
        [1,10],[1,13],[4,10],[4,13]],
    yellow: [
        [10,10],[10,13],[13,10],[13,13]],
    blue: [
        [10,1],[10,4],[13,1],[13,4]]
};
// ========================================
// 4. FINISHING LANES
// ========================================
const finishLanes = {
    red: [
        [7,1],[7,2],[7,3],
        [7,4],[7,5],[7,6]
    ],
    green: [
        [1,7],[2,7],[3,7],
        [4,7],[5,7],[6,7]
    ],
    yellow: [
        [7,13],[7,12],[7,11],
        [7,10],[7,9],[7,8]
    ],
    blue: [
        [13,7],[12,7],[11,7],
        [10,7],[9,7],[8,7]
    ]
};
// ========================================
// 5. CREATE BOARD
// ========================================
function createBoard() {
    board.innerHTML = "";
    for (let r = 0; r < 15; r++) {
        for (let c = 0; c < 15; c++) {
            const cell = document.createElement("div");
            cell.className = "cell";
            cell.id = `cell-${r}-${c}`;
            // Player home areas
            if (r < 6 && c < 6)
                cell.classList.add("red-home");
            if (r < 6 && c > 8)
                cell.classList.add("green-home");
            if (r > 8 && c > 8)
                cell.classList.add("yellow-home");
            if (r > 8 && c < 6)
                cell.classList.add("blue-home");
            // Home token spaces
            Object.entries(homes).forEach(([color, positions]) => {
                if (positions.some(p => p[0] === r && p[1] === c)) {
                    cell.classList.add("home-spot");
                }
            });
            // Main track
            const trackIndex = track.findIndex(
                p => p[0] === r && p[1] === c
            );
            if (trackIndex !== -1) {
                cell.classList.add("path");
                if (safeSquares.includes(trackIndex)) {
                    cell.classList.add("safe");
                    cell.textContent = "★";
                }
            }
            // Finishing lanes
            Object.entries(finishLanes).forEach(([color, positions]) => {
                if (positions.some(p => p[0] === r && p[1] === c)) {
                    cell.classList.add(color + "-lane");
                }
            });
            // Winning centre
            if (r >= 6 && r <= 8 && c >= 6 && c <= 8) {
                cell.classList.add("center");
                if (r === 7 && c === 7) {
                    cell.textContent = "🏆";
                }
            }
            board.appendChild(cell);
        }
    }
}
// ========================================
// 6. START OR RESTART GAME
// ========================================
function restartGame() {
    players = colors.map(color => ({
        color: color,
        tokens: [-1, -1, -1, -1]
    }));
    currentPlayer = 0;
    diceValue = 0;
    canMove = false;
    gameOver = false;
    document.getElementById("dice").textContent = "🎲";
    document.getElementById("message").textContent =
        "Roll a 6 to bring your coin out!";
    createBoard();
    renderTokens();
    updateTurn();
}
// ========================================
// 7. UPDATE PLAYER TURN
// ========================================
function updateTurn() {
    document.getElementById("turn").textContent =
        colors[currentPlayer].toUpperCase() + " PLAYER'S TURN";
}
// ========================================
// 8. GET TOKEN POSITION
// ========================================
function getTokenCell(playerIndex, position, tokenIndex) {
    const color = colors[playerIndex];
    // Token inside home
    if (position === -1) {
        const [r, c] = homes[color][tokenIndex];
        return document.getElementById(`cell-${r}-${c}`);
    }
    // Token on main track
    if (position < 52) {
        const trackIndex =
            (starts[playerIndex] + position) % 52;
        const [r, c] = track[trackIndex];
        return document.getElementById(`cell-${r}-${c}`);
    }
    // Token inside finishing lane
    const finishIndex = position - 52;
    const [r, c] = finishLanes[color][finishIndex];
    return document.getElementById(`cell-${r}-${c}`);
}
// ========================================
// 9. DISPLAY PLAYER TOKENS
// ========================================
function renderTokens() {
    document.querySelectorAll(".token").forEach(token => {
        token.remove();
    });
    players.forEach((player, p) => {
        player.tokens.forEach((position, t) => {
            const cell = getTokenCell(p, position, t);
            if (!cell) return;
            const token = document.createElement("div");
            token.className = "token " + player.color;
            token.textContent = t + 1;
            token.title = player.color + " coin " + (t + 1);
            // Highlight movable tokens
            if (p === currentPlayer && canMove && isMovable(p, t)) {
                token.classList.add("selectable");
            }
            // Click to move token
            token.onclick = () => moveToken(p, t);
            cell.appendChild(token);
        });
    });
}
// ========================================
// 10. CHECK IF TOKEN CAN MOVE
// ========================================
function isMovable(playerIndex, tokenIndex) {
    const position = players[playerIndex].tokens[tokenIndex];
    // Already finished
    if (position === 57) return false;
    // Token is inside home
    if (position === -1) {
        return diceValue === 6;
    }
    // Check exact finishing position
    return position + diceValue <= 57;
}
// ========================================
// 11. ROLL DICE
// ========================================
function rollDice() {
    if (gameOver || canMove) return;
    diceValue = Math.floor(Math.random() * 6) + 1;
    const diceFaces = [
        "⚀","⚁","⚂","⚃","⚄","⚅"
    ];
    document.getElementById("dice").textContent =
        diceFaces[diceValue - 1];
    const player = players[currentPlayer];
    const hasMove = player.tokens.some((position, t) =>
        isMovable(currentPlayer, t)
    );
    // No valid moves
    if (!hasMove) {
        document.getElementById("message").textContent =
            "No valid move! Next player's turn.";
        setTimeout(nextTurn, 900);
        return;
    }
    canMove = true;
    document.getElementById("message").textContent =
        "You rolled " + diceValue +
        "! Select a highlighted coin.";
    renderTokens();
}
// ========================================
// 12. CAPTURE OPPONENT COINS
// ========================================
function captureOpponent(playerIndex, position) {
    if (position >= 52) return;
    const globalPosition =
        (starts[playerIndex] + position) % 52;
    // Safe squares cannot be captured
    if (safeSquares.includes(globalPosition)) return;
    players.forEach((opponent, opponentIndex) => {
        if (opponentIndex === playerIndex) return;
        opponent.tokens.forEach((opponentPosition, tokenIndex) => {
            if (opponentPosition < 0 || opponentPosition >= 52) {
                return;
            }
            const opponentGlobal =
                (starts[opponentIndex] + opponentPosition) % 52;
            if (opponentGlobal === globalPosition) {
                opponent.tokens[tokenIndex] = -1;
                document.getElementById("message").textContent =
                    "🎯 You captured an opponent's coin!";
            }
        });
    });
}
// ========================================
// 13. MOVE PLAYER TOKEN
// ========================================
function moveToken(playerIndex, tokenIndex) {
    if (gameOver || !canMove) return;
    if (playerIndex !== currentPlayer) return;
    if (!isMovable(playerIndex, tokenIndex)) return;
    const player = players[playerIndex];
    let position = player.tokens[tokenIndex];
    // Bring token out of home
    if (position === -1) {
        position = 0;
    } else
 {
        position += diceValue;
    }
    // Save new position
    player.tokens[tokenIndex] = position;
    // Capture opponent
    captureOpponent(playerIndex, position);
    canMove = false;
    renderTokens();
    // ====================================
    // 14. CHECK WINNING CONDITION
    // ====================================
    if (player.tokens.every(pos => pos === 57)) {
        gameOver = true;
        document.getElementById("message").textContent =
            "🏆 " + player.color.toUpperCase() +
            " PLAYER WINS THE GAME! 🏆";
        document.getElementById("turn").textContent =
            "GAME OVER";
        return;
    }
    // ====================================
    // 15. EXTRA TURN AFTER ROLLING 6
    // ====================================
    if (diceValue === 6) {
        document.getElementById("message").textContent =
            "🎉 You rolled a 6! Play again.";

        renderTokens();
        return;
    }
    nextTurn();
}
// ========================================
// 16. NEXT PLAYER TURN
// ========================================
function nextTurn() {
    canMove = false;
    currentPlayer = (currentPlayer + 1) % 4;
    updateTurn();
    renderTokens();
    if (!gameOver) {
    document.getElementById("message").textContent =
            "Roll the dice to play!";
    }
}
// ========================================
// 17. START GAME
// ========================================
restartGame();
