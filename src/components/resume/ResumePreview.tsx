import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ShieldCheck, X, ZoomIn, ZoomOut } from "lucide-react";
import { ScrollSmoother } from "../../lib/gsap";
import { handleSectionLinkClick } from "../../lib/scrollToSection";
import preview from "../../data/resume-preview.json";
import "../../styles/resume.css";

export function ResumePreview({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [zoom, setZoom] = useState(1);
  const [failedPages, setFailedPages] = useState<number[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const smoother = ScrollSmoother.get();
    const previouslyPaused = smoother?.paused();
    smoother?.paused(true);
    document.body.style.overflow = "hidden";
    // A styled native dialog provides top-layer placement and inert background.
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      smoother?.paused(previouslyPaused || false);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected)
        previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className="resume-preview"
      aria-labelledby="resume-preview-title"
      aria-describedby="resume-preview-description"
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const controls = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), a[href], summary, [tabindex="0"]',
          ),
        );
        const first = controls[0];
        const last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="resume-preview__surface">
        <header className="resume-preview__header">
          <div>
            <p className="resume-preview__eyebrow">
              Sean Michael Borje / Preview
            </p>
            <h2 id="resume-preview-title">Résumé preview</h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="resume-preview__icon"
            onClick={onClose}
            aria-label="Close résumé preview"
            title="Close résumé preview (Escape)"
          >
            <X size={21} aria-hidden="true" />
          </button>
        </header>

        <div className="resume-preview__notice">
          <ShieldCheck size={19} aria-hidden="true" />
          <p id="resume-preview-description">
            Personal address and contact details are hidden. Please get in touch
            for the complete, up-to-date résumé.
          </p>
        </div>

        <div className="resume-preview__toolbar" aria-label="Preview controls">
          <span>Preview only</span>
          <div>
            <button
              type="button"
              className="resume-preview__icon"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={zoom <= 1}
              onClick={() => setZoom((value) => Math.max(1, value - 0.25))}
            >
              <ZoomOut size={18} aria-hidden="true" />
            </button>
            <output aria-live="polite" aria-label="Preview zoom">
              {Math.round(zoom * 100)}%
            </output>
            <button
              type="button"
              className="resume-preview__icon"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={zoom >= 2}
              onClick={() => setZoom((value) => Math.min(2, value + 0.25))}
            >
              <ZoomIn size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div
          className="resume-preview__document"
          tabIndex={0}
          role="region"
          aria-label="Redacted résumé document"
        >
          <div
            className="resume-preview__pages"
            style={{ width: `${zoom * 100}%` }}
          >
            {preview.pages.map((page, index) => (
              <figure key={page.src} className="resume-preview__page">
                {failedPages.includes(index) ? (
                  <p className="resume-preview__error" role="alert">
                    This preview page couldn’t load. The text version below is
                    still available, or contact Sean for a copy.
                  </p>
                ) : (
                  <img
                    src={page.src}
                    width={page.width}
                    height={page.height}
                    alt={`Résumé page ${index + 1}. Personal contact details are redacted; a text version follows.`}
                    draggable={false}
                    onContextMenu={(event) => event.preventDefault()}
                    onError={() => setFailedPages((pages) => [...pages, index])}
                  />
                )}
                <figcaption>
                  Sean Michael Borje · Redacted preview · Page {index + 1} of{" "}
                  {preview.pages.length}
                </figcaption>
              </figure>
            ))}
          </div>
          <details className="resume-preview__transcript">
            <summary>Read résumé as text</summary>
            {preview.pages.map((page) => (
              <p key={page.src}>{page.text}</p>
            ))}
          </details>
        </div>

        <footer className="resume-preview__footer">
          <p>
            For the full résumé and all details, please communicate with Sean.
          </p>
          <a
            href="#contact"
            onClick={(event) => {
              event.preventDefault();
              onClose();
              // Restore the page and ScrollSmoother before starting navigation.
              window.requestAnimationFrame(() => {
                handleSectionLinkClick(event, "#contact");
                document
                  .querySelector<HTMLInputElement>("#contact input")
                  ?.focus({ preventScroll: true });
              });
            }}
          >
            Request full résumé <ArrowUpRight size={17} aria-hidden="true" />
          </a>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}
