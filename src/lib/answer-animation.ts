/** Presentation only: the full local answer is available immediately. */
export function answerRevealDuration(content: string) {
  return (
    Math.min(1800, Math.max(320, content.trim().split(/\s+/).length * 22)) + 180
  );
}

// Minimal HAST shape keeps this plugin independent of optional type packages.
type WordNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: WordNode[];
};

/** Wrap Markdown text after parsing so links, lists and emphasis stay intact. */
export function rehypeAnswerWords({ duration }: { duration: number }) {
  return (tree: WordNode) => {
    let count = 0;
    function countWords(node: WordNode) {
      if (node.type === "text") count += node.value?.match(/\S+/g)?.length || 0;
      node.children?.forEach(countWords);
    }
    countWords(tree);
    let index = 0;
    const step = (duration - 180) / Math.max(1, count - 1);
    function wrapWords(node: WordNode) {
      if (!node.children) return;
      node.children = node.children.flatMap((child) => {
        if (child.type !== "text" || !child.value) {
          wrapWords(child);
          return [child];
        }
        return child.value
          .split(/(\s+)/)
          .filter(Boolean)
          .map((value): WordNode => {
            if (/^\s+$/.test(value)) return { type: "text", value };
            return {
              type: "element",
              tagName: "span",
              properties: {
                className: ["portfolio-chat__word"],
                style: `animation-delay:${Math.round(index++ * step)}ms`,
              },
              children: [{ type: "text", value }],
            };
          });
      });
    }
    wrapWords(tree);
  };
}
