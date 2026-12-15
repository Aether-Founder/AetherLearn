/**
 * Learnpage/lesson JSON content stores LaTeX math with \(...\) / \[...\]
 * delimiters, which remark-math does not recognize. Normalize them to
 * $...$ / $$...$$ so math renders via KaTeX.
 */
export function normalizeMathDelimiters(text: string): string {
  return text
    .replace(/\\\[([\s\S]*?)\\\]/g, (_m, tex) => `$$${tex}$$`)
    .replace(/\\\(([\s\S]*?)\\\)/g, (_m, tex) => `$${tex}$`);
}
