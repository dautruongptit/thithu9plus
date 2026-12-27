"""Builds exam papers for the web from retyped .docx files.

    python -I cong-cu/dung_de.py [paper-id ...]        (from documentation/de-thi-chinh-thuc)

The questions come from _nguon/de/<docx>, or from chep-tay/<key>.txt where the printed paper was typed
up by hand from photographs of it (_nguon/anh-de/), and the ANSWERS ONLY from dap-an-bo-gddt.json (the Ministry's
keys). Slips made while retyping are corrected one by one in FIXES; each must still be found, so a
changed source file cannot slip through. Papers are written to the exam-service data file, their
pictures to web/public/de-thi/<folder>/.
Needs: lxml, olefile, pillow.
"""
import json
import os
import re
import shutil
import site
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.append(site.getusersitepackages())
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import docx_text  # noqa: E402
from PIL import Image, ImageChops, ImageFilter  # noqa: E402

DOCS = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(DOCS))
DATA = os.path.join(ROOT, "api/services/exam-service/src/main/resources/data/papers/2026-12-27.json")
PUBLIC = os.path.join(ROOT, "web/public/de-thi")
PREFIX = "thuvienhoclieu.com-"

NAMES = {"TOAN": "Toán", "VATLI": "Vật lí", "HOA": "Hóa học", "SINH": "Sinh học", "ANH": "Tiếng Anh", "SU": "Lịch sử"}
# points per question of part I, II, III
POINTS = {("new", "TOAN"): (0.25, 1.0, 0.5), ("new", None): (0.25, 1.0, 0.25),
          ("old", "TOAN"): (0.2,), ("old", "ANH"): (0.2,), ("old", None): (0.25,)}
TYPES = ("MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER")
LEAD = re.compile(r"^(Dùng thông tin|Sử dụng thông tin|Cho đoạn tư liệu, trả lời|Mark the letter|Read the )")
HEADING = re.compile(r"^(PHẦN|Phần)\s+\S+[.:]?\s.*(Thí sinh|câu)", re.I)
MARKER = re.compile(r"⟦(\d+)⟧")


def apply(text, fixes):
    for old, new in fixes:
        if old not in text:
            raise SystemExit(f"fix no longer matches: {old!r}")
        text = text.replace(old, new)
    return text


def upright_chemistry(text):
    """Chemical formulas are printed upright; the retyped files set them as italic variables."""
    def one(m):
        body = m[1]
        bare = re.sub(r"\\text\{[^{}]*\}|\\[a-zA-Z]+", "", body)
        return "$\\mathrm{%s}$" % body if re.search(r"[A-Z]", bare) else m[0]

    return re.sub(r"(?<!\\)\$([^$]+)\$", one, text)


def split_options(line):
    """'A. x  B. y' -> {'A': 'x', 'B': 'y'}; formulas are set aside so their text is never split."""
    formulas = []

    def hide(m):
        formulas.append(m[0])
        return f"\x00{len(formulas) - 1}\x00"

    masked = re.sub(r"(?<!\\)\$[^$]+\$", hide, line)
    parts = re.split(r"(?:^|(?<=\s))([A-D])\s*\.(?=\s|\x00|\S)", masked.strip())
    if parts[0].strip():
        raise SystemExit(f"text before the first option: {line!r}")
    found = {}
    for letter, body in zip(parts[1::2], parts[2::2]):
        body = re.sub("\x00(\\d+)\x00", lambda m: formulas[int(m[1])], body)
        body = " ".join(body.split())
        found[letter] = body[:-2].rstrip() if body.endswith(" .") else body
    return found


def parse(lines, single_part):
    questions, shared, lead, pending = [], None, None, []
    part, number, q = (1, 0, None) if single_part else (0, 0, None)

    for line in lines:
        line = line.strip()
        if not line:
            continue
        marks = [int(n) for n in MARKER.findall(line)]
        bare = MARKER.sub("", line).strip()
        if not single_part and HEADING.match(bare):
            part, number, q, lead = part + 1, 0, None, None
            pending += marks
            continue
        if part == 0:
            continue
        if not bare:  # a picture on its own line
            if lead is not None:
                lead["figures"] += marks
            elif q is not None:
                q["figures"] += marks
            else:
                pending += marks
            continue
        head = re.match(r"(?:Câu|Question)\s+(\d+)\s*[.:]?\s*(.*)$", bare)
        if head and int(head[1]) == number + 1:
            if lead is not None:
                shared, lead = lead, None
            number += 1
            # "Question 21. A. amount  B. number ..." has nothing but its options
            inline = part == 1 and re.match(r"A\s*\.\s", head[2])
            q = {"part": part, "number": number, "stem": [head[2]] if head[2] and not inline else [],
                 "options": split_options(head[2]) if inline else {},
                 "statements": [], "figures": pending + marks, "shared": None}
            if shared and shared["from"] <= number <= shared["to"] and shared["part"] == part:
                q["shared"] = shared
            pending = []
            questions.append(q)
            continue
        if LEAD.match(bare):
            numbers = [int(n) for n in re.findall(r"\d+", bare.split(":")[0])]
            # an instruction that names no question numbers holds until the next one
            first, last = (min(numbers), max(numbers)) if numbers else (number + 1, 10**6)
            lead = {"from": first, "to": last, "part": part, "lines": [bare], "figures": marks}
            q = None
            continue
        if lead is not None:
            lead["lines"].append(bare)
            lead["figures"] += marks
            continue
        if q is None:
            raise SystemExit(f"text outside a question: {line!r}")
        if part == 1 and re.match(r"(⟨u⟩)?[A-D]\s*\.", bare):
            q["options"].update(split_options(bare.replace("⟨u⟩", "").replace("⟨/u⟩", "")))
            q["figures"] += marks
        elif part == 2 and re.match(r"[a-d]\)", bare):
            q["statements"].append(bare[2:].strip())
            q["figures"] += marks
        elif q["options"] or q["statements"]:
            raise SystemExit(f"stray line after the options of câu {number}: {line!r}")
        else:
            q["stem"].append(bare)
            q["figures"] += marks
    return questions


def content(q, figure, label):
    stem = "\n".join(q["stem"] + [figure(n) for n in q["figures"]])
    shared = q["shared"]
    if shared:
        passage = "\n".join(shared["lines"] + [figure(n) for n in shared["figures"]])
        # a gap-filling question of the English paper has no wording of its own
        stem = stem or (f"Blank ({q['number']})" if "numbered blank" in shared["lines"][0] else "")
        if stem.startswith("a. "):  # the sentences to be ordered start on their own line
            stem = "\n" + stem
        return f"{passage}\n\n**{label} {q['number']}.** {stem}".rstrip()
    return stem


def build(spec, key):
    year, subject, code = spec["id_of"]
    with tempfile.TemporaryDirectory() as work:
        if "docx" in spec:
            _, text = docx_text.convert(os.path.join(DOCS, "_nguon/de", PREFIX + spec["docx"]), work)
            lines = text.split("\n")
            start = next(i for i, x in enumerate(lines) if re.search(spec["start"], x))
            end = next((i for i, x in enumerate(lines) if i > start and re.search(spec["end"], x)), len(lines))
        else:
            with open(os.path.join(DOCS, "chep-tay", spec["key"] + ".txt"), encoding="utf-8") as f:
                lines = f.read().split("\n")
            start, end = 0, len(lines)
            for n, (page, box) in spec.get("figures", {}).items():
                photo = os.path.join(DOCS, "_nguon/anh-de", spec["scans"], f"{page}.png")
                if box is None:  # a figure drawn again, used as it is
                    shutil.copy(photo, os.path.join(work, f"{n}.png"))
                else:
                    from_photo(photo, box).save(os.path.join(work, f"{n}.png"))
        region = apply("\n".join(lines[start:end]), spec.get("fixes", []))
        region = region.replace("⟨u⟩", "<u>").replace("⟨/u⟩", "</u>") if subject == "ANH" else \
            region.replace("⟨u⟩", "").replace("⟨/u⟩", "")
        if subject == "HOA":
            region = upright_chemistry(region)
        region = region.replace("\t", " ")
        old = year < 2025
        questions = parse(region.split("\n"), single_part=old or subject == "ANH")

        key_parts = [key["I"]] + [key[k] for k in ("II", "III") if key.get(k)]
        counts = [sum(q["part"] == p + 1 for q in questions) for p in range(3)]
        if counts[:len(key_parts)] != [len(k) for k in key_parts] or sum(counts) != len(questions):
            raise SystemExit(f"{spec['key']}: questions {counts}, key {[len(k) for k in key_parts]}")

        era = "old" if old else "new"
        points = POINTS.get((era, subject), POINTS[(era, None)])
        folder = spec["folder"]
        used = []

        def figure(n):
            used.append(n)
            return f"![Hình vẽ của đề](/de-thi/{folder}/{n}.png)"

        out = []
        for q in questions:
            p, i = q["part"], q["number"] - 1
            entry = {"type": TYPES[p - 1], "content": content(q, figure, "Question" if subject == "ANH" else "Câu"),
                     "explanation": "", "points": points[p - 1], "options": [], "answers": []}
            where = f"{spec['key']} part {p} câu {i + 1}"
            if not entry["content"].strip():
                raise SystemExit(f"{where}: empty question")
            if p == 1:
                if sorted(q["options"]) != list("ABCD") or not all(q["options"].values()):
                    raise SystemExit(f"{where}: options {q['options']}")
                entry["options"] = [{"content": q["options"][x], "correct": key["I"][i] == x} for x in "ABCD"]
            elif p == 2:
                if len(q["statements"]) != 4:
                    raise SystemExit(f"{where}: {len(q['statements'])} statements")
                entry["options"] = [{"content": s, "correct": v == "D"} for s, v in zip(q["statements"], key["II"][i])]
            else:
                entry["answers"] = [a.strip() for a in key["III"][i].split(";")]
            out.append(entry)
            # the note printed at the head of the paper goes with the questions that need it:
            # the exam room shows one question at a time
            if len(out) in spec.get("note_on", ()):
                entry["content"] += "\n" + spec["note"]

        if used:
            target = os.path.join(PUBLIC, folder)
            # empty the folder rather than remove it: Windows refuses to remove one that a
            # program is standing in
            os.makedirs(target, exist_ok=True)
            for stale in os.listdir(target):
                os.remove(os.path.join(target, stale))
            for n in sorted(set(used)):
                source = os.path.join(work, f"{n}.png")
                if n in spec.get("remove_green", ()):
                    erase_green_watermark(source)
                if n in spec.get("trim", {}):
                    trim(source, spec["trim"][n])
                shutil.copy(source, os.path.join(target, f"{n}.png"))

        unused = [n for n in MARKER.findall(region) if int(n) not in used]
        if unused:
            raise SystemExit(f"{spec['key']}: pictures not placed {unused}")

    return {"id": spec["id"], "title": f"Tốt nghiệp THPT {year} - {NAMES[subject]} (mã đề {code})",
            "subjectCode": subject, "year": year, "type": "official", "level": "", "source": "Bộ GD&ĐT",
            "attempts": 0, "minutes": spec["minutes"], "questions": out}


def from_photo(path, box):
    """A figure cut from a photograph of the printed page: the paper turns white and the pale
    watermark across it disappears, the ink stays."""
    im = Image.open(path).convert("L").crop(box)
    im = im.resize((im.width * 2, im.height * 2), Image.LANCZOS)
    paper = im.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.GaussianBlur(12))
    ink = ImageChops.invert(ImageChops.subtract(paper, im))  # 255 = paper, lower = darker than its paper
    return ink.point(lambda v: 255 if v > 200 else 0 if v < 130 else int((v - 130) * 255 / 70))


def trim(path, edges):
    """Cuts the given pixels (left, top, right, bottom) that a crop left over from the page."""
    im = Image.open(path)
    left, top, right, bottom = edges
    im.crop((left, top, im.width - right, im.height - bottom)).save(path)


def erase_green_watermark(path):
    """A pale green mark another site stamped over a black and white figure."""
    im = Image.open(path).convert("RGB")
    px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b = px[x, y]
            if g > 170 and g - r > 8:
                px[x, y] = (255, 255, 255)
    im.save(path)


def main(wanted):
    from de_nguon import PAPERS

    with open(os.path.join(DOCS, "dap-an-bo-gddt.json"), encoding="utf-8") as f:
        keys = json.load(f)
    with open(DATA, encoding="utf-8") as f:
        papers = {p["id"]: p for p in json.load(f)}
    for spec in PAPERS:
        if wanted and str(spec["id"]) not in wanted:
            continue
        year, subject, code = spec["key"].split("-")[1:4]
        spec["id_of"] = (int(year), subject, code)
        paper = build(spec, keys[spec["key"]])
        papers[paper["id"]] = paper
        total = sum(q["points"] for q in paper["questions"])
        print(spec["id"], spec["key"], len(paper["questions"]), "câu,", round(total, 6), "điểm")
    body = ",\n".join(json.dumps(papers[i], ensure_ascii=False, separators=(",", ":")) for i in sorted(papers))
    with open(DATA, "w", encoding="utf-8", newline="\n") as f:
        f.write("[\n" + body + "\n]\n")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main(sys.argv[1:])
