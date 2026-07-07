/*
The Odin Project - Tic Tac Toe

Gameboard: stores the array and validates moves.
Player factory: creates player objects.
GameController: controls turns, applies moves, checks win/tie, switches players.
DisplayController: renders the board and handles DOM events.

*/

const createPlayer = (name, marker) => {
  return {
    name,
    marker,
  };
};

const Gameboard = (() => {
  let board = ["", "", "", "", "", "", "", "", ""];

  // Current state of the board
  const getBoard = () => board;

  // Update board
  const setCell = (marker, index) => {
    board[index] = marker;
  };

  // Reset board
  const resetBoard = () => {
    board = ["", "", "", "", "", "", "", "", ""];
  };

  return {
    getBoard,
    setCell,
    resetBoard,
  };
})();

const GameController = (() => {
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  let gameSession = 0;

  const beginGame = () => {
    gameSession += 1;
    return gameSession;
  };

  const isValidMove = (index) => {
    const board = Gameboard.getBoard();
    return board[index] === "";
  };

  // Place marker
  const placeMarker = (index) => {
    if (!isValidMove(index)) return false;
    Gameboard.setCell(activePlayer.marker, index);
    return true;
  };

  // Check for win
  const checkWin = (board = Gameboard.getBoard(), marker = activePlayer.marker) => {
    const winPatterns = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8], // rows
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8], // columns
      [0, 4, 8],
      [2, 4, 6], // diagonals
    ];

    return winPatterns.some((pattern) =>
      pattern.every((index) => board[index] === marker),
    );
  };

  const wouldWin = (marker, index) => {
    const board = Gameboard.getBoard();
    board[index] = marker; // Temporarily place marker
    const result = checkWin(board, marker);
    board[index] = ""; // Reset cell
    return result;
  };

  // Check for tie
  const checkTie = () => {
    const board = Gameboard.getBoard();
    return board.every((cell) => cell !== "") && !checkWin();
  };

  const endGameIfNeeded = () => {
    if (checkWin()) {
      DisplayController.setStatus({
        gameText: `${activePlayer.name} wins!`,
        turnText: "",
      });
      return true;
    }

    if (checkTie()) {
      DisplayController.setStatus({
        gameText: "It's a tie!",
        turnText: "",
      });
      return true;
    }

    return false;
  };

  // Play round
  const playRound = async (session = gameSession) => {
    if (session !== gameSession) return;

    if (activePlayer === computer) {
      DisplayController.setStatus({ turnText: "Computer is thinking..." });
      await delay(700);
      if (session !== gameSession) return;
      computerPlay();
      DisplayController.renderBoard();
    } else {
      DisplayController.setStatus({ turnText: `${activePlayer.name}'s turn` });
      const index = await DisplayController.waitForPlayerMove();
      if (session !== gameSession || index === null) return;
      placeMarker(index);
      DisplayController.renderBoard();
    }

    if (session !== gameSession || endGameIfNeeded()) return;

    switchPlayer();
    DisplayController.setPlayerStatus();
    return playRound(session);
  };

  // Reset game
  const resetGame = () => {
    player.marker = "";
    computer.marker = "";
    activePlayer = null;
    gameSession += 1;
    Gameboard.resetBoard();
    DisplayController.cancelPendingMove();
    DisplayController.setStatus({ turnText: "", gameText: "" });
  };

  // Decide opening player
  const opener = () => {
    return Math.floor(Math.random() * 2) === 0 ? player : computer;
  };

  // Switch player
  const switchPlayer = () => {
    activePlayer = activePlayer === player ? computer : player;
  };

  return {
    opener,
    switchPlayer,
    placeMarker,
    checkWin,
    wouldWin,
    checkTie,
    resetGame,
    playRound,
    beginGame,
    isValidMove,
  };
})();

// Computer play logic
const computerPlay = () => {
  const board = Gameboard.getBoard();
  const emptyCells = board.reduce(
    (acc, cell, index) => (cell === "" ? [...acc, index] : acc),
    [],
  );

  // Play winning move if available
  for (let i of emptyCells) {
    if (GameController.wouldWin(computer.marker, i)) {
      GameController.placeMarker(i);
      return;
    }
  }

  // Block player win
  for (let i of emptyCells) {
    if (GameController.wouldWin(player.marker, i)) {
      GameController.placeMarker(i);
      return;
    }
  }

  // Place marker in random empty cell
  GameController.placeMarker(
    emptyCells[Math.floor(Math.random() * emptyCells.length)],
  );
};

const DisplayController = (() => {
  const boardHTML = document.querySelector(".board");
  const cellHTML = document.querySelectorAll(".cell");
  const markerBtnContainer = document.querySelector(".marker-buttons");
  const resetGame = document.querySelector("#reset-game");
  const markerLabel = document.querySelector(".panel .label");
  const turnStatusLabel = document.querySelector("#turn-text");
  const gameStatusLabel = document.querySelector("#game-text");

  let playerMoveHandler = null;
  let playerMoveResolve = null;

  const setStatus = ({ turnText, gameText } = {}) => {
    if (turnText !== undefined) {
      turnStatusLabel.textContent = turnText;
    }

    if (gameText !== undefined) {
      gameStatusLabel.textContent = gameText;
    }
  };

  const finishPendingMove = (value) => {
    if (playerMoveHandler) {
      boardHTML.removeEventListener("click", playerMoveHandler);
      playerMoveHandler = null;
    }

    if (playerMoveResolve) {
      const resolve = playerMoveResolve;
      playerMoveResolve = null;
      resolve(value);
    }
  };

  const cancelPendingMove = () => {
    finishPendingMove(null);
  };

  const waitForPlayerMove = () =>
    new Promise((resolve) => {
      finishPendingMove(null);
      playerMoveResolve = resolve;

      playerMoveHandler = (event) => {
        const cell = event.target.closest(".cell");
        if (!cell || activePlayer !== player) return;

        const index = Number(cell.id);
        if (!GameController.isValidMove(index)) return;

        finishPendingMove(index);
      };

      boardHTML.addEventListener("click", playerMoveHandler);
    });

  // Reset the game
  resetGame.addEventListener("click", () => {
    GameController.resetGame();
    markerBtnContainer.style.display = "flex";
    markerLabel.textContent = "Choose your marker";
    setStatus({ turnText: "", gameText: "" });
    renderBoard(Gameboard.getBoard());
  });

  // Render the board
  const renderBoard = (board = Gameboard.getBoard()) => {
    board.forEach((cell, index) => {
      cellHTML[index].textContent = cell;
    });
  };

  // Player marker selection
  markerBtnContainer.addEventListener("click", (event) => {
    if (event.target.id === "choose-x") {
      player.marker = "X";
      computer.marker = "O";
      markerLabel.textContent = "You are X";
    }

    if (event.target.id === "choose-o") {
      player.marker = "O";
      computer.marker = "X";
      markerLabel.textContent = "You are O";
    }

    if (!player.marker) return;

    markerBtnContainer.style.display = "none";
    setStatus({ gameText: "Game in progress" });
    activePlayer = GameController.opener();
    setPlayerStatus();
    const session = GameController.beginGame();
    GameController.playRound(session);
  });

  // Set active player status
  const setPlayerStatus = () => {
    if (!activePlayer) {
      setStatus({ turnText: "" });
      return;
    }

    setStatus({ turnText: `${activePlayer.name}'s turn` });
  };

  return {
    renderBoard,
    setPlayerStatus,
    setStatus,
    waitForPlayerMove,
    cancelPendingMove,
    turnStatusLabel,
    gameStatusLabel,
  };
})();

// Instantiate players and start the game
const player = createPlayer("Player", "");
const computer = createPlayer("Computer", "");
let activePlayer = null;
