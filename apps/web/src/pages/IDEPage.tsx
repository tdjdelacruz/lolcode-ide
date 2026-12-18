import { AlertCircle, Braces, ListTree, Rows3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { EditorPanel } from "../components/editor/EditorPanel";
import { AstPanel } from "../components/panels/AstPanel";
import { DiagnosticsPanel } from "../components/panels/DiagnosticsPanel";
import { EmptyState } from "../components/panels/ResultPanel";
import { SymbolsPanel } from "../components/panels/SymbolsPanel";
import { TokensPanel } from "../components/panels/TokensPanel";
import { useAnalysis } from "../hooks/useAnalysis";
import { useWorkspace } from "../state/workspace";
import type { ResultTab } from "../state/workspace";

const TABS: { id: ResultTab; label: string; icon: LucideIcon }[] = [
  { id: "problems", label: "Problems", icon: AlertCircle },
  { id: "symbols", label: "Symbols", icon: Braces },
  { id: "tokens", label: "Tokens", icon: Rows3 },
  { id: "ast", label: "AST", icon: ListTree },
];

const PANELS = {
  problems: DiagnosticsPanel,
  symbols: SymbolsPanel,
  tokens: TokensPanel,
  ast: AstPanel,
} satisfies Record<ResultTab, unknown>;

export function IDEPage() {
  const code = useWorkspace((s) => s.code);
  const tab = useWorkspace((s) => s.tab);
  const setTab = useWorkspace((s) => s.setTab);
  const analysis = useAnalysis(code);
  const result = analysis.status === "ok" ? analysis.result : null;
  const lineCount = code.split(/\r\n|\r|\n/).length;
  const ActivePanel = PANELS[tab];

  return (
    <main className="workspace">
      <div className="page-intro">
        <div>
          <div className="eyebrow">ONLINE LANGUAGE WORKBENCH</div>
          <h1>LOLCODE Playground</h1>
          <p>
            Write LOLCODE and inspect its tokens, syntax tree, symbols and
            problems as you type.
          </p>
        </div>
        <StatusChip analysis={analysis} />
      </div>

      <div className="workbench-grid">
        <EditorPanel result={result} />
        <div className="right-column">
          <div className="result-tabs" role="tablist">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                className={tab === id ? "result-tab active" : "result-tab"}
                onClick={() => setTab(id)}
              >
                <Icon size={15} /> {label}
                {id === "problems" &&
                  result &&
                  result.diagnostics.length > 0 && (
                    <span
                      className={
                        result.hasErrors
                          ? "tab-badge error"
                          : "tab-badge warning"
                      }
                    >
                      {result.diagnostics.length}
                    </span>
                  )}
              </button>
            ))}
          </div>
          {result ? (
            <ActivePanel result={result} />
          ) : (
            <section className="panel result-panel">
              <EmptyState>
                The analyzer hit an internal error. Details are in the browser
                console.
              </EmptyState>
            </section>
          )}
          <div className="analysis-footnote">
            <span>
              {lineCount} lines
              {result ? ` · ${result.tokens.length} tokens` : ""}
            </span>
            <span>Your code is saved in this browser</span>
          </div>
        </div>
      </div>

      <footer className="app-footer">
        <span>LOLCODE Studio</span>
        <span>
          Static analysis only · Program execution is not supported yet
        </span>
      </footer>
    </main>
  );
}

function StatusChip({
  analysis,
}: {
  analysis: ReturnType<typeof useAnalysis>;
}) {
  if (analysis.status === "crashed")
    return (
      <div className="intro-chip">
        <span className="engine-dot error" /> Analyzer error
      </div>
    );
  const { result, stale } = analysis;
  const label = stale
    ? "Analyzing…"
    : result.hasErrors
      ? `${result.errorCount} error${result.errorCount === 1 ? "" : "s"}`
      : result.warningCount > 0
        ? `${result.warningCount} warning${result.warningCount === 1 ? "" : "s"}`
        : "No problems";
  const tone = stale
    ? "pending"
    : result.hasErrors
      ? "error"
      : result.warningCount
        ? "warning"
        : "";
  return (
    <div className="intro-chip" aria-live="polite">
      <span className={`engine-dot ${tone}`} /> {label}
    </div>
  );
}
