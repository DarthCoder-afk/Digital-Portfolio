import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUpRight, RotateCcw, Send, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  MAX_CHAT_MESSAGES,
  MAX_INPUT_LENGTH,
  suggestedQuestions,
  type ChatMessage,
} from "../../lib/chat-contract";
import {
  answerPortfolioQuestion,
  type FaqAnswer,
} from "../../lib/portfolio-faq";
import { answerRevealDuration } from "../../lib/answer-animation";
import { AnswerText } from "./AnswerText";
import { ChatLauncher } from "./ChatLauncher";
import { SeanAvatar } from "./SeanAvatar";
import "../../styles/chat.css";

export function PortfolioChat({
  initialOpen = false,
}: {
  initialOpen?: boolean;
}) {
  const [open, setOpen] = useState(initialOpen);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastAnswer, setLastAnswer] = useState<FaqAnswer | null>(null);
  const [notice, setNotice] = useState("");
  const [inputError, setInputError] = useState("");
  const [scrolledUp, setScrolledUp] = useState(false);
  const [presentation, setPresentation] = useState<{
    id: string;
    duration: number;
  } | null>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const latestAnswerRef = useRef<HTMLLIElement>(null);
  const reducedMotion = useReducedMotion();
  const speaking = Boolean(open && presentation && !reducedMotion);
  const scrollToLatestAnswer = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const padding =
      Number.parseFloat(getComputedStyle(container).paddingTop) || 0;
    container.scrollTop = latestAnswerRef.current
      ? Math.max(0, latestAnswerRef.current.offsetTop - padding)
      : 0;
    setScrolledUp(false);
  }, []);

  useEffect(() => {
    if (!presentation) return;
    if (reducedMotion) {
      setPresentation(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setPresentation((current) =>
        current?.id === presentation.id ? null : current,
      );
    }, presentation.duration);
    return () => window.clearTimeout(timer);
  }, [presentation, reducedMotion]);

  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
  }, [open]);

  useLayoutEffect(() => {
    if (open) scrollToLatestAnswer();
  }, [messages, open, scrollToLatestAnswer]);

  useEffect(() => {
    const field = inputRef.current;
    if (field) {
      field.style.height = "auto";
      field.style.height = `${Math.min(field.scrollHeight, 120)}px`;
    }
  }, [input, open]);

  function close() {
    setPresentation(null);
    setOpen(false);
    launcherRef.current?.focus({ preventScroll: true });
  }

  function send(text: string) {
    if (!text.trim()) return;
    if (text.length > MAX_INPUT_LENGTH) {
      setInputError("Keep your question to 1,000 characters or fewer.");
      inputRef.current?.focus({ preventScroll: true });
      return;
    }
    const result = answerPortfolioQuestion(text, lastAnswer?.topic);
    const answerId = crypto.randomUUID();
    setMessages((previous) => [
      ...previous.slice(-(MAX_CHAT_MESSAGES - 2)),
      { id: crypto.randomUUID(), role: "user", content: text.trim() },
      { id: answerId, role: "assistant", content: result.content },
    ]);
    setPresentation(
      reducedMotion
        ? null
        : { id: answerId, duration: answerRevealDuration(result.content) },
    );
    setLastAnswer(result);
    setInput("");
    setInputError("");
    setNotice("");
    setScrolledUp(false);
    inputRef.current?.focus({ preventScroll: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    send(input);
  }

  function reset() {
    setPresentation(null);
    setMessages([]);
    setLastAnswer(null);
    setInput("");
    setInputError("");
    setNotice("New chat started.");
    setScrolledUp(false);
    inputRef.current?.focus({ preventScroll: true });
  }

  const suggestions = lastAnswer?.suggestions || suggestedQuestions;
  const questionButtons = (
    <div
      className="portfolio-chat__suggestions"
      aria-label={
        messages.length
          ? "Follow-up questions"
          : "Suggested recruiter questions"
      }
    >
      {suggestions.map((question) => (
        <button key={question} type="button" onClick={() => send(question)}>
          {question}
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  );

  return createPortal(
    <div className="portfolio-chat">
      <AnimatePresence>
        {open && (
          <motion.section
            id="sean-faq-panel"
            role="dialog"
            aria-labelledby="sean-faq-title"
            aria-describedby="sean-faq-description"
            className="portfolio-chat__panel"
            initial={reducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.18 }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.stopPropagation();
                close();
              }
            }}
          >
            <header className="portfolio-chat__header">
              <div className="portfolio-chat__identity">
                <SeanAvatar variant="header" speaking={speaking} />
                <div>
                  <p className="portfolio-chat__eyebrow">Portfolio / FAQ</p>
                  <h2 id="sean-faq-title">
                    Ask about Sean<span aria-hidden="true">↗</span>
                  </h2>
                </div>
              </div>
              <div className="portfolio-chat__actions">
                <button
                  className="portfolio-chat__icon"
                  type="button"
                  aria-label="Start new chat"
                  title="Start new chat"
                  disabled={messages.length === 0}
                  onClick={reset}
                >
                  <RotateCcw size={17} />
                </button>
                <button
                  className="portfolio-chat__icon"
                  type="button"
                  aria-label="Close portfolio assistant"
                  title="Close portfolio assistant (Escape)"
                  onClick={close}
                >
                  <X size={20} />
                </button>
              </div>
            </header>
            <p
              id="sean-faq-description"
              className="portfolio-chat__description"
            >
              Prepared answers from Sean’s portfolio.
            </p>
            <div
              ref={scrollRef}
              className="portfolio-chat__conversation"
              onScroll={() => {
                const element = scrollRef.current;
                if (!element) return;
                const answer = latestAnswerRef.current;
                const away = Boolean(
                  answer &&
                  answer.offsetTop > element.scrollTop + element.clientHeight,
                );
                setScrolledUp(away);
              }}
            >
              {messages.length === 0 && (
                <div className="portfolio-chat__welcome">
                  <span className="portfolio-chat__eyebrow">
                    A closer look at the work
                  </span>
                  <h3>
                    What would you
                    <br />
                    like to know?
                  </h3>
                  <p>
                    Explore Sean’s projects, technical skills, and experience,
                    or find the right way to get in touch.
                  </p>
                  {questionButtons}
                </div>
              )}
              <ol
                className="portfolio-chat__messages"
                aria-label="Conversation"
                aria-live="off"
              >
                {messages.map((message) => (
                  <li
                    key={message.id}
                    ref={
                      message.role === "assistant" &&
                      message.id === messages.at(-1)?.id
                        ? latestAnswerRef
                        : undefined
                    }
                    className={`portfolio-chat__message portfolio-chat__message--${message.role}`}
                  >
                    <span className="portfolio-chat__speaker">
                      {message.role === "user" ? "You" : "Portfolio FAQ"}
                    </span>
                    {message.role === "user" ? (
                      <div className="portfolio-chat__text">
                        <p className="portfolio-chat__question">
                          {message.content}
                        </p>
                      </div>
                    ) : (
                      <AnswerText
                        content={message.content}
                        revealDuration={
                          speaking && presentation?.id === message.id
                            ? presentation.duration
                            : 0
                        }
                        onNavigate={close}
                        onRevealEnd={() => setPresentation(null)}
                      />
                    )}
                  </li>
                ))}
              </ol>
              {speaking && (
                <button
                  type="button"
                  className="portfolio-chat__show-answer"
                  onClick={() => {
                    setPresentation(null);
                    inputRef.current?.focus({ preventScroll: true });
                  }}
                >
                  Show full answer
                </button>
              )}
              {messages.length > 0 && questionButtons}
              {notice && <p className="portfolio-chat__notice">{notice}</p>}
            </div>
            {scrolledUp && (
              <button
                type="button"
                className="portfolio-chat__latest"
                onClick={scrollToLatestAnswer}
              >
                <ArrowDown size={14} /> Latest answer
              </button>
            )}
            <form className="portfolio-chat__form" onSubmit={submit} noValidate>
              <label className="sr-only" htmlFor="sean-faq-input">
                Your question about Sean
              </label>
              <div className="portfolio-chat__composer">
                <textarea
                  className="resize-none"
                  ref={inputRef}
                  id="sean-faq-input"
                  value={input}
                  maxLength={MAX_INPUT_LENGTH}
                  rows={2}
                  placeholder="Ask about Sean’s work…"
                  aria-invalid={Boolean(inputError)}
                  aria-describedby={`sean-faq-help sean-faq-privacy${inputError ? " sean-faq-error" : ""}`}
                  onChange={(event) => {
                    setInput(event.target.value);
                    setInputError("");
                  }}
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      send(input);
                    }
                  }}
                />
                <button
                  className="portfolio-chat__send"
                  type="submit"
                  aria-label="Send question"
                  title="Send question"
                  disabled={!input.trim()}
                >
                  <Send size={18} />
                </button>
              </div>
              {inputError && (
                <p
                  id="sean-faq-error"
                  className="portfolio-chat__error"
                  role="alert"
                >
                  {inputError}
                </p>
              )}
              <div id="sean-faq-help" className="portfolio-chat__help">
                <span>Enter to send · Shift + Enter for a new line</span>
                <span>
                  {input.length}/{MAX_INPUT_LENGTH}
                </span>
              </div>
              <p id="sean-faq-privacy" className="portfolio-chat__privacy">
                Answers are looked up on this device. Questions stay in this tab
                and clear on refresh.
              </p>
            </form>
            <p
              className="sr-only"
              role="status"
              aria-live="polite"
              aria-atomic="true"
            >
              <span key={messages.at(-1)?.id || "empty"}>
                {notice ||
                  (lastAnswer ? `Portfolio FAQ: ${lastAnswer.content}` : "")}
              </span>
            </p>
          </motion.section>
        )}
      </AnimatePresence>
      <ChatLauncher
        ref={launcherRef}
        open={open}
        speaking={speaking}
        onClick={() => (open ? close() : setOpen(true))}
      />
    </div>,
    document.body,
  );
}
