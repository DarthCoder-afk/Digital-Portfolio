import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import preview from "../src/data/resume-preview.json";
import deployment from "../vercel.json";

describe("résumé privacy and deployment policy", () => {
  it("publishes only reviewed image pages and contact-free accessible text", () => {
    expect(preview.pages.length).toBeGreaterThan(0);
    for (const page of preview.pages) {
      expect(page.src).toMatch(/^\/resume\/[a-z0-9-]+\.webp$/);
      expect(page.width).toBeGreaterThan(0);
      expect(page.height).toBeGreaterThan(0);
      expect(page.text).not.toMatch(
        /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d(). -]{8,}\d)|https?:\/\/|linkedin\.com\/in\//i,
      );
      const file = readFileSync(`public${page.src}`);
      expect(file.subarray(8, 12).toString()).toBe("WEBP");
    }
    expect(
      readdirSync("public/resume").some((name) => /\.pdf$/i.test(name)),
    ).toBe(false);
  });

  it("does not link the unredacted source in the About component", () => {
    const source = readFileSync(
      "src/components/sections/AboutSection.jsx",
      "utf8",
    );
    expect(source).toContain("<ResumePreview");
    expect(source).not.toMatch(
      /VITE_RESUME_URL|drive\.google\.com|target="_blank"/,
    );
  });

  it("permits the existing structured data while blocking unapproved scripts and embedded documents", () => {
    const headers = deployment.headers.find(
      ({ source }) => source === "/(.*)",
    )!.headers;
    const csp = headers.find(
      ({ key }) => key === "Content-Security-Policy",
    )!.value;
    const html = readFileSync("index.html", "utf8");
    const inline = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    )![1];
    expect(csp).toContain(
      `'sha256-${createHash("sha256").update(inline).digest("base64")}'`,
    );
    const scripts = csp
      .split(";")
      .find((part) => part.trim().startsWith("script-src"))!;
    expect(scripts).not.toMatch(/unsafe-inline|unsafe-eval|https?:\/\//);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(html).not.toMatch(/\sonload=/);
  });
});
