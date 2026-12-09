/** Offset-row grid that fills the board: the biggest cell at which everyone fits without scrolling. */
import { COMPACT_W, MAX_CELL } from './bubbleMetrics'

/** Below this cell size names are unreadable, so the board drops them. */
const MIN_NAMED = 70
/** Stars hang a little below the last row. */
const BOTTOM = 6

export interface Grid {
  /** No names, one + bubble, honeycomb. */
  compact: boolean
  cell: number
  cols: number
  /** Distance between neighbours in a row, and between row centres. */
  pitchX: number
  pitch: number
  height: number
}

function fit(count: number, width: number, height: number, compact: boolean): Grid {
  const room = height - BOTTOM
  // Honeycomb rows interlock; named rows may not, or circles would cover the names above.
  const step = compact ? 0.866 : 1
  let cell = 0
  let cols = 1
  for (let c = 1; c <= 80; c++) {
    const rows = Math.ceil(count / c)
    // Odd rows are shifted by half a cell.
    const size = Math.min(width / (c + 0.5), room / ((rows - 1) * step + 1), MAX_CELL)
    if (size > cell) {
      cell = size
      cols = c
    }
  }
  cell = Math.max(1, Math.floor(cell))
  const rows = Math.ceil(count / cols)
  // Spare room spreads the bubbles out, up to a limit.
  const spread = compact ? 1 : 1.3
  const pitch = Math.max(cell * step, Math.min(cell * spread, (room - cell) / Math.max(rows - 1, 1)))
  const pitchX = Math.max(cell, Math.min(cell * spread, width / (cols + 0.5)))
  return { compact, cell, cols, pitchX, pitch, height }
}

/** `total` bubbles plus the + bubbles: `adds` of them with names, one on a compact board. */
export function boardLayout(total: number, adds: number, width: number, height: number): Grid {
  if (width >= COMPACT_W) {
    const named = fit(total + adds, width, height, false)
    if (named.cell >= MIN_NAMED) return named
  }
  return fit(total + 1, width, height, true)
}

/** Centre of every bubble. + bubbles take the places nearest top, bottom, left and right. */
export function placeBubbles(grid: Grid, keys: string[], addKeys: readonly string[], width: number) {
  const { cell, cols, pitchX, pitch, height } = grid
  const count = keys.length + addKeys.length
  const rows = Math.ceil(count / cols)
  const top = Math.max(0, (height - BOTTOM - ((rows - 1) * pitch + cell)) / 2)
  const slots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / cols)
    const inRow = row === rows - 1 ? count - row * cols : cols
    // A short last row stays on the same columns as full rows, so it nests in the gaps above.
    const start = Math.floor((cols - inRow) / 2)
    const shift = row % 2 ? pitchX / 4 : -pitchX / 4
    return {
      x: width / 2 + shift + (i - row * cols + start - (cols - 1) / 2) * pitchX,
      y: top + cell / 2 + row * pitch,
    }
  })

  const places = new Map<string, { x: number; y: number }>()
  if (!grid.compact) {
    const edges = [
      [width / 2, 0],
      [width / 2, height],
      [0, height / 2],
      [width, height / 2],
    ]
    addKeys.forEach((key, i) => {
      const [x, y] = edges[i]
      const distance = (s: { x: number; y: number }) => Math.hypot(s.x - x, s.y - y)
      const nearest = slots.reduce((best, s, j) => (distance(s) < distance(slots[best]) ? j : best), 0)
      places.set(key, slots.splice(nearest, 1)[0])
    })
  }
  const rest = grid.compact ? [...keys, ...addKeys] : keys
  rest.forEach((key, i) => places.set(key, slots[i]))
  return places
}
