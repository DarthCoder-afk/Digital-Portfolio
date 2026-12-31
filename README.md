# Digital Portfolio

Personal portfolio site for **Sean Michael Borje** — a cinematic, scroll-driven developer portfolio built with React, Tailwind CSS, and GSAP.

Live design direction: oversized editorial typography, blueprint/HUD accents, alternating dark/light section surfaces, and smooth scroll-triggered motion.

## Features

- **Hero** — SplitText headline, ProfileCard portrait, and primary CTAs
- **About** — Blueprint-framed photo, scroll-revealed bio, highlight strip, and redacted résumé preview modal
- **Experience** — Centered zigzag timeline (right → left → right) with role details and project highlights
- **Skills** — Category tabs with dual LogoLoop marquee tracks
- **Projects** — Numbered editorial project cards with live demo links
- **Contact** — EmailJS-powered inquiry form and social channels
- **Navigation** — Fixed header with the SM pixel logo and scroll progress; a mobile icon dock with active-section tracking, accessible labels, safe-area spacing, and ScrollSmoother-aware section links
- **Motion** — GSAP ScrollTrigger reveals, ScrollSmoother, SplitText, and reduced-motion fallbacks
- **Responsive** — Mobile-optimized hero, skills, and navigation layouts
- **Ask about Sean** — Floating, keyboard-accessible FAQ assistant with local answers, recruiter prompts, project links, and in-memory chat history; no AI service or API key required

## Tech Stack

| Layer     | Tools                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------- |
| Framework | [React 19](https://react.dev/)                                                                                          |
| Build     | [Vite 6](https://vite.dev/)                                                                                             |
| Styling   | [Tailwind CSS v4](https://tailwindcss.com/)                                                                             |
| Motion    | [GSAP 3](https://gsap.com/) (ScrollTrigger, ScrollSmoother, SplitText), [Framer Motion](https://www.framer.com/motion/) |
| Email     | [EmailJS](https://www.emailjs.com/)                                                                                     |
| Icons     | [Lucide React](https://lucide.dev/)                                                                                     |
| Fonts     | Space Grotesk (display), Montserrat (body)                                                                              |

## Getting Started

### Prerequisites

- **Node.js 22.12+** and **pnpm 11** (use the checked-in lockfile)

### Installation

```bash
git clone https://github.com/DarthCoder-afk/Digital-Portfolio.git
cd Digital-Portfolio
pnpm install
```

### Environment Variables

The FAQ assistant and résumé preview need no environment variables. For the contact form, copy `.env.example` to `.env.local` and fill in the public configuration:

```env
VITE_EMAILJS_SERVICE_ID=your_service_id
VITE_EMAILJS_TEMPLATE_ID=your_template_id
VITE_EMAILJS_PUBLIC_KEY=your_public_key

```

### Development

```bash
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

The FAQ assistant answers entirely in the browser. No backend, AI account, API key, or database is needed. Once loaded, it can answer questions even if the visitor goes offline. Restart Vite after changing the optional contact-form environment variables.

### Production Build

```bash
pnpm build
pnpm preview
```

### Lint

```bash
pnpm lint
pnpm typecheck
pnpm test
```

`preview` serves the complete FAQ assistant from the static build. The original site remains JavaScript; the FAQ lookup, chat UI, and tests use TypeScript with a scoped strict typecheck.

## Portfolio FAQ assistant

The floating **Ask about Sean** panel provides prepared answers from the public portfolio. Its launcher pairs Sean's monochrome pixel character with a speech bubble saying **Questions about me?**, matching the blueprint theme. New replies reveal word by word while the character animates talking mouth frames. It is a deterministic FAQ lookup, not generative AI. It does not call an AI provider or send questions to a server, so it has no AI API usage charges. The character assets were created with the built-in ImageGen tool and are animated locally; see [character assets and prompts](docs/sean-avatar.md).

- Covers projects, skills, work history, contact details, listed availability, location, and the resume button.
- Recognizes named projects and technologies, including common spellings such as ReactJS, Next JS, and Postgres. For example, ask “Which projects use React?” or “What did Sean work on at White Cloak?”
- Supports a demo/source-link follow-up after a named project. Missing public links and questions outside its prepared topics receive a clear explanation and useful next questions.
- Facts come from `src/data/profile.js`, `projects.js`, `skills.js`, and `experience.js`. Edit those modules to update the answers; rebuild/redeploy to update a hosted copy. New topic aliases and answer templates live in `src/lib/portfolio-faq.ts`.
- Questions are limited to 1,000 characters. The last 20 question/answer pairs are held only in React memory and clear on refresh or **Start new chat**. No transcripts are stored, logged, or transmitted by the assistant.
- The non-modal panel preserves normal page navigation, keyboard focus, Escape to close, IME-safe Enter/Shift+Enter, reduced motion, mobile sizing, and manual scroll-up. Section links reuse the existing GSAP-aware navigation helper.
- On phones, the compact speech bubble sits above the character and hides while the chat is open. Opening the chat or choosing suggested questions keeps focus off the text field, so visitors can browse without triggering the mobile keyboard. The composer receives focus when the visitor chooses to type.
- The character settles after a brief introduction and replays on hover/focus. Only the newest reply gets a short word reveal and silent talking animation. **Show full answer** or focusing a reply link skips it; close, reset, and a new question cancel it. Reduced motion shows a static smile and complete answer immediately. The full answer is available to screen readers at once, and the shared launcher/header use an SM fallback if the sprite cannot load.
- Visitor messages render as plain text. FAQ Markdown does not render raw HTML, and links must match approved portfolio anchors, project URLs, or public contact destinations.

The previous AI endpoint, development API middleware, AI/Redis dependencies, and server configuration template have been removed. Any old OpenAI or Upstash variables are no longer used by this project. The separate EmailJS contact form retains its existing network behavior.

### Static deployment

Use the Vite preset, Node.js 22.x, install command `pnpm install --frozen-lockfile`, build command `pnpm build`, and output directory `dist`. The FAQ assistant and redacted résumé preview work with static hosting without server functions or chat secrets. Set only the optional `VITE_EMAILJS_*` values for the contact form. Standard hosting/provider terms and any separate contact-form usage still apply.

**View Resume** opens a local, redacted image preview with zoom, an accessible text alternative, and a **Request full résumé** link to the contact form. No original PDF or download toolbar is served. The build checks for accidental PDF/contact/Drive-link leaks. Browser-visible images can still be captured; the original private text is permanently removed from the preview. See [résumé privacy, regeneration, and deployment steps](docs/resume-preview.md). Restrict the original file's sharing in Google Drive, remove the old `VITE_RESUME_URL` hosting variable, and redeploy. `vercel.json` provides production browser security headers; it does not make the site immune to all attacks.

### Implementation files

| Files                                                                                                                     | Purpose                                                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/chat/PortfolioAssistant.tsx`, `PortfolioChat.tsx`; `src/styles/chat.css`                                  | On-demand loading, accessible chat panel, suggestions, local history, and safe message rendering                                |
| `src/components/chat/ChatLauncher.tsx`, `SeanAvatar.tsx`, `AnswerText.tsx`; `src/lib/answer-animation.ts`; `public/chat/` | Shared speech-bubble launcher, pixel speaking frames, cancellable word reveals, and reduced-motion behavior                     |
| `src/lib/portfolio-faq.ts`                                                                                                | Deterministic topic matching and prepared answers from existing public data                                                     |
| `src/data/profile.js`; `src/lib/chat-contract.ts`, `portfolio-links.ts`                                                   | Shared bio/contact facts, input/history bounds, and approved links                                                              |
| `tests/portfolio-faq.test.ts`, `portfolio-chat.test.tsx`                                                                  | Fact accuracy, topic matching, missing details, safe links, offline use without requests, keyboard focus, navigation, and reset |
| `.env.example`, `DESIGN.md`, `README.md`; `package.json`, `pnpm-lock.yaml`, `vite.config.js`, `tsconfig.json`             | Optional contact configuration, design/setup documentation, dependency cleanup, and local/static build configuration            |

## Project Structure

```text
├── public/                    # Static assets (profile image, card pattern, logo)
├── src/
│   ├── App.jsx                # Router + global Toaster
│   ├── main.jsx               # App entry point
│   ├── components/
│   │   ├── chat/              # Local portfolio FAQ assistant
│   │   ├── sections/          # Page sections (composed in Home)
│   │   │   ├── HeroSection.jsx
│   │   │   ├── AboutSection.jsx
│   │   │   ├── ExperienceSection.jsx
│   │   │   ├── SkillSection.jsx
│   │   │   ├── ProjectSection.jsx
│   │   │   ├── ContactSection.jsx
│   │   │   └── FooterSection.jsx
│   │   ├── effects/           # Motion and ambient visuals
│   │   │   ├── SmoothScroll.jsx
│   │   │   ├── BlueprintGrid.jsx
│   │   │   ├── LogoLoop.jsx
│   │   │   ├── Reveal.jsx
│   │   │   └── TextType.jsx
│   │   ├── layout/            # App shell
│   │   │   └── NavBar.jsx
│   │   └── ui/                # Reusable UI pieces
│   │       ├── BlueprintFrame.jsx
│   │       ├── ProfileCard.jsx
│   │       ├── ToastComponent.jsx
│   │       └── ToasterComponent.jsx
│   ├── data/                  # Portfolio content (edit here to update site copy)
│   │   ├── experience.js      # Work history + project highlights
│   │   ├── skills.js          # Skill list + category tabs
│   │   ├── projects.js        # Featured project cards
│   │   └── profile.js         # Shared public bio/contact facts
│   ├── hooks/
│   │   ├── use-toast.js
│   │   └── useReveal.js
│   ├── lib/
│   │   ├── portfolio-faq.ts   # Prepared answers and topic matching
│   │   ├── gsap.js            # GSAP plugin registration + reduced-motion helper
│   │   ├── scrollToSection.js # ScrollSmoother-aware section scrolling
│   │   └── utils.js           # cn() and shared utilities
│   ├── pages/
│   │   └── Home.jsx           # Main portfolio page
│   └── styles/
│       ├── index.css          # Theme tokens, section surfaces, blueprint styles
│       ├── chat.css           # FAQ panel styles
│       └── ProfileCard.css    # ProfileCard component styles
├── index.html
├── vite.config.js             # Vite + Tailwind + @ path alias
└── package.json
```

## Sections

| #   | Section    | Surface |
| --- | ---------- | ------- |
| —   | Hero       | Dark    |
| 02  | About      | Light   |
| 03  | Experience | Dark    |
| 04  | Skills     | Light   |
| 05  | Projects   | Dark    |
| 06  | Contact    | Light   |
| —   | Footer     | Dark    |

## Deployment

Configured for static hosting (e.g. [Vercel](https://vercel.com/)). Set the same `VITE_EMAILJS_*` environment variables in your hosting provider for the contact form to work in production.

## License

This project is open source and available under the [MIT License](LICENSE).

## Contact

**Sean Michael Borje**

- GitHub: [@DarthCoder-afk](https://github.com/DarthCoder-afk)
- LinkedIn: [seanmichaelarriolaborje](https://www.linkedin.com/in/seanmichaelarriolaborje)

Project repository: [github.com/DarthCoder-afk/Digital-Portfolio](https://github.com/DarthCoder-afk/Digital-Portfolio)
