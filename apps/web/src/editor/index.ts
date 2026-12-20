import type { Monaco } from "@monaco-editor/react";
import { registerLanguage } from "./language";
import { registerCompletions, registerHover } from "./providers";
import type { ResultGetter } from "./providers";

export { LANGUAGE_ID, THEME_ID } from "./language";
export { setDiagnosticMarkers } from "./markers";

let registered = false;

/**
 * Registers the LOLCODE language, theme, completions and hovers with Monaco.
 * Providers are global, so this only runs once; `getResult` lets them read
 * the latest analysis without re-registering.
 */
export function registerLolcode(monaco: Monaco, getResult: ResultGetter) {
  if (registered) return;
  registered = true;
  registerLanguage(monaco);
  registerCompletions(monaco, getResult);
  registerHover(monaco, getResult);
}
