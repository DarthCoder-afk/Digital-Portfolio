import { Info, Keyboard } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MAX_INPUT_LENGTH } from "../../lib/chat-contract";

const tips = [
  {
    id: "sean-faq-help",
    label: "Typing tips",
    icon: Keyboard,
    text: "Enter to send · Shift + Enter for a new line",
  },
  {
    id: "sean-faq-privacy",
    label: "Privacy",
    icon: Info,
    text: "Answers are looked up on this device. Questions stay in this tab and clear on refresh.",
  },
] as const;

export function ChatHelpTips({ characterCount }: { characterCount: number }) {
  const [active, setActive] = useState<{ id: string; pinned: boolean } | null>(
    null,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const pointerFocus = useRef(false);

  useEffect(() => {
    if (!active) return;
    function dismissOutside(event: Event) {
      if (!rootRef.current?.contains(event.target as Node)) setActive(null);
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      // Dismiss this overlay before the surrounding chat handles Escape.
      event.preventDefault();
      event.stopPropagation();
      setActive(null);
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape, true);
    };
  }, [active]);

  return (
    <div className="portfolio-chat__help" ref={rootRef}>
      <div className="portfolio-chat__tips">
        {tips.map(({ id, label, icon: Icon, text }) => (
          <span
            className="portfolio-chat__tip"
            key={id}
            onPointerEnter={(event) => {
              if (event.pointerType !== "touch")
                setActive((current) =>
                  current?.pinned ? current : { id, pinned: false },
                );
            }}
            onPointerLeave={(event) => {
              if (event.currentTarget.contains(document.activeElement)) return;
              setActive((current) =>
                current?.id === id && !current.pinned ? null : current,
              );
            }}
          >
            <button
              type="button"
              className="portfolio-chat__tip-trigger"
              aria-describedby={id}
              aria-controls={id}
              aria-expanded={active?.id === id}
              onPointerDown={() => {
                pointerFocus.current = true;
              }}
              onPointerCancel={() => {
                pointerFocus.current = false;
              }}
              onFocus={() => {
                if (!pointerFocus.current) setActive({ id, pinned: false });
                pointerFocus.current = false;
              }}
              onBlur={() => {
                setActive((current) => (current?.id === id ? null : current));
              }}
              onClick={() => {
                pointerFocus.current = false;
                setActive((current) =>
                  current?.id === id && current.pinned
                    ? null
                    : { id, pinned: true },
                );
              }}
            >
              <Icon size={14} aria-hidden="true" />
              {label}
            </button>
            <span
              id={id}
              role="tooltip"
              className="portfolio-chat__tooltip"
              hidden={active?.id !== id}
            >
              <span className="portfolio-chat__tooltip-surface">{text}</span>
            </span>
          </span>
        ))}
      </div>
      <span
        className="portfolio-chat__character-count"
        aria-label={`${characterCount} of ${MAX_INPUT_LENGTH} characters`}
      >
        {characterCount}/{MAX_INPUT_LENGTH}
      </span>
    </div>
  );
}
