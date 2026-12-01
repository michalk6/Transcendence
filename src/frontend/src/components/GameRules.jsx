import Modal from 'react-bootstrap/Modal'
import RulesBoard from './RulesBoard'

const FORCED_MOVE_EXAMPLE = {
  boards: {
    0: { cells: { 4: 'O' } },
    2: { cells: { 0: 'X' } },
    4: { cells: { 0: 'O', 2: 'X', 4: 'X' } },
    6: { cells: { 8: 'O' } },
  },
  activeBoards: [2],
  lastMove: [4, 2],
}

const FREE_CHOICE_EXAMPLE = {
  boards: {
    0: { cells: { 4: 'O', 2: 'X' } },
    2: {
      cells: { 0: 'X', 4: 'X', 8: 'X', 1: 'O', 3: 'O' },
      winner: 'X',
      winLine: [0, 4, 8],
      highlight: 'mine',
    },
    4: { cells: { 0: 'O', 2: 'X', 6: 'O' } },
    8: { cells: { 2: 'O', 4: 'X' } },
  },
  activeBoards: [0, 1, 3, 4, 5, 6, 7, 8],
  lastMove: [8, 2],
}

const MATCH_WIN_EXAMPLE = {
  boards: {
    0: {
      cells: { 0: 'X', 1: 'X', 2: 'X', 4: 'O', 8: 'O' },
      winner: 'X',
      winLine: [0, 1, 2],
      highlight: 'mine',
    },
    1: { cells: { 0: 'O', 4: 'X', 6: 'O' } },
    2: {
      cells: { 2: 'O', 4: 'O', 6: 'O', 0: 'X', 8: 'X' },
      winner: 'O',
    },
    4: {
      cells: { 0: 'X', 4: 'X', 8: 'X', 2: 'O', 6: 'O' },
      winner: 'X',
      winLine: [0, 4, 8],
      highlight: 'mine',
    },
    5: { cells: { 1: 'X', 3: 'O' } },
    6: { cells: { 4: 'O', 2: 'X' } },
    8: {
      cells: { 2: 'X', 5: 'X', 8: 'X', 0: 'O', 4: 'O' },
      winner: 'X',
      winLine: [2, 5, 8],
      highlight: 'mine',
    },
  },
  activeBoards: [],
  lastMove: [8, 8],
}

export default function GameRules({ show, onClose }) {
  return (
    <Modal show={show} onHide={onClose} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>How to play</Modal.Title>
      </Modal.Header>
      <Modal.Body className="rules-text">
        <h2 className="fs-6 fw-bold">The board</h2>
        <p>
          The game is played on a large 3x3 grid made of nine small tic-tac-toe boards.
          You play as X or O, and your symbol is shown next to your name during the match.
          Who moves first is decided at random when the second player joins.
        </p>

        <h2 className="fs-6 fw-bold mt-3">Where you can move</h2>
        <p>
          The cell you pick decides where your opponent has to play next. For example, if
          you place your mark in the top-right cell of any small board, your opponent must
          play their next move in the top-right small board. The board you are allowed to
          play in is highlighted.
        </p>
        <RulesBoard {...FORCED_MOVE_EXAMPLE} />
        <p className="small text-body-secondary text-center">
          X has just played in the top-right cell of the middle board (yellow frame), so O
          must now play in the top-right board.
        </p>
        <p>
          If you are sent to a small board that is already finished, you may play in any
          small board that is still open.
        </p>
        <RulesBoard {...FREE_CHOICE_EXAMPLE} />
        <p className="small text-body-secondary text-center">
          O has just played in the top-right cell of the bottom-right board, which would send
          X to the top-right board. That board is already won by X, so X may play in any
          open board.
        </p>

        <h2 className="fs-6 fw-bold mt-3">Winning</h2>
        <ul>
          <li>Get three of your marks in a row on a small board to win that board.</li>
          <li>A small board that fills up with no winner counts for nobody.</li>
          <li>Win three small boards in a row, column, or diagonal to win the match.</li>
          <li>If every small board is finished and nobody has three in a row, the match is a draw.</li>
        </ul>
        <RulesBoard {...MATCH_WIN_EXAMPLE} />
        <p className="small text-body-secondary text-center">
          X has won three small boards along the diagonal, so X wins the match. The
          top-right board won by O does not change the result.
        </p>

        <h2 className="fs-6 fw-bold mt-3">Time limit and forfeit</h2>
        <p className="mb-0">
          You have 60 seconds for each move. If the timer runs out, you lose the match.
          You can also forfeit at any time, which gives the win to your opponent. Every
          win counts towards your place in the ranking.
        </p>
      </Modal.Body>
    </Modal>
  )
}
