/** Height reserved under each bubble for its name label. */
export const LABEL_H = 26
/** Smallest and largest allowed outer cell (bubble + label) diameter. */
export const MIN_CELL = 64
export const MAX_CELL = 132
/** Boards narrower than this (phones) pack every bubble on one screen, without names. */
export const COMPACT_W = 640
/** Circle diameter inside a cell: compact bubbles have no label, only a small gap. */
export const circleSize = (cell: number, compact: boolean) => cell - (compact ? 4 : LABEL_H)
