import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}

for (const path of filesIn("dist")) {
  const content = readFileSync(path);
  if (/\.pdf$/i.test(path) || content.subarray(0, 5).toString() === "%PDF-") {
    throw new Error(`A PDF was included in the public build: ${path}`);
  }
  if (
    /\.(html|js|json|map|txt)$/i.test(path) &&
    /drive\.google\.com|docs\.google\.com\/(?:gview|viewer)|[\w.+-]+@(?:gmail|yahoo)\.com/i.test(
      content.toString(),
    )
  ) {
    throw new Error(
      `Potential original-document or personal-contact leak in ${path}`,
    );
  }
}

const preview = JSON.parse(
  readFileSync("src/data/resume-preview.json", "utf8"),
);
for (const page of preview.pages) {
  if (
    !/^\/resume\/[a-z0-9-]+\.webp$/.test(page.src) ||
    /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d(). -]{8,}\d)|https?:\/\/|linkedin\.com\/in\//i.test(
      page.text,
    )
  ) {
    throw new Error(
      "Preview metadata needs a new privacy review before publishing.",
    );
  }
}
console.log(
  "Public build privacy checks passed: redacted images only; no PDF, original Drive link, or personal contacts.",
);
