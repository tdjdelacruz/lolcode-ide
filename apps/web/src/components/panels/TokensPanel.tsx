import { Rows3 } from "lucide-react";
import { TokenType } from "@lolcode/language-core";
import type { AnalysisResult } from "@lolcode/language-core";
import { useWorkspace } from "../../state/workspace";
import { ResultPanel, formatPosition } from "./ResultPanel";

/** Shows the lexeme as written, with whitespace control characters made visible. */
const display = (lexeme: string) =>
  lexeme === ""
    ? "∅"
    : lexeme.replace(/\r/g, "\\r").replace(/\n/g, "\\n").replace(/\t/g, "\\t");

export function TokensPanel({ result }: { result: AnalysisResult }) {
  const revealSpan = useWorkspace((s) => s.revealSpan);
  // Newlines are significant to the parser but noisy to read; EOF is implied.
  const tokens = result.tokens.filter(
    (t) => t.type !== TokenType.NEWLINE && t.type !== TokenType.EOF,
  );

  return (
    <ResultPanel icon={Rows3} title="Tokens" count={tokens.length}>
      <table className="token-table">
        <thead>
          <tr>
            <th>Position</th>
            <th>Type</th>
            <th>Lexeme</th>
            <th>Value</th>
          </tr>
        </thead>
        <tbody>
          {tokens.map((t) => (
            <tr
              key={t.span.start.offset}
              className="clickable-row"
              onClick={() => revealSpan(t.span)}
            >
              <td className="muted">{formatPosition(t.span.start)}</td>
              <td className="token-type">{t.type}</td>
              <td className="mono">{display(t.lexeme)}</td>
              <td className="mono muted">
                {t.value === undefined ? "" : JSON.stringify(t.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ResultPanel>
  );
}
