/*
The Odin Project - Tic Tac Toe

Gameboard: stores the array and validates moves.
Player factory: creates player objects.
GameController: controls turns, applies moves, checks win/tie, switches players.
DisplayController: renders the board and handles DOM events.

*/

const createPlayer = (name, mark) => {
  return {
    name,
    mark,
  };
};

const Gameboard = (() => {
  let board = ["", "", "", "", "", "", "", "", ""];

  // Current state of the board
  const getBoard = () => board;

  // Update board
  const setCell = (mark, index) => {
    board[index] = mark;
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
  // Decide opening player
  const opener = () => {
    return Math.floor(Math.random() * 2) === 0 ? player : computer;
  };

  // Switch player
  const switchPlayer = () => {
    activePlayer = activePlayer === player ? computer : player;
  };

  // Validate move
  const isValidMove = (index) => {
    const board = Gameboard.getBoard();
    return board[index] === "";
  };

  // Place marker
  const placeMarker = (index) => {
    if (!isValidMove(index)) return;
    Gameboard.setCell(activePlayer.mark, index);
  };

  // Check for win
  const checkWin = () => {
    const board = Gameboard.getBoard();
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
      pattern.every((index) => board[index] === activePlayer.mark),
    );
  };

  // Check for tie
  const checkTie = () => {
    const board = Gameboard.getBoard();
    return board.every((cell) => cell !== "") && !checkWin();
  };

  // End game
  const endGame = () => {
    if (checkWin()) return `${activePlayer.name} wins!`;
    if (checkTie()) return "It's a tie!";
  };

  return { opener, switchPlayer, placeMarker, checkWin, checkTie };
})();

const player = createPlayer("Player", "X");
const computer = createPlayer("Computer", "O");
let activePlayer = GameController.opener();

GameController.placeMarker(0);
GameController.placeMarker(1);
GameController.placeMarker(2);

console.log(GameController.checkWin());
