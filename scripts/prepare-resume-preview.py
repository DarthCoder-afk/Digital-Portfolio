"""Create public raster previews without publishing the private source PDF.

Run against a privately stored PDF after reviewing the rectangles in
resume-redactions.json. A changed source fails closed until reviewed again.
Requires pdfplumber, pypdf, pypdfium2, reportlab and Pillow (bundled runtime).
"""

import hashlib
import io
import json
from pathlib import Path
import re
import sys

import pdfplumber
from PIL import Image, ImageDraw, ImageFilter
from pypdf import PdfReader, PdfWriter
import pypdfium2 as pdfium
from reportlab.pdfgen import canvas


ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "scripts/resume-redactions.json").read_text())
SENSITIVE = re.compile(
    r"[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+?\d[\d(). -]{8,}\d)|"
    r"https?://|www\.|linkedin\.com/in/|facebook\.com/",
    re.I,
)


def intersects(line, rect):
    x0, top, x1, bottom = rect
    return line["x1"] > x0 and line["x0"] < x1 and line["bottom"] > top and line["top"] < bottom


def prepare(source):
    source_bytes = source.read_bytes()
    if hashlib.sha256(source_bytes).hexdigest() != CONFIG["sourceSha256"]:
        raise ValueError("Source changed: review every page and update the redaction map before publishing.")

    reader = PdfReader(io.BytesIO(source_bytes))
    if len(reader.pages) != len(CONFIG["pages"]):
        raise ValueError("Page count changed; a new privacy review is required.")

    prepared = []
    with pdfplumber.open(io.BytesIO(source_bytes)) as pdf:
        for index, page in enumerate(pdf.pages):
            redactions = CONFIG["pages"][index]["redactions"]
            public_lines = []
            for line in page.extract_text_lines():
                if any(intersects(line, rect) for rect in redactions):
                    continue
                if SENSITIVE.search(line["text"]):
                    raise ValueError(f"Potential private text outside the mask on page {index + 1}; review required.")
                public_lines.append(line["text"])

            # Cover the source at PDF level, then rasterize. No PDF/text layer is published.
            overlay_buffer = io.BytesIO()
            overlay = canvas.Canvas(overlay_buffer, pagesize=(page.width, page.height))
            overlay.setFillColorRGB(1, 1, 1)
            for x0, top, x1, bottom in redactions:
                overlay.rect(x0, page.height - bottom, x1 - x0, bottom - top, fill=1, stroke=0)
            overlay.save()
            redacted_page = reader.pages[index]
            redacted_page.merge_page(PdfReader(overlay_buffer).pages[0])
            writer = PdfWriter()
            writer.add_page(redacted_page)
            raster_source = io.BytesIO()
            writer.write(raster_source)
            document = pdfium.PdfDocument(raster_source.getvalue())
            image = document[0].render(scale=2).to_pil().convert("RGB")

            # Blur synthetic bars only. The private pixels underneath were already removed.
            for x0, top, x1, bottom in redactions:
                box = tuple(round(value * 2) for value in (x0, top, x1, bottom))
                mask = Image.new("RGB", (box[2] - box[0], box[3] - box[1]), "white")
                draw = ImageDraw.Draw(mask)
                width, height = mask.size
                draw.rounded_rectangle((width * .04, height * .2, width * .96, height * .42), radius=4, fill="#a3a3a3")
                draw.rounded_rectangle((width * .25, height * .6, width * .75, height * .82), radius=4, fill="#b5b5b5")
                image.paste(mask.filter(ImageFilter.GaussianBlur(4)), box[:2])

            public_image = Image.new("RGB", image.size, "white")
            public_image.paste(image)
            filename = f"preview-page-{index + 1}.webp"
            prepared.append((filename, public_image, {
                "src": f"/resume/{filename}",
                "width": public_image.width,
                "height": public_image.height,
                "text": "\n".join(public_lines),
            }))

    destination = ROOT / "public/resume"
    destination.mkdir(parents=True, exist_ok=True)
    for filename, image, _ in prepared:
        image.save(destination / filename, format="WEBP", lossless=True, method=6)
    manifest = {"pages": [entry for _, _, entry in prepared]}
    (ROOT / "src/data/resume-preview.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Prepared {len(prepared)} redacted image page(s) and a contact-free accessible transcript. No PDF published.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: python scripts/prepare-resume-preview.py /private/path/to/resume.pdf")
    prepare(Path(sys.argv[1]))
