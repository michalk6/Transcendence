import { useEffect, useRef, useState } from 'react'
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'
import ConfirmModal from './ConfirmModal'
import UserProfile from './UserProfile'
import { refreshAccessToken, triggerAuthExpired, ensureFreshAccessToken } from '../api'

const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

function findWinningLine(values) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line
    if (values[a] && values[a] === values[b] && values[a] === values[c]) {
      return line
    }
  }
  return null
}

function findLastMove(oldBoard, newBoard) {
  if (!oldBoard) {
    return null
  }
  for (let boardIndex = 0; boardIndex < newBoard.length; boardIndex++) {
    const oldCells = oldBoard[boardIndex].cells
    const newCells = newBoard[boardIndex].cells
    for (let cellIndex = 0; cellIndex < newCells.length; cellIndex++) {
      if (oldCells[cellIndex] !== newCells[cellIndex]) {
        return { boardIndex, cellIndex }
      }
    }
  }
  return null
}

function playerName(players, symbol) {
  const player = players[symbol]
  return player ? player.username : symbol
}

export default function GameBoard({ matchId, mySymbol, userId, spectator, onBack }) {
  const [board, setBoard] = useState(null)
  const [currentPlayer, setCurrentPlayer] = useState(null)
  const [nextBoard, setNextBoard] = useState(null)
  const [winner, setWinner] = useState(null)
  const [turnDeadline, setTurnDeadline] = useState(null)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [error, setError] = useState('')
  const [resultMessage, setResultMessage] = useState('')
  const [showForfeitConfirm, setShowForfeitConfirm] = useState(false)
  const [profileUsername, setProfileUsername] = useState(null)
  const [players, setPlayers] = useState({ X: null, O: null })
  const [lastMove, setLastMove] = useState(null)
  const [reconnectKey, setReconnectKey] = useState(0)
  const socketRef = useRef(null)
  const boardRef = useRef(null)
  const playersRef = useRef({ X: null, O: null })

  const opponentSymbol = mySymbol === 'X' ? 'O' : 'X'
  const opponentJoined = spectator
    ? Boolean(players.X && players.O)
    : Boolean(players[opponentSymbol])

  function updatePlayers(newPlayers) {
    playersRef.current = newPlayers
    setPlayers(newPlayers)
  }

  function applyBoardState(boardState, deadline) {
    const newLastMove = findLastMove(boardRef.current, boardState.board)
    if (newLastMove) {
      setLastMove(newLastMove)
    }
    boardRef.current = boardState.board
    setBoard(boardState.board)
    setCurrentPlayer(boardState.current_player)
    setNextBoard(boardState.next_board)
    setWinner(boardState.winner)
    setTurnDeadline(deadline)
  }

  function describeWin(winningSymbol) {
    if (spectator) {
      return playerName(playersRef.current, winningSymbol) + ' won!'
    }
    return winningSymbol === mySymbol ? 'You won!' : 'You lost.'
  }

  function describeForfeit(forfeitUserId) {
    const currentPlayers = playersRef.current
    if (spectator) {
      const forfeitSymbol = currentPlayers.X && currentPlayers.X.id === forfeitUserId ? 'X' : 'O'
      const otherSymbol = forfeitSymbol === 'X' ? 'O' : 'X'
      return playerName(currentPlayers, forfeitSymbol) + ' forfeited. '
        + playerName(currentPlayers, otherSymbol) + ' wins.'
    }
    if (!currentPlayers[opponentSymbol]) {
      return 'Match cancelled.'
    }
    if (forfeitUserId === userId) {
      return 'You forfeited. Opponent wins.'
    }
    return 'Opponent forfeited. You win!'
  }

  useEffect(() => {
    let socket = null
    let closedByUs = false
    let retryTimer = null

    ensureFreshAccessToken().then((sessionAlive) => {
      if (!sessionAlive || closedByUs) {
        return
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      socket = new WebSocket(
        protocol + '//' + window.location.host + '/ws/games/tictactoe/' + matchId + '/'
      )
      socketRef.current = socket

      socket.onopen = () => {
        setError('')
        if (!spectator && mySymbol === 'O') {
          socket.send(JSON.stringify({ action: 'join' }))
        }
      }

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data)
        if (data.type === 'game_state') {
          updatePlayers(data.players)
          applyBoardState(data.board_state, data.turn_deadline)
        } else if (data.type === 'move_result') {
          applyBoardState(data.board_state, data.turn_deadline)
          if (data.detail === 'winner_X' || data.detail === 'winner_O') {
            setResultMessage(describeWin(data.detail.slice(-1)))
          } else if (data.detail === 'draw') {
            setResultMessage("It's a draw.")
          }
        } else if (data.type === 'player_joined') {
          updatePlayers(data.players)
          setCurrentPlayer(data.current_player)
          setTurnDeadline(data.turn_deadline)
        } else if (data.type === 'user_forfeit') {
          setTurnDeadline(null)
          setResultMessage(describeForfeit(data.user_id))
        } else if (data.type === 'error') {
          if (data.code === 'unauthorized') {
            refreshAccessToken().then((refreshResponse) => {
              if (refreshResponse.ok) {
                setReconnectKey((key) => key + 1)
              } else {
                triggerAuthExpired()
              }
            })
          } else {
            setError(data.detail)
          }
        }
      }

      socket.onclose = (event) => {
        if (closedByUs || event.code === 1000) {
          return
        }
        if (event.code === 4404 || event.code === 4500) {
          setTurnDeadline(null)
          setResultMessage('This match is no longer available.')
          return
        }
        if (event.code >= 4000) {
          return
        }
        setError('Connection lost, reconnecting…')
        retryTimer = setTimeout(() => setReconnectKey((key) => key + 1), 2000)
      }
    })

    return () => {
      closedByUs = true
      clearTimeout(retryTimer)
      if (socket) {
        socket.close()
      }
    }
  }, [matchId, reconnectKey])

  useEffect(() => {
    if (!turnDeadline) {
      setSecondsLeft(null)
      return
    }

    function updateSecondsLeft() {
      const remaining = Math.max(0, Math.round(turnDeadline - Date.now() / 1000))
      setSecondsLeft(remaining)
    }

    updateSecondsLeft()
    const interval = setInterval(updateSecondsLeft, 1000)

    return () => {
      clearInterval(interval)
    }
  }, [turnDeadline])

  function handleCellClick(boardIndex, cellIndex) {
    if (!board) {
      return
    }
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setError('Connection lost, reconnecting…')
      return
    }
    socketRef.current.send(JSON.stringify({
      action: 'make_move',
      next_board: boardIndex,
      next_cell: cellIndex,
    }))
  }

  async function handleConfirmForfeit() {
    setShowForfeitConfirm(false)
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      setError('Connection lost, reconnecting…')
      return
    }
    socketRef.current.send(JSON.stringify({ action: 'forfeit' }))
  }

  function isCellPlayable(boardIndex, cellIndex, smallBoard) {
    if (resultMessage) {
      return false
    }
    if (spectator) {
      return false
    }
    if (!opponentJoined) {
      return false
    }
    if (winner) {
      return false
    }
    if (currentPlayer !== mySymbol) {
      return false
    }
    if (nextBoard !== null && nextBoard !== boardIndex) {
      return false
    }
    if (smallBoard.winner) {
      return false
    }
    if (smallBoard.cells[cellIndex]) {
      return false
    }
    return true
  }

  function winClassSuffix(symbol) {
    if (spectator || symbol === mySymbol) {
      return 'mine'
    }
    return 'opponent'
  }

  function renderPlayerLink(symbol) {
    const player = players[symbol]
    if (!player) {
      return <span className="turn-switch-name">?</span>
    }
    return (
      <button
        type="button"
        className="turn-switch-name turn-switch-link"
        onClick={() => setProfileUsername(player.username)}
      >
        {player.username}
      </button>
    )
  }

  let errorAlert = null
  if (error) {
    errorAlert = <Alert variant="danger" className="py-2 mb-0">{error}</Alert>
  }

  let resultAlert = null
  if (resultMessage) {
    resultAlert = <Alert variant="warning" className="py-2 mb-0">{resultMessage}</Alert>
  }

  let statusLine = 'Loading…'
  if (board && !opponentJoined) {
    statusLine = 'Waiting for opponent to join…'
  } else if (winner === 'draw') {
    statusLine = 'Game over - draw'
  } else if (winner) {
    statusLine = 'Game over - ' + playerName(players, winner) + ' won'
  }

  let turnSwitch = null
  if (board && opponentJoined && !winner) {
    let leftSymbol = mySymbol
    let rightSymbol = opponentSymbol
    let leftLabel = <span className="turn-switch-name">YOU</span>
    if (spectator) {
      leftSymbol = 'X'
      rightSymbol = 'O'
      leftLabel = renderPlayerLink('X')
    }
    turnSwitch = (
      <div className="turn-switch">
        <div className={'turn-switch-side' + (currentPlayer === leftSymbol ? ' turn-switch-active' : '')}>
          {leftLabel} ({leftSymbol})
        </div>
        <div className="turn-switch-vs">vs</div>
        <div className={'turn-switch-side' + (currentPlayer === rightSymbol ? ' turn-switch-active' : '')}>
          {renderPlayerLink(rightSymbol)} ({rightSymbol})
        </div>
      </div>
    )
  }

  let timerBox = null
  if (secondsLeft !== null && !winner) {
    let timerBoxClass = 'timer-box'
    if (secondsLeft <= 10) {
      timerBoxClass += ' timer-box-urgent'
    }
    timerBox = <div className={timerBoxClass}>{secondsLeft}s</div>
  }

  let boardContent = null
  if (board) {
    let boardWinningLine = null
    if (winner && winner !== 'draw') {
      boardWinningLine = findWinningLine(board.map((smallBoard) => smallBoard.winner))
    }

    boardContent = (
      <div className="ultimate-board">
        {board.map((smallBoard, boardIndex) => {
          let smallBoardClass = 'small-board'
          let isActiveBoard = nextBoard === boardIndex
          if (nextBoard === null && !smallBoard.winner) {
            isActiveBoard = true
          }
          if (isActiveBoard && !winner) {
            smallBoardClass += ' small-board-active'
          }
          if (smallBoard.winner) {
            smallBoardClass += ' small-board-finished'
          }
          if (boardWinningLine && boardWinningLine.includes(boardIndex)) {
            smallBoardClass += ' small-board-win-' + winClassSuffix(winner)
          }

          let smallBoardWinningLine = null
          if (smallBoard.winner && smallBoard.winner !== 'draw') {
            smallBoardWinningLine = findWinningLine(smallBoard.cells)
          }

          return (
            <div key={boardIndex} className={smallBoardClass}>
              {smallBoard.cells.map((cellValue, cellIndex) => {
                let cellClass = 'board-cell'
                if (smallBoardWinningLine && smallBoardWinningLine.includes(cellIndex)) {
                  cellClass += ' board-cell-win-' + winClassSuffix(smallBoard.winner)
                }
                if (lastMove && lastMove.boardIndex === boardIndex && lastMove.cellIndex === cellIndex) {
                  cellClass += ' board-cell-last-move'
                }
                return (
                  <button
                    key={cellIndex}
                    type="button"
                    className={cellClass}
                    disabled={!isCellPlayable(boardIndex, cellIndex, smallBoard)}
                    onClick={() => handleCellClick(boardIndex, cellIndex)}
                  >
                    {cellValue}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="d-flex flex-column align-items-center">
      <div className="d-flex justify-content-between w-100 mb-3">
        <Button variant="outline-secondary" size="sm" onClick={onBack}>
          ← {spectator ? 'Back to live matches' : 'Back to lobby'}
        </Button>
        {!spectator && !winner && !resultMessage && board && (
          <Button
            variant="outline-danger"
            size="sm"
            onClick={() => setShowForfeitConfirm(true)}
          >
            {opponentJoined ? 'Forfeit' : 'Cancel match'}
          </Button>
        )}
      </div>

      <div className="text-body-secondary small">
        Match #{matchId}
        {spectator && <span className="fst-italic ms-1">(spectating)</span>}
      </div>

      {turnSwitch ? (
        <div className="d-flex flex-wrap justify-content-center align-items-center gap-2 mb-1">
          {turnSwitch}
          {timerBox}
        </div>
      ) : (
        <div className="fs-5 fw-bold mb-1">{statusLine}</div>
      )}

      {resultAlert}
      {errorAlert}

      {boardContent}

      {!spectator && (
        <ConfirmModal
          show={showForfeitConfirm}
          title={opponentJoined ? 'Forfeit match' : 'Cancel match'}
          body={
            opponentJoined
              ? <p>Give up this match? The other player will win.</p>
              : <p>Cancel this match? Nobody has joined yet.</p>
          }
          confirmLabel={opponentJoined ? 'Forfeit' : 'Cancel match'}
          onConfirm={handleConfirmForfeit}
          onCancel={() => setShowForfeitConfirm(false)}
        />
      )}

      <UserProfile
        username={profileUsername}
        onClose={() => setProfileUsername(null)}
      />
    </div>
  )
}
