/** Joins source lines with "\n" so multi-line programs stay readable in tests. */
export const lines = (...source: string[]) => source.join("\n");

/** Wraps statements in a HAI 1.3 … KTHXBYE program. */
export const program = (...body: string[]) =>
  lines("HAI 1.3", ...body, "KTHXBYE");
