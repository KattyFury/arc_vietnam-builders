/** Height reserved under each bubble for its name label. */
export const LABEL_H = 26
/** Smallest and largest allowed outer cell (bubble + label) diameter. */
export const MIN_CELL = 64
export const MAX_CELL = 132
/** Boards narrower than this (phones) pack every bubble on one screen, without names. */
export const COMPACT_W = 640
/** Circle diameter inside a cell: compact bubbles have no label, only a small gap. */
export const circleSize = (cell: number, compact: boolean) => cell - (compact ? Math.min(4, cell * 0.08) : LABEL_H)
/** White rim of a soap bubble; thinner on tiny circles so the picture stays visible. */
export const rimSize = (d: number) => Math.min(5, d * 0.1)
