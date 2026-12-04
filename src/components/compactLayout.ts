/** Honeycomb for narrow screens: the biggest cell at which `count` bubbles fit without scrolling. */
const MIN = 36
const MAX = 96
/** Stars hang a little below the last row. */
const BOTTOM = 6

export interface CompactGrid {
  cell: number
  cols: number
  /** Distance between row centres. */
  pitch: number
  /** Board height; taller than the screen only when even the smallest cell does not fit. */
  height: number
}

export function compactLayout(count: number, width: number, height: number): CompactGrid {
  const room = height - BOTTOM
  let best = { cell: 0, cols: 1 }
  for (let cols = 3; cols <= 16; cols++) {
    const rows = Math.ceil(count / cols)
    // Odd rows are shifted by half a cell.
    const cell = Math.min(width / (cols + 0.5), room / ((rows - 1) * 0.866 + 1), MAX)
    if (cell > best.cell) best = { cell, cols }
  }
  const cell = Math.floor(Math.max(best.cell, MIN))
  const cols = best.cell < MIN ? Math.max(1, Math.floor(width / MIN - 0.5)) : best.cols
  const rows = Math.ceil(count / cols)
  const pitch = Math.max(cell * 0.866, Math.min(cell, (room - cell) / Math.max(rows - 1, 1)))
  return { cell, cols, pitch, height: Math.max(height, Math.ceil((rows - 1) * pitch + cell + BOTTOM)) }
}

/** Centre of bubble `index` out of `shown`, with the block centred on the board. */
export function compactPoint(grid: CompactGrid, index: number, shown: number, width: number) {
  const { cell, cols, pitch, height } = grid
  const rows = Math.ceil(shown / cols)
  const row = Math.floor(index / cols)
  const inRow = row === rows - 1 ? shown - row * cols : cols
  const shift = row % 2 ? cell / 4 : -cell / 4
  const top = Math.max(0, (height - BOTTOM - ((rows - 1) * pitch + cell)) / 2)
  return {
    x: width / 2 + shift + (index - row * cols - (inRow - 1) / 2) * cell,
    y: top + cell / 2 + row * pitch,
  }
}
