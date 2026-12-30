# Redacted résumé preview

**View Resume** opens `ResumePreview`, a styled native modal dialog in the browser's top layer. It has an inert background, an explicit keyboard focus loop, Escape/backdrop/close dismissal, focus restoration, a scrollable document, zoom controls, an accessible text alternative, and a contact action. The modal pauses ScrollSmoother and restores its previous state and page scroll lock when dismissed. Motion respects the visitor's reduced-motion setting.

The public artifact is `public/resume/preview-page-1.webp`, with a contact-free transcript in `src/data/resume-preview.json`. It was generated from the résumé already configured in the project. The supplied document's professional content is preserved as a snapshot; it predates the newer Marie France role in the site's experience section. The modal directs visitors to contact Sean for a complete, up-to-date copy.

## What protects the private information

The original address, email, phone number, and LinkedIn contact line were covered before the document was rasterized. The visible blur is made from synthetic gray bars after the private content has been removed. Removing a CSS style or examining image pixels cannot reveal the original characters. The accessible transcript omits those entire lines. Images are saved without source document metadata or PDF annotations.

The browser receives no source PDF, Drive viewer, source URL, hidden original text, or PDF download/print toolbar. The local `VITE_RESUME_URL` setting was renamed to `RESUME_SOURCE_URL`, which Vite does not expose to client code. It is unused by the application. No source PDF is stored in the repository. Do not upload the source PDF to `public/` or use a `VITE_*` variable for a private document.

The image context menu and dragging are disabled as presentation conveniences. These are not access controls: visitors can capture or save anything displayed in a browser. The protection is permanent redaction, rather than a claim that screenshots or all attacks can be prevented.

**The original Google Drive file must be set to Restricted in Drive's sharing settings.** Removing its link from this application cannot revoke an existing public link or copies already shared. Remove the obsolete `VITE_RESUME_URL` environment variable from hosting settings and redeploy this site. The public preview still works because it is a separate local asset.

## Updating the preview safely

1. Keep the updated source PDF outside the project and outside every public/static directory.
2. Inspect every page. Update `scripts/resume-redactions.json` with the source SHA-256 and reviewed redaction rectangles in PDF points, using top-left coordinates. Include every contact/address/reference/identity field that should remain private.
3. Run `python scripts/prepare-resume-preview.py /private/path/to/resume.pdf` with `pdfplumber`, `pypdf`, `pypdfium2`, `reportlab`, and Pillow available. The bundled Codex PDF runtime has these packages. A changed source hash or detected contact text outside the mask causes the script to stop before overwriting the published preview.
4. Visually inspect every generated image and review the generated transcript. Never rely only on the automatic contact pattern check; it is a secondary safeguard, not a complete personal-data detector.
5. Run `npm test` and `npm run build`. The build includes `scripts/verify-public-build.mjs`, which rejects PDFs, original Drive links, personal email addresses, and unsafe preview metadata in the output.

The source hash is an integrity check for a reviewed file, not an encryption or authentication mechanism. The existing redaction map is valid only for that exact source document.

## Deployment hardening

`vercel.json` configures CSP, clickjacking restrictions, MIME-sniffing protection, referrer policy, permissions policy, and HTTPS persistence. The CSP permits self-hosted scripts plus the exact existing JSON-LD script hash; it does not permit arbitrary inline scripts or `eval`. Inline styles remain allowed because React and GSAP set runtime styles. The only non-local resource origins are the existing jsDelivr icon/font resources and EmailJS contact endpoint. PDF frames and objects are blocked.

Preview images are marked `no-store`, same-origin, and non-indexable. These headers apply when deployed to Vercel; they are not access controls and do not apply automatically on a different host. Check actual response headers and the contact form, icons, and animations on the deployed site. If the JSON-LD script in `index.html` changes, update its SHA-256 in the CSP; an automated test checks for drift.

References: [Vercel static header configuration](https://vercel.com/docs/project-configuration/vercel-json#headers), [Vercel CSP guidance](https://vercel.com/docs/cdn-security/security-headers), and [MDN CSP reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy).

## Verification

The generated image was visually inspected after redaction. The source-change guard was exercised with an unreviewed file and rejected it without changing the public preview. All 76 tests, TypeScript, ESLint, formatting, the production build, and its privacy scan pass. Component coverage includes native modal invocation, keyboard cycling, cancellation, focus/scroll restoration, zoom, image failure, and contact navigation; native browser inert/top-layer behavior is provided by `<dialog>`.

Live browser verification was unavailable in this session, and the response headers have not been verified on a deployed site. Test the modal on desktop/mobile and confirm production CSP behavior after redeploying. The static UI audit continues to report two pre-existing contact-form findings about validation ownership and textarea resize behavior; it reports no new modal findings. This work is not a full-site penetration test or a guarantee against all attacks.
