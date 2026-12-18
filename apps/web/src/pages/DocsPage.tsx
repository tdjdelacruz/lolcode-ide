import { Info, Play } from "lucide-react";
import { DIAGNOSTIC_CATALOG } from "@lolcode/language-core";
import { useWorkspace } from "../state/workspace";

const SNIPPETS: { title: string; code: string; note?: string }[] = [
  {
    title: "Program structure",
    code: "HAI 1.3\n  BTW Your program goes here\nKTHXBYE",
  },
  {
    title: "Declare and assign",
    code: 'I HAS A score ITZ 100\nscore R SUM OF score AN 5\nI HAS A name\nname R "Ceiling Cat"',
  },
  {
    title: "Output and input",
    code: 'I HAS A name ITZ "Ceiling Cat"\nVISIBLE "Hello, " name "!"\nI HAS A answer\nGIMMEH answer',
  },
  {
    title: "Operators",
    code: "SUM OF 10 AN 20\nQUOSHUNT OF 10 AN 4\nBOTH OF WIN AN NOT FAIL\nDIFFRINT 3 AN 3.0",
    note: "Operators are prefix: OPERATOR left AN right. They nest without parentheses.",
  },
  {
    title: "Conditional",
    code: 'I HAS A score ITZ 100\nBOTH SAEM score AN 100\nO RLY?\n  YA RLY\n    VISIBLE "Perfect"\n  NO WAI\n    VISIBLE "Not quite"\nOIC',
    note: "A bare expression stores its value in IT, and O RLY? branches on IT.",
  },
  {
    title: "Comments",
    code: "BTW a single-line comment\nOBTW\n  a multi-line\n  comment\nTLDR",
  },
];

const wrap = (snippet: string) => `HAI 1.3\n${snippet}\nKTHXBYE`;

export function DocsPage({
  onOpenPlayground,
}: {
  onOpenPlayground: () => void;
}) {
  const setCode = useWorkspace((s) => s.setCode);
  const tryIt = (code: string) => {
    setCode(code.startsWith("HAI") ? code : wrap(code));
    onOpenPlayground();
  };

  return (
    <main className="docs-page">
      <div className="page-intro">
        <div>
          <div className="eyebrow">REFERENCE</div>
          <h1>Language guide</h1>
          <p>
            A quick reference for the LOLCODE 1.3 subset supported by this
            workbench.
          </p>
        </div>
      </div>
      <div className="docs-notice">
        <Info size={18} />
        <span>
          This is a deliberately limited subset. Loops, functions, switches,
          SMOOSH and casts are reported as unsupported (SYN009) rather than
          silently misparsed.
        </span>
      </div>
      <div className="docs-grid">
        {SNIPPETS.map(({ title, code, note }) => (
          <article className="panel doc-card" key={title}>
            <div className="doc-card-heading">
              <h2>{title}</h2>
              <button
                type="button"
                className="ghost-button"
                onClick={() => tryIt(code)}
              >
                <Play size={12} /> Try it
              </button>
            </div>
            <pre>
              <code>{code}</code>
            </pre>
            {note && <p className="muted">{note}</p>}
          </article>
        ))}
      </div>
      <section className="panel docs-card-wide">
        <h2>Diagnostics</h2>
        <p className="muted">
          Every problem the analyzer reports has a stable code.
        </p>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Stage</th>
              <th>Severity</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            {DIAGNOSTIC_CATALOG.map((entry) => (
              <tr key={entry.code}>
                <td className="mono">{entry.code}</td>
                <td className="muted">{entry.stage}</td>
                <td
                  className={
                    entry.severity === "error"
                      ? "severity-text-error"
                      : "severity-text-warning"
                  }
                >
                  {entry.severity}
                </td>
                <td>{entry.title}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">
          The analyzer does not execute programs or evaluate runtime values.
        </p>
      </section>
    </main>
  );
}
