export default function RulesBoard({ boards, activeBoards, lastMove }) {
  return (
    <div className="ultimate-board rules-board">
      {Array.from({ length: 9 }).map((_, boardIndex) => {
        const smallBoard = boards[boardIndex] || {}
        const cells = smallBoard.cells || {}

        let smallBoardClass = 'small-board'
        if (activeBoards.includes(boardIndex)) {
          smallBoardClass += ' small-board-active'
        }
        if (smallBoard.winner) {
          smallBoardClass += ' small-board-finished'
        }
        if (smallBoard.highlight) {
          smallBoardClass += ' small-board-win-' + smallBoard.highlight
        }

        return (
          <div key={boardIndex} className={smallBoardClass}>
            {Array.from({ length: 9 }).map((_, cellIndex) => {
              let cellClass = 'board-cell'
              if (smallBoard.highlight && smallBoard.winLine && smallBoard.winLine.includes(cellIndex)) {
                cellClass += ' board-cell-win-' + smallBoard.highlight
              }
              if (lastMove && lastMove[0] === boardIndex && lastMove[1] === cellIndex) {
                cellClass += ' board-cell-last-move'
              }
              return (
                <div key={cellIndex} className={cellClass}>
                  {cells[cellIndex] || ''}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
