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

interface WorkspaceState {
  code: string;
  tab: ResultTab;
  reveal: RevealRequest | null;
  setCode: (code: string) => void;
  resetCode: () => void;
  setTab: (tab: ResultTab) => void;
  /** Moves the editor cursor to `span` and focuses the editor. */
  revealSpan: (span: SourceSpan) => void;
}

let revealId = 0;

export const useWorkspace = create<WorkspaceState>()(
  persist(
    (set) => ({
      code: starterCode,
      tab: "problems",
      reveal: null,
      setCode: (code) => set({ code }),
      resetCode: () => set({ code: starterCode }),
      setTab: (tab) => set({ tab }),
      revealSpan: (span) => set({ reveal: { span, id: ++revealId } }),
    }),
    {
      name: "lolcode-studio:workspace",
      version: 1,
      partialize: ({ code, tab }) => ({ code, tab }),
    },
  ),
);
