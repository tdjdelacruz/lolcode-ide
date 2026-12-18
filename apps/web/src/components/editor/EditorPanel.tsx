import { useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import type { Monaco, OnMount } from "@monaco-editor/react";
import { FileCode2, RotateCcw } from "lucide-react";
import type { AnalysisResult } from "@lolcode/language-core";
import { examples } from "../../content/examples";
import {
  LANGUAGE_ID,
  THEME_ID,
  registerLolcode,
  setDiagnosticMarkers,
} from "../../editor/lolcode-language";
import { useWorkspace } from "../../state/workspace";

type CodeEditor = Parameters<OnMount>[0];

interface EditorPanelProps {
  result: AnalysisResult | null;
}

export function EditorPanel({ result }: EditorPanelProps) {
  const code = useWorkspace((s) => s.code);
  const setCode = useWorkspace((s) => s.setCode);
  const resetCode = useWorkspace((s) => s.resetCode);
  const reveal = useWorkspace((s) => s.reveal);

  const loadedExample = examples.find((x) => x.code === code)?.name ?? "";

  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<CodeEditor | null>(null);
  // Language providers are registered once and read the latest result from here.
  const resultRef = useRef(result);
  resultRef.current = result;

  // Keep squiggles in sync with the latest analysis.
  useEffect(() => {
    const monaco = monacoRef.current;
    const model = editorRef.current?.getModel();
    if (monaco && model)
      setDiagnosticMarkers(monaco, model, result?.diagnostics ?? []);
  }, [result]);

  // Jump to a location requested from one of the result panels.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !reveal) return;
    const { start, end } = reveal.span;
    editor.setSelection({
      startLineNumber: start.line,
      startColumn: start.column,
      endLineNumber: end.line,
      endColumn: end.column,
    });
    editor.revealLineInCenterIfOutsideViewport(start.line);
    editor.focus();
  }, [reveal]);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    monacoRef.current = monaco;
    const model = editor.getModel();
    if (model)
      setDiagnosticMarkers(monaco, model, resultRef.current?.diagnostics ?? []);
  };

  return (
    <section className="panel editor-panel" aria-label="Code editor">
      <div className="panel-heading">
        <div className="panel-title">
          <FileCode2 size={16} /> <span>main.lol</span>
          <span className="file-tag">LOLCODE</span>
        </div>
        <div className="editor-actions">
          <select
            className="example-select"
            aria-label="Load an example program"
            value={loadedExample}
            onChange={(e) => {
              const example = examples.find((x) => x.name === e.target.value);
              if (example) setCode(example.code);
            }}
          >
            <option value="" disabled>
              Load example
            </option>
            {examples.map((x) => (
              <option key={x.name} value={x.name}>
                {x.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="icon-button"
            onClick={resetCode}
            title="Reset to starter code"
            aria-label="Reset to starter code"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
      <div className="editor-wrap">
        <Editor
          height="100%"
          language={LANGUAGE_ID}
          theme={THEME_ID}
          value={code}
          beforeMount={(monaco) =>
            registerLolcode(monaco, () => resultRef.current)
          }
          onMount={handleMount}
          onChange={(value) => setCode(value ?? "")}
          loading={<div className="empty-state">Loading editor…</div>}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: "'JetBrains Mono', ui-monospace, monospace",
            lineNumbers: "on",
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: "on",
            padding: { top: 18, bottom: 18 },
            fixedOverflowWidgets: true,
          }}
        />
      </div>
      <div className="editor-footer">
        <span>LOLCODE 1.3 subset</span>
        <span>Checked as you type · No runtime execution</span>
      </div>
    </section>
  );
}
