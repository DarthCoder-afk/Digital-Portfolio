import type { Ref } from "react";
import { SeanAvatar } from "./SeanAvatar";

// One launcher before and after lazy loading preserves its look and focus target.
export function ChatLauncher({
  onClick,
  loading = false,
  open = false,
  speaking = false,
  ref,
}: {
  onClick?: () => void;
  loading?: boolean;
  open?: boolean;
  speaking?: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      className="portfolio-chat__launcher"
      onClick={onClick}
      disabled={loading}
      aria-busy={loading}
      aria-expanded={open}
      aria-controls={loading ? undefined : "sean-faq-panel"}
      aria-haspopup="dialog"
      aria-label={
        loading ? "Opening portfolio assistant" : "Questions about me?"
      }
    >
      <SeanAvatar speaking={speaking} />
      <span className="portfolio-chat__launcher-bubble" aria-hidden="true">
        <span>
          {loading ? (
            "Opening…"
          ) : (
            <>
              Questions
              <br />
              about me?
            </>
          )}
        </span>
        <span className="portfolio-chat__launcher-mark">↗</span>
      </span>
    </button>
  );
}
