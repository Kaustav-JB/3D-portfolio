import { useEffect, useRef, useState } from 'react'

const COLS = 10
const ROWS = 14
const BASE_TICK_MS = 520
const MIN_TICK_MS = 160
const COLORS = ['var(--ink)', 'var(--acid)', 'var(--orange)']
const HIGH_SCORE_KEY = 'kjb-tetris-high-score'
const LINE_POINTS = [0, 100, 300, 500, 800]

const SHAPES = [
  [[0, 0], [0, 1], [0, 2], [0, 3]], // I
  [[0, 0], [0, 1], [1, 0], [1, 1]], // O
  [[0, 0], [0, 1], [0, 2], [1, 1]], // T
  [[1, 0], [1, 1], [0, 1], [0, 2]], // S
  [[0, 0], [0, 1], [1, 1], [1, 2]], // Z
  [[0, 0], [1, 0], [1, 1], [1, 2]], // J
  [[0, 2], [1, 0], [1, 1], [1, 2]], // L
]

function emptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null))
}

function randomPiece() {
  const shapeIndex = Math.floor(Math.random() * SHAPES.length)
  const cells = SHAPES[shapeIndex]
  const width = Math.max(...cells.map(([, col]) => col)) + 1
  return {
    cells,
    color: COLORS[shapeIndex % COLORS.length],
    row: 0,
    col: Math.floor(Math.random() * (COLS - width + 1)),
  }
}

// 90° clockwise within the shape's own bounding box — no wall kicks, a blocked rotation is skipped.
function rotateCells(cells) {
  const maxRow = Math.max(...cells.map(([row]) => row))
  return cells.map(([row, col]) => [col, maxRow - row])
}

function collides(board, cells, row, col) {
  return cells.some(([dr, dc]) => {
    const r = row + dr
    const c = col + dc
    if (r >= ROWS || c < 0 || c >= COLS) return true
    return r >= 0 && board[r][c]
  })
}

function lockPiece(board, piece) {
  const next = board.map((row) => row.slice())
  piece.cells.forEach(([dr, dc]) => {
    const r = piece.row + dr
    const c = piece.col + dc
    if (r >= 0 && r < ROWS) next[r][c] = piece.color
  })
  return next
}

function clearLines(board) {
  const kept = board.filter((row) => row.some((cell) => !cell))
  const linesCleared = ROWS - kept.length
  const fresh = Array.from({ length: linesCleared }, () => Array(COLS).fill(null))
  return { board: [...fresh, ...kept], linesCleared }
}

function newGame(status) {
  return { board: emptyBoard(), piece: randomPiece(), score: 0, lines: 0, status }
}

function softDrop(state) {
  if (state.status !== 'playing') return state

  const nextRow = state.piece.row + 1
  if (!collides(state.board, state.piece.cells, nextRow, state.piece.col)) {
    return { ...state, piece: { ...state.piece, row: nextRow } }
  }

  const { board, linesCleared } = clearLines(lockPiece(state.board, state.piece))
  const piece = randomPiece()
  const score = state.score + LINE_POINTS[linesCleared]
  const lines = state.lines + linesCleared

  if (collides(board, piece.cells, piece.row, piece.col)) {
    return { ...state, board, score, lines, status: 'over' }
  }
  return { ...state, board, piece, score, lines }
}

function hardDrop(state) {
  if (state.status !== 'playing') return state
  let row = state.piece.row
  while (!collides(state.board, state.piece.cells, row + 1, state.piece.col)) row += 1
  return softDrop({ ...state, piece: { ...state.piece, row } })
}

function moveHorizontal(state, dx) {
  if (state.status !== 'playing') return state
  const col = state.piece.col + dx
  if (collides(state.board, state.piece.cells, state.piece.row, col)) return state
  return { ...state, piece: { ...state.piece, col } }
}

function rotate(state) {
  if (state.status !== 'playing') return state
  const cells = rotateCells(state.piece.cells)
  if (collides(state.board, cells, state.piece.row, state.piece.col)) return state
  return { ...state, piece: { ...state.piece, cells } }
}

function readHighScore() {
  try {
    return Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0
  } catch {
    return 0
  }
}

function writeHighScore(score) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(score))
  } catch {
    // localStorage unavailable (private mode, quota) — the score just won't persist
  }
}

export function TetrisScene() {
  const [state, setState] = useState(() => newGame('idle'))
  const [highScore, setHighScore] = useState(readHighScore)
  const boardRef = useRef(null)

  useEffect(() => {
    if (state.score > highScore) {
      setHighScore(state.score)
      writeHighScore(state.score)
    }
  }, [state.score, highScore])

  useEffect(() => {
    if (state.status !== 'playing') return
    const speed = Math.max(MIN_TICK_MS, BASE_TICK_MS - Math.floor(state.lines / 4) * 45)
    const timer = setInterval(() => setState(softDrop), speed)
    return () => clearInterval(timer)
  }, [state.status, state.lines])

  function startGame() {
    setState(newGame('playing'))
    boardRef.current?.focus()
  }

  function handleKeyDown(event) {
    if (state.status !== 'playing') {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        startGame()
      }
      return
    }

    // Only while this board holds focus — page scrolling stays untouched everywhere else.
    if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(event.key)) {
      event.preventDefault()
    }

    if (event.key === 'ArrowLeft') setState((prev) => moveHorizontal(prev, -1))
    if (event.key === 'ArrowRight') setState((prev) => moveHorizontal(prev, 1))
    if (event.key === 'ArrowDown') setState(softDrop)
    if (event.key === 'ArrowUp') setState(rotate)
    if (event.key === ' ') setState(hardDrop)
  }

  const displayBoard = state.board.map((row) => row.slice())
  if (state.status === 'playing') {
    state.piece.cells.forEach(([dr, dc]) => {
      const r = state.piece.row + dr
      const c = state.piece.col + dc
      if (r >= 0 && r < ROWS && c >= 0 && c < COLS) displayBoard[r][c] = state.piece.color
    })
  }

  return (
    <div className="hero-tetris-wrap">
      <div
        ref={boardRef}
        className="hero-tetris"
        tabIndex={0}
        role="application"
        aria-label="Tetris mini-game. Arrow keys to move and rotate, space to drop."
        onKeyDown={handleKeyDown}
        onClick={() => (state.status === 'playing' ? boardRef.current?.focus() : startGame())}
      >
        <div
          className="hero-tetris-grid"
          style={{
            gridTemplateColumns: `repeat(${COLS}, 1fr)`,
            gridTemplateRows: `repeat(${ROWS}, 1fr)`,
          }}
        >
          {displayBoard.map((row, r) =>
            row.map((color, c) => (
              <div
                key={`${r}-${c}`}
                className={`hero-tetris-cell${color ? ' filled' : ''}`}
                style={color ? { background: color } : undefined}
              />
            )),
          )}
        </div>

        {state.status !== 'playing' && (
          <div className="hero-tetris-overlay">
            {state.status === 'over' ? (
              <>
                <strong>Game over</strong>
                <span className="hero-tetris-final">
                  {state.score.toLocaleString()} pts
                  {state.score > 0 && state.score >= highScore ? ' · new best' : ''}
                </span>
                <span className="hero-tetris-cta">Click to play again</span>
              </>
            ) : (
              <>
                <strong>Tetris</strong>
                <span className="hero-tetris-cta">Click to play</span>
              </>
            )}
            <span className="hero-tetris-hint">← → move · ↑ rotate · ↓ soft · space drop</span>
          </div>
        )}
      </div>

      <div className="hero-tetris-score">
        <span>
          Score <b>{state.score.toLocaleString()}</b>
        </span>
        <span>
          Best <b>{highScore.toLocaleString()}</b>
        </span>
      </div>
    </div>
  )
}
