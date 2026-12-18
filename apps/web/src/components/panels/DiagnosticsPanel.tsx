import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CornerDownRight,
  XCircle,
} from "lucide-react";
import type { AnalysisResult } from "@lolcode/language-core";
import { useWorkspace } from "../../state/workspace";
import { ResultPanel, formatPosition } from "./ResultPanel";

export function DiagnosticsPanel({ result }: { result: AnalysisResult }) {
  const revealSpan = useWorkspace((s) => s.revealSpan);
  const { diagnostics, errorCount, warningCount } = result;

  const summary =
    diagnostics.length === 0 ? null : (
      <span
        className={
          errorCount > 0 ? "result-state error" : "result-state warning"
        }
      >
        {[
          errorCount && `${errorCount} error${errorCount === 1 ? "" : "s"}`,
          warningCount &&
            `${warningCount} warning${warningCount === 1 ? "" : "s"}`,
        ]
          .filter(Boolean)
          .join(" · ")}
      </span>
    );

  return (
    <ResultPanel
      icon={AlertCircle}
      title="Problems"
      count={diagnostics.length}
      actions={summary}
    >
      {diagnostics.length === 0 ? (
        <div className="success-state">
          <CheckCircle2 size={20} />
          <div>
            <strong>Looks good!</strong>
            <span>No lexical, syntax, or semantic problems were found.</span>
          </div>
        </div>
      ) : (
        <ul className="diagnostic-list">
          {diagnostics.map((d, i) => {
            const Icon = d.severity === "error" ? XCircle : AlertTriangle;
            return (
              <li
                key={`${d.code}-${d.span.start.offset}-${i}`}
                className={`diagnostic-row severity-${d.severity}`}
              >
                <button
                  type="button"
                  className="diagnostic-main"
                  onClick={() => revealSpan(d.span)}
                >
                  <Icon size={16} className="diagnostic-icon" />
                  <div className="diagnostic-content">
                    <div className="diagnostic-meta">
                      <strong>{d.code}</strong>
                      <span className="stage-tag">{d.stage}</span>
                      <span>Ln {formatPosition(d.span.start)}</span>
                    </div>
                    <p>{d.message}</p>
                  </div>
                </button>
                {d.related?.map((r, j) => (
                  <button
                    key={j}
                    type="button"
                    className="diagnostic-related"
                    onClick={() => revealSpan(r.span)}
                  >
                    <CornerDownRight size={13} /> {r.message}{" "}
                    <span>Ln {formatPosition(r.span.start)}</span>
                  </button>
                ))}
              </li>
            );
          })}
        </ul>
      )}
    </ResultPanel>
  );
}
