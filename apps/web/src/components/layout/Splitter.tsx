import { useEffect, useRef } from "react";
import type { KeyboardEvent, PointerEvent, RefObject } from "react";
import { EDITOR_RATIO } from "../../state/workspace";

const MIN_EDITOR_PX = 360;
const MIN_RESULTS_PX = 300;
const SPLITTER_PX = 10;
const KEYBOARD_STEP = 0.02;

interface SplitterProps {
  /** The grid whose columns are being split; used to convert pixels to a ratio. */
  containerRef: RefObject<HTMLElement | null>;
  ratio: number;
  onChange: (ratio: number) => void;
  onReset: () => void;
}

/**
 * Vertical divider between the editor and the results column.
 * Drag it, or focus it and use the arrow keys / Home / End; double-click or
 * Enter resets it.
 */
export function Splitter({
  containerRef,
  ratio,
  onChange,
  onReset,
}: SplitterProps) {
  const frame = useRef<number | null>(null);

  // Ratio limits: the store's 30–80% range, tightened so neither side gets
  // narrower than its minimum width.
  const clamp = (value: number) => {
    const width = containerRef.current?.getBoundingClientRect().width ?? 0;
    let min: number = EDITOR_RATIO.min;
    let max: number = EDITOR_RATIO.max;
    if (width > 0) {
      min = Math.max(min, MIN_EDITOR_PX / width);
      max = Math.min(max, 1 - (MIN_RESULTS_PX + SPLITTER_PX) / width);
    }
    // On very narrow screens the limits cross; split the difference.
    if (min > max) return (min + max) / 2;
    return Math.min(max, Math.max(min, value));
  };

  // Write at most once per animation frame while dragging.
  const scheduleChange = (value: number) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      onChange(clamp(value));
    });
  };

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      document.body.classList.remove("is-resizing");
    },
    [],
  );

  const ratioAt = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return ratio;
    return (clientX - rect.left) / rect.width;
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus();
    document.body.classList.add("is-resizing");
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    scheduleChange(ratioAt(event.clientX));
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    document.body.classList.remove("is-resizing");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const next: Record<string, number | "reset"> = {
      ArrowLeft: ratio - KEYBOARD_STEP,
      ArrowRight: ratio + KEYBOARD_STEP,
      Home: 0,
      End: 1,
      Enter: "reset",
    };
    const target = next[event.key];
    if (target === undefined) return;
    event.preventDefault();
    if (target === "reset") onReset();
    else onChange(clamp(target));
  };

  return (
    <div
      className="splitter"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize editor and results"
      aria-valuemin={EDITOR_RATIO.min * 100}
      aria-valuemax={EDITOR_RATIO.max * 100}
      aria-valuenow={Math.round(ratio * 100)}
      title="Drag to resize · double-click to reset"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={stopDragging}
      onPointerCancel={stopDragging}
      onLostPointerCapture={() => document.body.classList.remove("is-resizing")}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
    />
  );
}
