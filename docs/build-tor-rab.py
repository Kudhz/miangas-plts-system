#!/usr/bin/env python3
"""Build HTML/PDF for TOR and RAB documents from markdown."""
import html
import pathlib
import re
import subprocess
import markdown

CSS = '''
@page { size: A4; margin: 15mm 18mm 15mm 20mm; }
* { box-sizing: border-box; }
body { font-family: "Liberation Serif", "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.3; color: #000; margin: 0; }
.kop { display: flex; align-items: center; gap: 5mm; border-bottom: 3px double #000; padding-bottom: 2mm; margin-bottom: 5mm; }
.kop-logo { width: 20mm; height: auto; flex: 0 0 20mm; }
.kop-text { flex: 1; text-align: center; }
.kop-line1, .kop-line2 { font-size: 12pt; font-weight: 700; line-height: 1.25; }
.kop-line3 { font-size: 15pt; font-weight: 700; line-height: 1.3; margin-top: 0.8mm; }
.kop-address { font-family: "Liberation Sans", Arial, sans-serif; font-size: 8.5pt; line-height: 1.35; margin-top: 1mm; }
h2 { font-size: 11pt; font-weight: 700; margin: 5mm 0 2mm; page-break-after: avoid; }
h3 { font-size: 11pt; font-weight: 700; margin: 3.5mm 0 1.5mm; page-break-after: avoid; }
p { margin: 0 0 2.5mm; text-align: justify; }
ul, ol { margin: 0 0 2.5mm 5mm; padding-left: 5mm; }
li { margin-bottom: 1mm; }
hr { border: 0; border-top: 1px solid #000; margin: 4mm 0; }
.doc-title { text-align: center; font-weight: 700; font-size: 12pt; line-height: 1.35; margin: 4mm 0 5mm; }
.attachment-title { font-weight: 700; margin: 5mm 0 2mm; page-break-before: always; }
table { width: 100%; border-collapse: collapse; margin: 2mm 0 4mm; font-family: "Liberation Sans", Arial, sans-serif; font-size: 9pt; }
th, td { border: 0.5pt solid #000; padding: 1.4mm 2mm; vertical-align: top; }
th { background: #e9eef3; font-weight: 700; text-align: center; }
tr { page-break-inside: avoid; }
table.meta { font-family: "Liberation Serif", "Times New Roman", serif; font-size: 10.5pt; margin-bottom: 4mm; }
table.meta th, table.meta td { border: none; padding: 0.7mm 1.5mm; background: none; text-align: left; }
table.meta thead { display: none; }
table.meta td:first-child { width: 36%; white-space: nowrap; }
table.timeline th, table.timeline td { text-align: center; }
table.timeline td:first-child { text-align: left; }
table.rab-table { font-size: 7.8pt; }
table.rab-table th, table.rab-table td { padding: 0.95mm 1.5mm; }
table.rab-table th { background: #dbe4ec; }
table.rab-table td:first-child { text-align: center; }
table.rab-table tr.total-row td { font-weight: 700; background: #eef2f6; }
.signature { width: 82mm; margin: 5mm 0 0 auto; text-align: center; page-break-inside: avoid; font-size: 10pt; line-height: 1.28; }
.signature-date { text-align: left; margin-bottom: 1mm; }
.signature-title { font-weight: 700; }
.signature-space { height: 14mm; }
.signature-name { font-weight: 700; }
.signature-detail { font-size: 9pt; }
.signature-row { display: flex; justify-content: space-between; gap: 4mm; margin-top: 8mm; page-break-inside: avoid; }
.signature-col { flex: 1; text-align: center; font-size: 9pt; line-height: 1.3; }
.signature-col .signature-title { font-weight: 700; font-size: 8.6pt; }
.signature-col .signature-name { font-size: 8.3pt; white-space: nowrap; }
.signature-col .signature-space { height: 17mm; }
.signature-col .signature-detail { font-size: 8.5pt; }
strong { font-weight: 700; }
.catatan { page-break-before: always; }
'''

DOCS_DIR = pathlib.Path(__file__).resolve().parent
CHROME = "/home/kudh/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell"


def render(stem: str) -> None:
    md_path = DOCS_DIR / f"{stem}.md"
    html_path = DOCS_DIR / f"{stem}.html"
    pdf_path = DOCS_DIR / f"{stem}.pdf"
    text = md_path.read_text(encoding="utf-8")
    body = markdown.markdown(text, extensions=["tables", "sane_lists", "md_in_html"])

    def add_class(m: re.Match) -> str:
        block = m.group(0)
        if "Subtotal Perangkat Keras" in block:
            return block.replace("<table>", '<table class="rab-table">', 1)
        if "Tahapan" in block:
            return block.replace("<table>", '<table class="timeline">', 1)
        return block.replace("<table>", '<table class="meta">', 1)

    body = re.sub(r"<table>.*?</table>", add_class, body, flags=re.S)
    body = body.replace(
        "<p><strong>Catatan:</strong></p>",
        '<p class="catatan"><strong>Catatan:</strong></p>',
    )
    body = body.replace(
        "<tr>\n<td></td>\n<td><strong>TOTAL RENCANA ANGGARAN BIAYA</strong></td>",
        '<tr class="total-row">\n<td></td>\n<td><strong>TOTAL RENCANA ANGGARAN BIAYA</strong></td>',
    )
    doc = f'''<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>{html.escape(stem)}</title><style>{CSS}</style></head>
<body>{body}</body></html>'''
    html_path.write_text(doc, encoding="utf-8")
    subprocess.run(
        [CHROME, "--headless", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer",
         f"--print-to-pdf={pdf_path}", f"file://{html_path}"],
        check=True,
    )
    print(f"built {pdf_path.name}")


if __name__ == "__main__":
    render("tor-pengendalian-jarak-jauh-6-lokasi")
    render("rab-pengendalian-jarak-jauh-6-lokasi")
    render("tor-server-nas-upbu-melonguane")
    render("rab-server-nas-upbu-melonguane")
