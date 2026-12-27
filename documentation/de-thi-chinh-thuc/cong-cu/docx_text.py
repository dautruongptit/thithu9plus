"""A retyped exam paper (.docx) as plain text in the markup of the exam room.

    python docx_text.py <paper.docx> <outdir>

writes <outdir>/text.txt and the pictures as <outdir>/<n>.png:
  formulas become $LaTeX$ (from the MathType data, not from the preview picture),
  pictures become a ⟦n⟧ marker, data tables become |a|b| lines,
  underlined text is wrapped in ⟨u⟩…⟨/u⟩ (the parser decides what it means).
Anything that may have been lost (drawn shapes, text boxes) is printed as a warning.
Needs: lxml, olefile, pillow.
"""
import io
import os
import re
import sys
import zipfile

import olefile
from lxml import etree
from PIL import Image

sys.dont_write_bytecode = True
import mtef  # noqa: E402

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
A = "http://schemas.openxmlformats.org/drawingml/2006/main"
V = "urn:schemas-microsoft-com:vml"
O = "urn:schemas-microsoft-com:office:office"
MC = "http://schemas.openxmlformats.org/markup-compatibility/2006"

SUPER = dict(zip("0123456789+-−–=()no", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁻⁻⁼⁽⁾ⁿ°"))
SUB = dict(zip("0123456789+-−–=()", "₀₁₂₃₄₅₆₇₈₉₊₋₋₋₌₍₎"))


def tag(ns, name):
    return "{%s}%s" % (ns, name)


class Doc:
    def __init__(self, path, out):
        self.z = zipfile.ZipFile(path)
        rels = etree.fromstring(self.z.read("word/_rels/document.xml.rels"))
        self.rels = {r.get("Id"): r.get("Target").lstrip("/").removeprefix("word/") for r in rels}
        self.body = etree.fromstring(self.z.read("word/document.xml")).find(tag(W, "body"))
        self.out = out
        self.pictures = 0
        self.warnings = []

    def formula(self, rid):
        data = self.z.read("word/" + self.rels[rid])
        stream = olefile.OleFileIO(io.BytesIO(data)).openstream("Equation Native").read()
        return mtef.latex(stream)

    def picture(self, rid, crop):
        data = self.z.read("word/" + self.rels[rid])
        im = Image.open(io.BytesIO(data))
        if self.rels[rid].lower().endswith((".wmf", ".emf")):
            im.load(dpi=200)
        im = im.convert("RGBA")
        flat = Image.new("RGB", im.size, "white")
        flat.paste(im, mask=im.split()[3])
        if crop is not None:
            left, top, right, bottom = (int(crop.get(k, 0)) / 100000 for k in "ltrb")
            w, h = flat.size
            flat = flat.crop((round(w * left), round(h * top), round(w * (1 - right)), round(h * (1 - bottom))))
        self.pictures += 1
        flat.save(os.path.join(self.out, f"{self.pictures}.png"))
        return f"⟦{self.pictures}⟧"

    def run_text(self, r):
        """The pieces of one run: text (raised or lowered as written), formulas, pictures."""
        align = r.find(f"{tag(W, 'rPr')}/{tag(W, 'vertAlign')}")
        align = align.get(tag(W, "val")) if align is not None else None
        u = r.find(f"{tag(W, 'rPr')}/{tag(W, 'u')}")
        underlined = u is not None and u.get(tag(W, "val"), "single") != "none"
        pieces = []
        for child in r:
            if child.tag == tag(W, "t"):
                s = (child.text or "").replace("$", "\\$")
                if align == "superscript" and s.strip():
                    s = "".join(SUPER[c] for c in s) if all(c in SUPER for c in s) else "$^{\\text{%s}}$" % s
                elif align == "subscript" and s.strip():
                    s = "".join(SUB[c] for c in s) if all(c in SUB for c in s) else "$_{\\text{%s}}$" % s
                pieces.append(s)
            elif child.tag == tag(W, "tab"):
                pieces.append("\t")
            elif child.tag in (tag(W, "br"), tag(W, "cr")):
                pieces.append("\n")
            elif child.tag == tag(W, "noBreakHyphen"):
                pieces.append("-")
            elif child.tag == tag(W, "sym"):
                self.warnings.append("symbol font character " + str(child.get(tag(W, "char"))))
                pieces.append("�")
            else:
                pieces.append(self.walk(child))
        s = "".join(pieces)
        return f"⟨u⟩{s}⟨/u⟩" if underlined and s.strip() else s

    def walk(self, el):
        if el.tag == tag(W, "r"):
            return self.run_text(el)
        if el.tag == tag(W, "object"):
            ole = el.find(f".//{tag(O, 'OLEObject')}")
            if ole is not None and ole.get("ProgID", "").startswith("Equation"):
                return "$" + self.formula(ole.get(tag(R, "id"))) + "$"
            data = el.find(f".//{tag(V, 'imagedata')}")
            return self.picture(data.get(tag(R, "id")), None) if data is not None else ""
        if el.tag == tag(MC, "AlternateContent"):
            choice = el.find(tag(MC, "Choice"))
            return self.walk_children(choice)
        if el.tag in (tag(W, "drawing"), tag(W, "pict")):
            found = []
            for blip in el.iter(tag(A, "blip"), tag(V, "imagedata")):
                rid = blip.get(tag(R, "embed")) or blip.get(tag(R, "id"))
                crop = blip.getparent().find(tag(A, "srcRect")) if blip.tag == tag(A, "blip") else None
                if rid:
                    found.append(self.picture(rid, crop))
            boxes = [self.walk_children(t) for t in el.iter(tag(W, "txbxContent"))]
            boxes = [b.strip() for b in boxes if b.strip()]
            if boxes:
                self.warnings.append(f"text box near picture {self.pictures}: {boxes[:6]}")
            elif not found:
                self.warnings.append(f"drawn shape without a picture after picture {self.pictures}")
            return "".join(found)
        if el.tag in (tag(W, "del"), tag(W, "pPr"), tag(W, "rPr"), tag(W, "instrText")):
            return ""
        return self.walk_children(el)

    def walk_children(self, el):
        return "".join(self.walk(c) for c in el)

    def paragraph(self, p):
        s = self.walk_children(p)
        s = s.replace("⟨/u⟩⟨u⟩", "")
        # two formulas side by side would read as one displayed formula
        s = re.sub(r"(?<!\\)\$\$", " ", s)
        return s

    def table(self, t):
        rows = []
        for tr in t.findall(tag(W, "tr")):
            row = []
            for tc in tr.findall(tag(W, "tc")):
                cell = [self.paragraph(p) for p in tc.iter(tag(W, "p"))]
                row.append([c for c in cell if c.strip()])
                span = tc.find(f"{tag(W, 'tcPr')}/{tag(W, 'gridSpan')}")
                row.extend([] for _ in range(int(span.get(tag(W, "val"))) - 1 if span is not None else 0))
            rows.append(row)
        flat = [line for row in rows for cell in row for line in cell]
        layout = (max(len(r) for r in rows) < 2 or len(rows) < 2
                  or any(re.match(r"\s*(⟨u⟩)?[A-D](⟨/u⟩)?\s*\.", c) for c in flat)
                  or any("BỘ GIÁO DỤC" in c or "KỲ THI" in c for c in flat))
        if layout:
            return flat
        return ["|" + "|".join(" ".join(cell).replace("|", "\\vert ").strip() for cell in row) + "|" for row in rows]

    def text(self):
        lines = []
        for el in self.body:
            if el.tag == tag(W, "p"):
                lines.extend(self.paragraph(el).split("\n"))
            elif el.tag == tag(W, "tbl"):
                lines.extend(self.table(el))
            elif el.tag == tag(W, "sdt"):
                lines.extend(self.paragraph(p) for p in el.iter(tag(W, "p")))
        return "\n".join(line.rstrip() for line in lines if line.strip())


def convert(path, out):
    os.makedirs(out, exist_ok=True)
    doc = Doc(path, out)
    text = doc.text()
    with open(os.path.join(out, "text.txt"), "w", encoding="utf-8") as f:
        f.write(text)
    return doc, text


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    doc, text = convert(sys.argv[1], sys.argv[2])
    print(doc.pictures, "pictures,", len(text.split("\n")), "lines")
    for w in doc.warnings:
        print("WARNING", w[:300])
