import type { Monaco } from "@monaco-editor/react";
import type { IPosition, editor } from "monaco-editor";
import { KEYWORD_PHRASES } from "@lolcode/language-core";
import type { AnalysisResult } from "@lolcode/language-core";
import { LANGUAGE_ID } from "./language";

/** Reads the latest analysis; providers are global, so they never capture a stale result. */
export type ResultGetter = () => AnalysisResult | null;

const snippets: { label: string; insertText: string; detail: string }[] = [
  {
    label: "HAI",
    insertText: "HAI 1.3\n\t$0\nKTHXBYE",
    detail: "Program skeleton",
  },
  {
    label: "I HAS A",
    insertText: "I HAS A ${1:name} ITZ ${2:value}",
    detail: "Declare a variable",
  },
  {
    label: "O RLY?",
    insertText: "O RLY?\n\tYA RLY\n\t\t$1\n\tNO WAI\n\t\t$2\nOIC",
    detail: "Conditional on IT",
  },
  {
    label: "VISIBLE",
    insertText: "VISIBLE ${1:value}",
    detail: "Print values",
  },
  {
    label: "GIMMEH",
    insertText: "GIMMEH ${1:name}",
    detail: "Read input into a variable",
  },
];

/** Keyword, snippet and declared-variable completions. */
export function registerCompletions(monaco: Monaco, getResult: ResultGetter) {
  monaco.languages.registerCompletionItemProvider(LANGUAGE_ID, {
    provideCompletionItems(model: editor.ITextModel, position: IPosition) {
      const word = model.getWordUntilPosition(position);
      const range = {
        startLineNumber: position.lineNumber,
        endLineNumber: position.lineNumber,
        startColumn: word.startColumn,
        endColumn: word.endColumn,
      };
      const { CompletionItemKind, CompletionItemInsertTextRule } =
        monaco.languages;
      const symbols = [...(getResult()?.semantic.symbols.values() ?? [])];
      return {
        suggestions: [
          ...snippets.map((s) => ({
            ...s,
            kind: CompletionItemKind.Snippet,
            insertTextRules: CompletionItemInsertTextRule.InsertAsSnippet,
            range,
          })),
          ...KEYWORD_PHRASES.map((k) => ({
            label: k,
            insertText: k,
            kind: CompletionItemKind.Keyword,
            range,
          })),
          ...symbols.map((s) => ({
            label: s.name,
            insertText: s.name,
            detail: s.type,
            kind: CompletionItemKind.Variable,
            range,
          })),
        ],
      };
    },
  });
}

/** Shows a variable's inferred type and declaration line (and IT's state) on hover. */
export function registerHover(monaco: Monaco, getResult: ResultGetter) {
  monaco.languages.registerHoverProvider(LANGUAGE_ID, {
    provideHover(model: editor.ITextModel, position: IPosition) {
      const word = model.getWordAtPosition(position);
      const result = getResult();
      if (!word || !result) return null;
      const range = new monaco.Range(
        position.lineNumber,
        word.startColumn,
        position.lineNumber,
        word.endColumn,
      );
      if (word.word === "IT") {
        const { it } = result.semantic;
        return {
          range,
          contents: [
            { value: `**IT** · ${it.initialized ? it.type : "no value yet"}` },
          ],
        };
      }
      const symbol = result.semantic.symbols.get(word.word);
      if (!symbol) return null;
      return {
        range,
        contents: [
          { value: `**${symbol.name}** · ${symbol.type}` },
          {
            value: `${symbol.initialized ? "Initialized" : "Not initialized"} · declared on line ${symbol.declarationSpan.start.line}`,
          },
        ],
      };
    },
  });
}
