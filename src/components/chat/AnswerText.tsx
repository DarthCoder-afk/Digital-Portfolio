import ReactMarkdown from "react-markdown";
import { rehypeAnswerWords } from "../../lib/answer-animation";
import { safePortfolioLink } from "../../lib/portfolio-links";
import { handleSectionLinkClick } from "../../lib/scrollToSection";

export function AnswerText({
  content,
  revealDuration = 0,
  onNavigate,
  onRevealEnd,
}: {
  content: string;
  revealDuration?: number;
  onNavigate: () => void;
  onRevealEnd: () => void;
}) {
  return (
    <div
      className={`portfolio-chat__text${revealDuration ? " portfolio-chat__text--revealing" : ""}`}
      onFocusCapture={revealDuration ? onRevealEnd : undefined}
    >
      <ReactMarkdown
        allowedElements={[
          "p",
          "a",
          "ul",
          "ol",
          "li",
          "strong",
          "em",
          "br",
          "code",
          "span",
        ]}
        unwrapDisallowed
        rehypePlugins={
          revealDuration
            ? [[rehypeAnswerWords, { duration: revealDuration }]]
            : []
        }
        urlTransform={(url) => safePortfolioLink(url) || ""}
        components={{
          a: ({ href, children }) => {
            if (!href || !safePortfolioLink(href))
              return <span>{children}</span>;
            const internal = href.startsWith("#");
            return (
              <a
                href={href}
                target={
                  internal || href.startsWith("mailto:") ? undefined : "_blank"
                }
                rel={internal ? undefined : "noopener noreferrer"}
                onClick={
                  internal
                    ? (event) =>
                        handleSectionLinkClick(event, href, { onNavigate })
                    : undefined
                }
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
