---
version: alpha
name: Digital Portfolio
description: Sean's editorial developer portfolio with monochrome blueprint details.
colors:
  primary: "#ffffff"
  background: "#0a0a0a"
  card: "#0f0f0f"
  muted: "#1a1a1a"
  border: "#292929"
typography:
  display:
    fontFamily: '"Space Grotesk Variable", "Space Grotesk", system-ui, sans-serif'
  body:
    fontFamily: '"Montserrat", system-ui, sans-serif'
  utility:
    fontFamily: "ui-monospace, monospace"
rounded:
  panel: "14px"
  input: "7px"
  pill: "999px"
spacing:
  chat-padding: "1.25rem"
  page-max: "1400px"
components:
  assistant:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
---

# Digital Portfolio Design

## Overview

Recruiters and prospective collaborators should be able to inspect Sean's real work quickly. Preserve the existing editorial scale, technical drawing details, and alternating monochrome section surfaces. The portfolio is an English brand surface; the assistant is a compact product surface within it. Its signature is the same small uppercase blueprint label above Space Grotesk headings, with restrained arrow details. Avoid colorful chatbot mascots or a separate visual identity.

Runtime tokens remain canonical (ownership model B): `src/styles/index.css` owns HSL colors, font families, and Tailwind adapters. This document mirrors their rounded hex equivalents. Chat components consume those runtime variables through `src/styles/chat.css`; no token generation is required.

## Colors

`--background`, `--foreground`, `--card`, `--muted`, `--border`, and `--accent` drive the assistant. It stays dark like the fixed navigation even while the underlying section becomes light. The assistant's quiet text uses foreground at 65% to preserve contrast. Focus rings remain white. The global scrollbar baseline uses `--scrollbar-thumb`, `--scrollbar-track`, `--scrollbar-hover`, and `--scrollbar-active` from the main stylesheet, with an automatic forced-colors fallback.

## Typography

Space Grotesk carries headings and the launcher. Montserrat carries messages and controls. Monospace labels mark speaker and context. Keep body text sentence case, use a 16px input on phones to avoid focus zoom, and allow long words/URLs to wrap.

## Layout

Below 768px, `NavBar` replaces the full-screen mobile menu with `MobileNavDock`: a persistent, non-modal row of six icon-only section links. Keep the SM logo and social links in the top bar. The dock is at most 360px wide, 64px high, and floats above the bottom safe area with 12px edge spacing. The dock, icon buttons, and labels use fully rounded capsule edges, sharing the local `--mobile-dock-radius: 999px` token. Six equal cells retain at least 44px targets at a 320px viewport. The selected section uses a white capsule and small underline; all links retain accessible names and labels on hover/focus. A tap navigates immediately. Escape dismisses a visible label. The document remains scrollable without a backdrop or scroll lock. The same section list and GSAP-aware link handler own desktop and dock navigation, and scrolling/refresh updates `aria-current="location"` in both, including with reduced motion.

The main stylesheet owns `--mobile-dock-height`, `--mobile-dock-edge`, and `--mobile-dock-clearance`. The clearance is zero on desktop and the dock height plus 12px below 768px. The FAQ launcher/panel and footer consume it so the dock cannot cover them. Use denser chat padding on short mobile viewports to preserve reading space. Preserve bottom scroll padding for keyboard-focused page controls. The dock uses layer 110, below the top navigation (120) and native résumé dialog, with no transformed content ancestor.

The assistant is portaled to the document body, outside the transformed GSAP content. It uses a 420px panel with a flexible internal message scroller, viewport-constrained height, and safe-area margins. At narrow widths it becomes nearly full width. The document remains scrollable. No shared page shell receives a fixed height from chat.

## Elevation & Depth

Hairline borders and dark tonal surfaces separate content. Only the floating assistant uses a broad shadow. The chat layer is 100, below existing mobile navigation (110/120). Do not blur the message text or place a backdrop over the page.

## Shapes

The portfolio identity is an **SM pixel monogram** on a dark, stepped square tile. The two quiet blueprint corners and a single bright cursor pixel connect the mark to the site's technical details and pixel character. `public/favicon.svg` is the canonical vector source, drawn on a 32px grid so its 2px strokes remain legible at 16px. `NavBar` uses the same SVG as a 32px home-link logo on desktop and mobile, with a 44px pointer target, a visible focus ring, and an accessible full-name/Home label. Keep logo dimensions reserved before the image loads. Use the SVG for modern tabs, the ICO/32px PNG for fallbacks, and an opaque 180px version for Apple home-screen bookmarks. A 512px PNG is available for reuse. Keep the icon static, monochrome, and free of fine text. Export details live in `docs/portfolio-icon.md`.

The assistant's signature is a monochrome pixel-art bust of Sean beside a compact speech bubble reading “Questions about me?” A fine square guide and crosshair details connect the character to the blueprint theme. Keep the character's stepped outline intact. The bubble has a small tail centered on its left edge, pointing to Sean, with an inherited fill and border so the join stays continuous on hover. Its corners are 10px with a 2px trailing corner; the entire character/bubble pair is one button. The chat panel uses 14px corners, its composer 7px, and user messages 10px with a small trailing corner. Lucide line icons match the existing site.

## Components

`ResumePreview` is the canonical modal for the résumé. It uses a styled native `<dialog>` in the browser's top layer, portaled outside transformed content, above the navigation and FAQ. Unlike the non-modal assistant, it makes the background inert, traps keyboard focus, locks page scrolling, pauses ScrollSmoother, and restores the trigger/state on dismissal. Escape, close, and backdrop clicks dismiss it. The document scrolls internally while the title, privacy notice, zoom controls, and contact action stay reachable. On phones the footer stacks and the dialog respects viewport safe areas. Respect reduced motion.

The résumé uses the existing dark blueprint palette, Space Grotesk title, monospace utility labels, 14px surface corners, and a white paper image inside a muted scroller. The privacy notice says that personal address/contact details are hidden and invites contact for a complete, up-to-date résumé. Publish only permanently redacted, flattened image assets and a redacted accessible transcript. Never embed the original PDF/Drive URL or hide private text only through CSS. There is no download toolbar; do not claim browser-visible material cannot be captured. The full-copy action closes the modal before using the canonical section navigation to the contact form.

`PortfolioChat` owns the conversation form, local FAQ answers, suggested follow-ups, scroll-to-latest control, and panel. It is deliberately a **non-modal dialog**: no backdrop, no focus trap, and page navigation stays available. Opening focuses the dialog itself, not the composer, so visitors can browse suggested questions without opening a phone keyboard. Suggested questions, reset, and skipping a reveal also focus the dialog. Only an explicit typed submission or input-validation correction restores composer focus. Escape and close restore focus to the launcher. Use the existing `handleSectionLinkClick` utility for navigation and GSAP offsets.

`ChatLauncher` owns the same character/bubble launcher before and after lazy loading, so its size, label, and focus behavior remain consistent. `SeanAvatar` owns the decorative pixel character and fallback monogram; it appears in both the launcher and header. The square transparent sprite in `public/chat/sean-assistant-speaking-sprite.png` contains a 2×2 grid: smile/blink above, two speaking mouth shapes below. Keep the character within the existing grayscale palette. Use pixelated image rendering, integer-pixel vertical steps, and no rotations to preserve crisp edges. The generated asset and full creation prompt are documented in `docs/sean-avatar.md`.

The launcher is 274px wide on desktop with an 80px character. Below 640px, use a 64px character button with a short 148px speech bubble positioned above it, with the tail pointing down to the character. Keep the button's footprint at 64px so the empty space beside the character does not block the page. Hide the speech bubble while the chat is open, freeing space for the panel. The header character is 40px, reduced to 32px on phones. Panel offsets reserve room for the compact character and fixed navigation. The introductory bob/blink lasts 4.8 seconds and then settles. Hover and keyboard focus deliberately animate the character again. At the user's request, each new answer now pairs a short word reveal with talking mouth frames in both avatars. This is silent presentation of an already available local answer; no simulated thinking or generation status is added. Reduced-motion overrides every character animation and transform, including hover/speaking rules, and leaves the open-eye smile visible with the complete answer immediately.

The launcher's speech bubble and accessible action both say **Questions about me?**. The heading stays **Ask about Sean**. Label the panel **Portfolio / FAQ** and the answer speaker **Portfolio FAQ**. Explicitly describe prepared answers from the site; the character is a visual likeness and the answers remain identified as portfolio FAQs.

Sending performs a synchronous lookup in `src/lib/portfolio-faq.ts`. No network request, paid service, artificial typing delay, or streaming state is involved. A missing match explains the limitation and offers relevant questions/contact links. Answers retain recorded role dates and basic/proficient skill distinctions. Unknown personal details are never inferred.

`AnswerText` preserves parsed Markdown and approved links while `rehypeAnswerWords` applies a sequential word fade, capped below two seconds. Reserve the full text layout immediately to prevent reflow. Only the newest answer animates. **Show full answer**, focusing a reply link, close, reset, or a new question cancels the prior presentation. Announce the full reply once in the existing live region; never announce individual words. The input remains usable throughout the presentation.

The last 20 question/answer pairs remain in memory only. Enter sends and Shift+Enter inserts a newline, with IME composition respected. New chat clears local history and context. Typed submissions preserve input focus; all browsing actions keep focus on a non-editable surface. Sending a question or reopening the panel aligns the start of the newest answer with the conversation's top padding before paint, so the follow-up questions below it cannot push the answer out of view. The conversation owns this scroll; the page stays in place. Manual reading is undisturbed by the word reveal and its completion. **Latest answer** returns to that same answer anchor and is shown only when the newest answer is below the visible conversation. Announce the completed answer in a polite live region. Once loaded, the FAQ works offline.

The assistant has empty, answered, unmatched, validation-error, and load-error states. The existing toast system remains for the separate contact form. Controls have visible focus, hover, active, and disabled states. Motion is limited to the panel entrance and the portrait behavior above. Visitor messages render as plain text. Approved portfolio links are the only navigable destinations in the FAQ's Markdown; raw HTML is not rendered.

`ChatHelpTips` owns the composer's keyboard and privacy guidance. Keep the character count visible and place the longer notes in monochrome tooltips above a compact row of labeled, 44px-high controls. The overlays stay within the composer's width without moving the conversation. Hover and keyboard focus reveal a tip; click or tap pins it until another tap, outside interaction, or Escape. Only one tip is visible at a time. Escape dismisses a tip before closing the chat, and tip controls never focus the composer. Preserve both descriptions on the textarea for screen readers even when the visual tooltips are hidden. Validation errors remain inline.

## Do's and Don'ts

- Reuse public data modules for both the page and the local FAQ answers.
- Preserve the existing section layout and typography.
- Keep interface messages brief, factual, and explicit about the FAQ's scope.
- Do not fabricate portfolio facts, expose secrets, or imply live messages from Sean.
