"""Draws again the family tree of câu 119, Sinh học 2024, mã đề 218.

The only photograph of the printed paper has a student's handwriting across the tree, so it
cannot be cut out like the other figures. Run before dung_de.py builds paper 1023:

    python cong-cu/ve_pha_he.py
"""
import os

from PIL import Image, ImageDraw, ImageFont

DOCS = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TARGET = os.path.join(DOCS, "_nguon/anh-de/sinh-2024-218/pha-he.png")

SCALE = 4  # drawn large and scaled down, so the lines come out smooth
SIZE = (760, 270)
HALF = 18  # half the side of a square, the radius of a circle


def main():
    im = Image.new("L", (SIZE[0] * SCALE, SIZE[1] * SCALE), 255)
    d = ImageDraw.Draw(im)
    font = ImageFont.truetype("times.ttf", 24 * SCALE)

    def line(x1, y1, x2, y2):
        d.line([(x1 * SCALE, y1 * SCALE), (x2 * SCALE, y2 * SCALE)], fill=0, width=2 * SCALE)

    def person(x, y, male, affected=False):
        box = [(x - HALF) * SCALE, (y - HALF) * SCALE, (x + HALF) * SCALE, (y + HALF) * SCALE]
        shape = d.rectangle if male else d.ellipse
        shape(box, outline=0, width=2 * SCALE, fill=0 if affected else 255)

    def text(x, y, words, anchor="lm"):
        d.text((x * SCALE, y * SCALE), words, font=font, fill=0, anchor=anchor)

    # I: an affected father and an unaffected mother
    line(160, 40, 265, 40)
    person(160, 40, male=True, affected=True)
    person(265, 40, male=False)
    # their three children
    line(212, 40, 212, 85)
    line(148, 85, 275, 85)
    for x in (148, 212, 275):
        line(x, 85, x, 125)
    # the son and the younger daughter marry
    line(40, 125, 148, 125)
    line(275, 125, 372, 125)
    person(40, 125, male=False)
    person(148, 125, male=True)
    person(212, 125, male=False, affected=True)
    person(275, 125, male=False)
    person(372, 125, male=True, affected=True)
    # III: daughter, son, daughter of the son
    line(94, 125, 94, 170)
    line(34, 170, 154, 170)
    for x in (34, 94, 154):
        line(x, 170, x, 215)
    person(34, 215, male=False)
    person(94, 215, male=True)
    person(154, 215, male=False)
    # III: two daughters of the younger daughter
    line(323, 125, 323, 170)
    line(275, 170, 372, 170)
    for x in (275, 372):
        line(x, 170, x, 215)
    person(275, 215, male=False)
    person(372, 215, male=False, affected=True)

    text(600, 30, "Quy ước", anchor="mm")
    for y, male, affected, words in (
            (80, True, False, "Nam có kiểu hình 1"), (130, False, False, "Nữ có kiểu hình 1"),
            (180, True, True, "Nam có kiểu hình 2"), (230, False, True, "Nữ có kiểu hình 2")):
        person(475, y, male, affected)
        text(510, y, words)

    os.makedirs(os.path.dirname(TARGET), exist_ok=True)
    im.resize(SIZE, Image.LANCZOS).save(TARGET)
    print(TARGET)


if __name__ == "__main__":
    main()
