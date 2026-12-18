import { Variable } from "lucide-react";
import type { AnalysisResult, SemanticType } from "@lolcode/language-core";
import { useWorkspace } from "../../state/workspace";
import { EmptyState, ResultPanel } from "./ResultPanel";

function TypePill({ type }: { type: SemanticType }) {
  return <span className={`type-pill type-${type.toLowerCase()}`}>{type}</span>;
}

export function SymbolsPanel({ result }: { result: AnalysisResult }) {
  const revealSpan = useWorkspace((s) => s.revealSpan);
  const symbols = [...result.semantic.symbols.values()];
  const { it } = result.semantic;

  return (
    <ResultPanel
      icon={Variable}
      title="Symbol table"
      count={symbols.length}
      actions={
        <span
          className="it-state"
          title="Type of the implicit IT variable at the end of the program"
        >
          IT:{" "}
          {it.initialized ? (
            <TypePill type={it.type} />
          ) : (
            <span className="muted">no value</span>
          )}
        </span>
      }
    >
      {symbols.length === 0 ? (
        <EmptyState>
          No variables declared. Add one with{" "}
          <code>I HAS A name ITZ value</code>.
        </EmptyState>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>State</th>
              <th>Declared</th>
            </tr>
          </thead>
          <tbody>
            {symbols.map((s) => (
              <tr key={s.name}>
                <td>
                  <button
                    type="button"
                    className="link-button symbol-name"
                    onClick={() => revealSpan(s.declarationSpan)}
                  >
                    {s.name}
                  </button>
                </td>
                <td>
                  <TypePill type={s.type} />
                </td>
                <td>
                  {s.initialized ? (
                    <span className="state-ready">Initialized</span>
                  ) : (
                    <span className="state-unset">Uninitialized</span>
                  )}
                </td>
                <td className="muted">Line {s.declarationSpan.start.line}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </ResultPanel>
  );
}
