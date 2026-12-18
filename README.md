# LOLCODE Studio

A browser-based IDE for a subset of [LOLCODE 1.3](https://github.com/justinmeza/lolcode-spec/blob/master/v1.3/lolcode-spec-v1.3.md). Write code in a Monaco editor and the analyzer runs as you type. It reports lexical, syntax and semantic problems inline and shows the token stream, syntax tree and symbol table.

The analyzer is static: programs are checked, not executed.

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script              | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Start the Vite dev server for the web app |
| `npm run build`     | Typecheck, then build to `dist/`          |
| `npm run preview`   | Serve the production build                |
| `npm test`          | Run the language-core test suite (Vitest) |
| `npm run typecheck` | Typecheck the app, core and tests         |
| `npm run format`    | Format with Prettier                      |

## Project layout

```
apps/web/                     React + Vite IDE
  src/
    components/               editor panel, result panels, header
    editor/lolcode-language.ts  Monaco language: highlighting, completions, hovers, markers
    hooks/useAnalysis.ts      runs the analyzer on every edit
    state/workspace.ts        zustand store (code + active tab, persisted to localStorage)
    content/examples.ts       starter code and example programs
    pages/                    Playground and Language guide
packages/language-core/       framework-free analyzer, imported as `@lolcode/language-core`
  src/
    common/                   source spans and the shared Diagnostic type
    lexer/                    source → tokens
    parser/                   tokens → AST (with error recovery)
    semantic/                 AST → symbols, inferred types, diagnostics
    pipeline/                 analyzeSource(): runs all three stages
    catalog.ts                description of every diagnostic code
  tests/
docs/                         token, grammar and semantic specifications
```

`@lolcode/language-core` is an alias configured in `vite.config.ts` and `tsconfig.json`. The app consumes the core straight from its TypeScript source, so there is no build step between them.

## Using the analyzer directly

```ts
import { analyzeSource } from "@lolcode/language-core";

const result = analyzeSource('HAI 1.3\nVISIBLE "hai"\nKTHXBYE');
result.diagnostics; // [{ code, stage, severity, message, span, related? }]
result.semantic.symbols; // Map<name, { type, initialized, declarationSpan }>
```

Every stage recovers from errors and never throws on user input, so a partially broken program still yields an AST and symbol table.

## Supported language

`HAI 1.3` / `KTHXBYE`, `BTW` and `OBTW … TLDR` comments, `I HAS A … ITZ`, `R` assignment, `VISIBLE`, `GIMMEH`, the `NUMBR`/`NUMBAR`/`YARN`/`TROOF`/`NOOB` literals, the arithmetic, boolean and comparison operators, bare expression statements (which set `IT`), and `O RLY? / YA RLY / NO WAI / OIC`.

Loops, functions, `WTF?`, `MEBBE`, `SMOOSH`, casts and `ALL OF`/`ANY OF` are reported as unsupported (`SYN009`). See [`docs/`](docs) for the full specification.
