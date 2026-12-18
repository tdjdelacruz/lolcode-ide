import { useMemo, useState } from "react";
import { ListTree } from "lucide-react";
import type { AnalysisResult } from "@lolcode/language-core";
import { ResultPanel } from "./ResultPanel";

const SPAN_KEYS = new Set(["span", "nameSpan", "keywordSpan"]);

export function AstPanel({ result }: { result: AnalysisResult }) {
  const [showSpans, setShowSpans] = useState(false);
  const json = useMemo(
    () =>
      JSON.stringify(
        result.ast,
        (key, value) => (showSpans || !SPAN_KEYS.has(key) ? value : undefined),
        2,
      ),
    [result.ast, showSpans],
  );

  return (
    <ResultPanel
      icon={ListTree}
      title="Syntax tree"
      actions={
        <label className="toggle">
          <input
            type="checkbox"
            checked={showSpans}
            onChange={(e) => setShowSpans(e.target.checked)}
          />
          Show spans
        </label>
      }
    >
      <pre className="json-view">
        <code>{json}</code>
      </pre>
    </ResultPanel>
  );
}
