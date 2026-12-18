import type { Monaco } from "@monaco-editor/react";
import type { IPosition, editor, languages } from "monaco-editor";
import { KEYWORD_PHRASES } from "@lolcode/language-core";
import type {
  AnalysisDiagnostic,
  AnalysisResult,
} from "@lolcode/language-core";

export const LANGUAGE_ID = "lolcode";
export const THEME_ID = "lolcode-dark";
const MARKER_OWNER = "lolcode-analyzer";

const CONTROL_KEYWORDS = new Set([
  "HAI",
  "KTHXBYE",
  "O RLY?",
  "YA RLY",
  "NO WAI",
  "OIC",
]);
const CONSTANTS = new Set(["WIN", "FAIL", "NOOB"]);

const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Builds a regex matching any of `phrases`, allowing runs of spaces/tabs between words. */
function phraseRegex(phrases: readonly string[]): RegExp {
  const alternatives = [...phrases]
    .sort((a, b) => b.length - a.length)
    .map((phrase) => phrase.split(" ").map(escapeRegex).join("[ \\t]+"));
  return new RegExp(`(?:${alternatives.join("|")})(?![A-Za-z0-9_])`);
}

const controlPhrases = KEYWORD_PHRASES.filter((k) => CONTROL_KEYWORDS.has(k));
const constantPhrases = KEYWORD_PHRASES.filter((k) => CONSTANTS.has(k));
const otherPhrases = KEYWORD_PHRASES.filter(
  (k) => !CONTROL_KEYWORDS.has(k) && !CONSTANTS.has(k) && k !== "IT",
);

const monarch: languages.IMonarchLanguage = {
  defaultToken: "",
  tokenizer: {
    root: [
      // Rules run left to right from the current position, so a word such as
      // "xBTW" is consumed whole by the identifier rule and never reaches these.
      [/[ \t]+/, "white"],
      [/OBTW(?![A-Za-z0-9_])/, "comment", "@blockComment"],
      [/BTW(?![A-Za-z0-9_]).*$/, "comment"],
      [/"/, "string", "@string"],
      [/-?\d+\.\d+(?![A-Za-z0-9_.])/, "number.float"],
      [/-?\d+(?![A-Za-z0-9_.])/, "number"],
      [phraseRegex(controlPhrases), "keyword.control"],
      [phraseRegex(constantPhrases), "constant"],
      [/IT(?![A-Za-z0-9_])/, "variable.predefined"],
      [phraseRegex(otherPhrases), "keyword"],
      [/[A-Za-z][A-Za-z0-9_]*/, "identifier"],
      [/,/, "delimiter"],
    ],
    string: [
      [/:[)>o":]/, "string.escape"],
      [/:./, "string.escape.invalid"],
      [/[^":]+/, "string"],
      [/"/, "string", "@pop"],
    ],
    blockComment: [
      [/TLDR(?![A-Za-z0-9_])/, "comment", "@pop"],
      [/./, "comment"],
    ],
  },
};

const theme: editor.IStandaloneThemeData = {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "keyword.control", foreground: "c792ea", fontStyle: "bold" },
    { token: "keyword", foreground: "b8a6ff" },
    { token: "constant", foreground: "ffcb6b" },
    { token: "variable.predefined", foreground: "f78c6c", fontStyle: "italic" },
    { token: "identifier", foreground: "e8eaf0" },
    { token: "number", foreground: "8dc7ff" },
    { token: "string", foreground: "c3e88d" },
    { token: "string.escape", foreground: "89ddff" },
    { token: "string.escape.invalid", foreground: "ff5370" },
    { token: "comment", foreground: "6b6f86", fontStyle: "italic" },
  ],
  colors: {
    "editor.background": "#16171e",
    "editor.lineHighlightBackground": "#1f2029",
    "editorLineNumber.foreground": "#4a4d5e",
    "editorLineNumber.activeForeground": "#a58bff",
  },
};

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

let registered = false;

/**
 * Registers the LOLCODE language, theme, completions and hovers with Monaco.
 * Providers are global, so this only runs once; `getResult` lets them read
 * the latest analysis without re-registering.
 */
export function registerLolcode(
  monaco: Monaco,
  getResult: () => AnalysisResult | null,
) {
  if (registered) return;
  registered = true;

  monaco.languages.register({
    id: LANGUAGE_ID,
    extensions: [".lol"],
    aliases: ["LOLCODE"],
  });
  monaco.languages.setMonarchTokensProvider(LANGUAGE_ID, monarch);
  monaco.languages.setLanguageConfiguration(LANGUAGE_ID, {
    comments: { lineComment: "BTW", blockComment: ["OBTW", "TLDR"] },
    autoClosingPairs: [{ open: '"', close: '"' }],
    surroundingPairs: [{ open: '"', close: '"' }],
  });
  monaco.editor.defineTheme(THEME_ID, theme);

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

/** Shows diagnostics as squiggles in the editor. */
export function setDiagnosticMarkers(
  monaco: Monaco,
  model: editor.ITextModel,
  diagnostics: readonly AnalysisDiagnostic[],
) {
  const severity = {
    error: monaco.MarkerSeverity.Error,
    warning: monaco.MarkerSeverity.Warning,
    info: monaco.MarkerSeverity.Info,
  } as const;

  const markers = diagnostics.map((d): editor.IMarkerData => {
    const { start, end } = d.span;
    // Zero-width spans (e.g. "missing KTHXBYE" at EOF) still need a visible squiggle.
    const isEmpty = start.offset === end.offset;
    return {
      code: d.code,
      source: d.stage,
      message: d.message,
      severity: severity[d.severity],
      startLineNumber: start.line,
      startColumn: start.column,
      endLineNumber: end.line,
      endColumn: isEmpty ? end.column + 1 : end.column,
      relatedInformation: d.related?.map((r) => ({
        resource: model.uri,
        message: r.message,
        startLineNumber: r.span.start.line,
        startColumn: r.span.start.column,
        endLineNumber: r.span.end.line,
        endColumn: r.span.end.column,
      })),
    };
  });
  monaco.editor.setModelMarkers(model, MARKER_OWNER, markers);
}
