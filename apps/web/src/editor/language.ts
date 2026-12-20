import type { Monaco } from "@monaco-editor/react";
import type { editor, languages } from "monaco-editor";
import { KEYWORD_PHRASES } from "@lolcode/language-core";

export const LANGUAGE_ID = "lolcode";
export const THEME_ID = "lolcode-dark";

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

/** Registers the LOLCODE language id, tokenizer, configuration and theme. */
export function registerLanguage(monaco: Monaco) {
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
}
