import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { SourceSpan } from "@lolcode/language-core";
import { starterCode } from "../content/examples";

export type ResultTab = "problems" | "symbols" | "tokens" | "ast";

/** A request for the editor to move its cursor; `id` makes repeat requests distinct. */
export interface RevealRequest {
  span: SourceSpan;
  id: number;
}

export interface LayoutState {
  /** Share of the workbench width given to the editor, 0–1. */
  editorRatio: number;
  resultsCollapsed: boolean;
}

export const EDITOR_RATIO = { min: 0.3, max: 0.8, default: 0.6 } as const;

const clampRatio = (ratio: number) =>
  Math.min(EDITOR_RATIO.max, Math.max(EDITOR_RATIO.min, ratio));

const defaultLayout: LayoutState = {
  editorRatio: EDITOR_RATIO.default,
  resultsCollapsed: false,
};

interface WorkspaceState {
  code: string;
  tab: ResultTab;
  layout: LayoutState;
  reveal: RevealRequest | null;
  setCode: (code: string) => void;
  resetCode: () => void;
  setTab: (tab: ResultTab) => void;
  /** Moves the editor cursor to `span` and focuses the editor. */
  revealSpan: (span: SourceSpan) => void;
  /** Sets the editor's share of the width; clamped to EDITOR_RATIO. */
  setEditorRatio: (ratio: number) => void;
  resetEditorRatio: () => void;
  toggleResults: () => void;
}

/** The persisted subset of the state. */
type PersistedWorkspace = Pick<WorkspaceState, "code" | "tab" | "layout">;

let revealId = 0;

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      code: starterCode,
      tab: "problems",
      layout: defaultLayout,
      reveal: null,
      setCode: (code) => set({ code }),
      resetCode: () => set({ code: starterCode }),
      setTab: (tab) => set({ tab }),
      revealSpan: (span) => set({ reveal: { span, id: ++revealId } }),
      setEditorRatio: (ratio) =>
        set((s) => ({
          layout: { ...s.layout, editorRatio: clampRatio(ratio) },
        })),
      resetEditorRatio: () =>
        set((s) => ({
          layout: { ...s.layout, editorRatio: EDITOR_RATIO.default },
        })),
      toggleResults: () =>
        set((s) => ({
          layout: { ...s.layout, resultsCollapsed: !s.layout.resultsCollapsed },
        })),
    }),
    {
      name: "lolcode-studio:workspace",
      version: 2,
      partialize: ({ code, tab, layout }): PersistedWorkspace => ({
        code,
        tab,
        layout,
      }),
      // v1 stored only `code` and `tab`; keep them and add the default layout.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<PersistedWorkspace>;
        if (version < 2) return { ...state, layout: defaultLayout };
        return state;
      },
      // Guard against hand-edited or partial storage.
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<PersistedWorkspace>;
        return {
          ...current,
          ...saved,
          layout: {
            ...defaultLayout,
            ...saved.layout,
            editorRatio: clampRatio(
              saved.layout?.editorRatio ?? defaultLayout.editorRatio,
            ),
          },
        };
      },
    },
  ),
);
