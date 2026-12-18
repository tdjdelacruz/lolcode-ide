/** A single point in the source text. `line` and `column` are 1-based. */
export interface SourcePosition {
  line: number;
  column: number;
  /** 0-based UTF-16 offset into the source string. */
  offset: number;
}

/** A half-open range `[start, end)` in the source text. */
export interface SourceSpan {
  start: SourcePosition;
  end: SourcePosition;
}

/** Span covering everything from the start of `from` to the end of `to`. */
export function joinSpans(from: SourceSpan, to: SourceSpan): SourceSpan {
  return { start: from.start, end: to.end };
}

/** Zero-width span at `position`. */
export function pointSpan(position: SourcePosition): SourceSpan {
  return { start: position, end: position };
}

export const START_POSITION: Readonly<SourcePosition> = Object.freeze({
  line: 1,
  column: 1,
  offset: 0,
});
