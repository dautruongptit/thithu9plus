"""MathType formulas (MTEF version 5) to LaTeX.

latex(data) takes the "Equation Native" stream of a MathType OLE object.
Only what exam papers use is turned into LaTeX; anything unknown raises, so a
formula is never silently dropped or guessed.
"""
import re
import struct

END, LINE, CHAR, TMPL, PILE, MATRIX, EMBELL = range(7)


class Reader:
    def __init__(self, data):
        self.d, self.i = data, 0

    def u8(self):
        self.i += 1
        return self.d[self.i - 1]

    def u16(self):
        self.i += 2
        return struct.unpack_from("<H", self.d, self.i - 2)[0]

    def uint(self):
        v = self.u8()
        return self.u16() if v == 255 else v

    def sint(self):
        v = self.u8()
        return self.u16() - 32768 if v == 255 else v - 128

    def cstr(self):
        j = self.d.index(0, self.i)
        s, self.i = self.d[self.i:j], j + 1
        return s.decode("latin-1")

    def nudge(self, opt):
        if opt & 0x08:
            dx, dy = self.u8(), self.u8()
            if dx == 128 and dy == 128:
                self.i += 4

    def dimensions(self, count):
        """Nibble packed values, each a unit nibble and digits ending in 0xF."""
        half = []

        def nibble():
            if not half:
                b = self.u8()
                half.extend([b >> 4, b & 15])
            return half.pop(0)

        for _ in range(count):
            nibble()
            while nibble() != 15:
                pass

    def prefs(self):
        self.u8()
        self.dimensions(self.u8())
        self.dimensions(self.u8())
        for _ in range(self.u8()):
            if self.uint():
                self.u8()

    def objects(self):
        """Records up to the END of the current list, or the end of the data."""
        out = []
        while self.i < len(self.d):
            t = self.u8()
            if t == END:
                return out
            node = self.record(t)
            if node:
                out.append(node)
        return out

    def record(self, t):
        if t == LINE:
            opt = self.u8()
            self.nudge(opt)
            if opt & 0x04:
                self.u16()
            if opt & 0x02:
                self.record(self.u8())
            return ("line", [] if opt & 0x01 else self.objects())
        if t == CHAR:
            opt = self.u8()
            self.nudge(opt)
            face = self.sint()
            code = None
            if not opt & 0x20:
                code = self.u16()
            if opt & 0x04:
                pos = self.u8()
                code = pos if code is None else code
            if opt & 0x10:
                pos = self.u16()
                code = pos if code is None else code
            return ("char", code, face, self.objects() if opt & 0x01 else [])
        if t == TMPL:
            opt = self.u8()
            self.nudge(opt)
            selector = self.u8()
            var = self.u8()
            if var & 0x80:
                var = (var & 0x7F) | (self.u8() << 8)
            self.u8()
            return ("tmpl", selector, var, self.objects())
        if t == PILE:
            opt = self.u8()
            self.nudge(opt)
            halign = self.u8()
            self.u8()
            if opt & 0x02:
                self.record(self.u8())
            return ("pile", halign, self.objects())
        if t == MATRIX:
            opt = self.u8()
            self.nudge(opt)
            self.i += 3
            rows, cols = self.u8(), self.u8()
            self.i += (2 * (rows + 1) + 7) // 8 + (2 * (cols + 1) + 7) // 8
            return ("matrix", rows, cols, self.objects())
        if t == EMBELL:
            opt = self.u8()
            self.nudge(opt)
            return ("emb", self.u8())
        if t == 7:  # ruler
            for _ in range(self.u8()):
                self.i += 3
        elif t == 8:  # font style
            self.uint()
            self.u8()
        elif t == 9:  # size
            b = self.u8()
            self.i += 2 if b == 101 else 3 if b == 100 else 1
        elif t in (10, 11, 12, 13, 14):  # full, sub, sub2, sym, subsym
            pass
        elif t == 15:  # colour
            self.uint()
        elif t == 16:
            opt = self.u8()
            self.i += 8 if opt & 0x01 else 6
            if opt & 0x04:
                self.cstr()
        elif t == 17:  # font
            self.uint()
            self.cstr()
        elif t == 18:
            self.prefs()
        elif t == 19:  # encoding
            self.cstr()
        elif t >= 100:
            n = self.uint()
            self.i += n
        else:
            raise ValueError(f"MTEF record {t} at {self.i}")
        return None


SYMBOLS = {
    "α": r"\alpha", "β": r"\beta", "γ": r"\gamma", "δ": r"\delta", "ε": r"\varepsilon", "ζ": r"\zeta", "η": r"\eta",
    "θ": r"\theta", "ι": r"\iota", "κ": r"\kappa", "λ": r"\lambda", "μ": r"\mu", "µ": r"\mu", "ν": r"\nu", "ξ": r"\xi",
    "π": r"\pi", "ρ": r"\rho", "σ": r"\sigma", "τ": r"\tau", "υ": r"\upsilon", "φ": r"\varphi", "ϕ": r"\phi",
    "χ": r"\chi", "ψ": r"\psi", "ω": r"\omega", "Γ": r"\Gamma", "Δ": r"\Delta", "∆": r"\Delta", "Θ": r"\Theta",
    "Λ": r"\Lambda", "Ξ": r"\Xi", "Π": r"\Pi", "Σ": r"\Sigma", "Φ": r"\Phi", "Ψ": r"\Psi", "Ω": r"\Omega", "Ω": r"\Omega",
    "≤": r"\le", "⩽": r"\le", "≥": r"\ge", "⩾": r"\ge", "≠": r"\ne", "≈": r"\approx", "≡": r"\equiv", "∼": r"\sim",
    "→": r"\to", "←": r"\leftarrow", "↔": r"\leftrightarrow", "⇒": r"\Rightarrow", "⇐": r"\Leftarrow",
    "⇔": r"\Leftrightarrow", "⇌": r"\rightleftharpoons", "↦": r"\mapsto", "↑": r"\uparrow", "↓": r"\downarrow",
    "∈": r"\in", "∉": r"\notin", "⊂": r"\subset", "⊃": r"\supset", "⊆": r"\subseteq", "∪": r"\cup", "∩": r"\cap",
    "∅": r"\varnothing", "∖": r"\setminus", "∀": r"\forall", "∃": r"\exists", "∞": r"\infty", "±": r"\pm",
    "∓": r"\mp", "×": r"\times", "÷": r"\div", "·": r"\cdot", "⋅": r"\cdot", "∙": r"\cdot", "•": r"\bullet",
    "∘": r"\circ", "°": r"^\circ", "⊥": r"\perp", "∥": r"\parallel", "//": r"//", "∠": r"\angle", "△": r"\triangle",
    "∂": r"\partial", "∇": r"\nabla", "∫": r"\int", "∑": r"\sum", "∏": r"\prod", "√": r"\surd", "∝": r"\propto",
    "…": r"\ldots", "⋯": r"\cdots", "⋮": r"\vdots", "′": "'", "″": "''", "−": "-", "–": "-", "∗": "*",
    "ℝ": r"\mathbb{R}", "ℤ": r"\mathbb{Z}", "ℕ": r"\mathbb{N}", "ℚ": r"\mathbb{Q}", "ℂ": r"\mathbb{C}",
    "ℓ": r"\ell", "ℏ": r"\hbar", "⊕": r"\oplus", "⊗": r"\otimes", "≪": r"\ll", "≫": r"\gg", "≃": r"\simeq",
    "≅": r"\cong", "∧": r"\wedge", "∨": r"\vee", "¬": r"\neg", "∴": r"\therefore", "⇄": r"\rightleftarrows",
    "⟶": r"\longrightarrow", "⟹": r"\Longrightarrow", "⟨": r"\langle", "⟩": r"\rangle", "%": r"\%", "#": r"\#",
    "&": r"\&", "$": r"\$", "{": r"\{", "}": r"\}", "_": r"\_", "\\": r"\backslash", "~": r"\sim",
    **{c: "_{%d}" % i for i, c in enumerate("₀₁₂₃₄₅₆₇₈₉")},
    "½": r"\tfrac12", "‰": r"\text{‰}", "℃": r"^\circ\text{C}", "Å": r"\text{Å}",
}
FUNCTIONS = ("arcsin", "arccos", "arctan", "sin", "cos", "tan", "cot", "log", "ln", "lim", "max", "min", "exp")
EMBELLISH = {2: r"\dot{%s}", 3: r"\ddot{%s}", 4: r"\dddot{%s}", 5: "%s'", 6: "%s''", 7: "{}'%s", 8: r"\tilde{%s}",
             9: r"\hat{%s}", 10: r"\not{%s}", 11: r"\vec{%s}", 12: r"\overleftarrow{%s}", 13: r"\overleftrightarrow{%s}",
             14: r"\vec{%s}", 15: r"\overleftarrow{%s}", 16: r"\overline{%s}", 17: r"\overline{%s}", 18: "%s'''",
             19: r"\overset{\frown}{%s}", 20: r"\overset{\smile}{%s}"}
TEXT_FACES = (1, 2, 12)  # text, function, far-east text


def space(code):
    """MathType keeps spaces in the private use area."""
    return code is not None and 0xEB00 <= code <= 0xEFFF


def symbol(code):
    c = chr(code)
    if c in SYMBOLS:
        return SYMBOLS[c]
    if 0xE000 <= code <= 0xF8FF:
        raise ValueError(f"unknown MathType character U+{code:04X}")
    if c.isascii() or c.isalpha():
        return c
    return r"\text{%s}" % c


def join(parts):
    """Glue LaTeX pieces: a space keeps a command from swallowing the next letter."""
    out = ""
    for p in parts:
        if out and p[:1].isalpha():
            tail = out.rstrip("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ")
            if tail.endswith("\\") and len(tail) < len(out):
                out += " "
        out += p
    return out


def chars(nodes):
    """The plain characters of a slot, for recognising a word such as lim."""
    return "".join(chr(n[1]) for n in nodes if n[0] == "char" and n[1])


def slot(node):
    if node is None:
        return ""
    return render(node[1]) if node[0] == "line" else render([node])


def render(nodes):
    parts, text = [], ""

    def flush():
        nonlocal text
        if not text:
            return
        word = text.strip()
        if word in FUNCTIONS:
            parts.append("\\" + word)
        elif word:
            body = text.replace("\\", r"\textbackslash ")
            for ch in "{}%$#&_":
                body = body.replace(ch, "\\" + ch)
            parts.append(r"\text{%s}" % body)
        elif text:
            parts.append(r"\ ")
        text = ""

    for node in nodes:
        kind = node[0]
        if kind == "char":
            _, code, face, embells = node
            if space(code) or face == 24 or chr(code).isspace():
                if text:
                    text += " "
                else:
                    parts.append(r"\,")
                continue
            c = chr(code)
            # words typed in the text or function style stay upright; digits and signs do not need it
            if face in TEXT_FACES and not embells and (c.isalpha() and c not in SYMBOLS):
                text += c
                continue
            flush()
            s = symbol(code)
            if face == 7 and s.isalpha():
                s = r"\mathbf{%s}" % s
            for e in embells:
                if e[0] != "emb" or e[1] not in EMBELLISH:
                    raise ValueError(f"unknown embellishment {e}")
                s = EMBELLISH[e[1]] % s
            parts.append(s)
            continue
        flush()
        if kind == "line":
            parts.append(render(node[1]))
        elif kind == "pile":
            lines = [slot(x) for x in node[2]]
            if len(lines) == 1:
                parts.append(lines[0])
            else:
                col = {1: "l", 2: "c", 3: "r"}.get(node[1], "l")
                parts.append(r"\begin{array}{%s}%s\end{array}" % (col, r" \\ ".join(lines)))
        elif kind == "matrix":
            _, rows, cols, cells = node
            cells = [slot(x) for x in cells]
            body = r" \\ ".join(" & ".join(cells[r * cols:(r + 1) * cols]) for r in range(rows))
            parts.append(r"\begin{matrix}%s\end{matrix}" % body)
        elif kind == "tmpl":
            parts.append(template(node, parts))
        else:
            raise ValueError(f"unexpected {node}")
    flush()
    return join(parts)


FENCES = {0: (r"\langle", r"\rangle"), 1: ("(", ")"), 2: (r"\{", r"\}"), 3: ("[", "]"), 4: ("|", "|"),
          5: (r"\|", r"\|"), 6: (r"\lfloor", r"\rfloor"), 7: (r"\lceil", r"\rceil"), 8: ("[", "]")}


def template(node, before):
    _, sel, var, subs = node
    slots = [x for x in subs if x[0] in ("line", "pile", "matrix")]
    extra = [x for x in subs if x[0] == "char"]

    def at(i):
        return slot(slots[i]) if i < len(slots) else ""

    if sel <= 8:
        left, right = FENCES[sel]
        has_left, has_right = var & 1, var & 2
        if not has_left and not has_right:
            has_left = has_right = True
        body = at(0)
        if sel == 2 and has_left and not has_right and body.startswith(r"\begin{array}{l}"):
            return body.replace(r"\begin{array}{l}", r"\begin{cases}", 1)[: -len(r"\end{array}")] + r"\end{cases}"
        return r"\left%s %s \right%s" % (left if has_left else ".", body, right if has_right else ".")
    if sel == 9:  # interval with any pair of brackets
        ends = ["(", ")", "[", "]"]
        return r"\left%s %s \right%s" % (ends[var & 3], at(0), ends[(var >> 4) & 3])
    if sel == 10:
        index = at(1)
        return r"\sqrt[%s]{%s}" % (index, at(0)) if index.strip() else r"\sqrt{%s}" % at(0)
    if sel == 11:
        if var & 2:
            return "{%s}/{%s}" % (at(0), at(1))
        return r"\dfrac{%s}{%s}" % (at(0), at(1))
    if sel == 12:
        return r"\underline{%s}" % at(0)
    if sel == 13:
        return r"\overline{%s}" % at(0)
    if sel == 14:  # arrow with text above and below
        top, bottom = at(0), at(1)
        mark = chars(extra)
        names = {"→": r"\xrightarrow", "←": r"\xleftarrow", "↔": r"\xleftrightarrow", "⇌": r"\xrightleftharpoons",
                 "⇀↽": r"\xrightleftharpoons", "⇄": r"\xrightleftarrows"}
        if mark not in names:
            raise ValueError(f"unknown arrow {mark!r}/{var}")
        return names[mark] + ("[%s]" % bottom if bottom else "") + "{%s}" % top
    if 15 <= sel <= 22:
        op = {15: r"\int", 16: r"\sum", 17: r"\prod", 18: r"\coprod", 19: r"\bigcup", 20: r"\bigcap",
              21: r"\int", 22: r"\sum"}[sel]
        low, high = at(1), at(2)
        head = op + (r"\limits" if sel != 15 and (low or high) else "")
        head += "_{%s}" % low if low else ""
        head += "^{%s}" % high if high else ""
        return head + " {%s}" % at(0)
    if sel == 23:
        word = chars(slots[0][1]) if slots and slots[0][0] == "line" else ""
        head = "\\" + word if word in FUNCTIONS else at(0)
        low, high = at(1), at(2)
        head += r"\limits_{%s}" % low if low else ""
        head += "^{%s}" % high if high else ""
        return head
    if sel in (24, 25):
        name = r"\overbrace" if var & 1 else r"\underbrace"
        note = at(1)
        mark = ("^{%s}" if var & 1 else "_{%s}") % note if note else ""
        return "%s{%s}%s" % (name, at(0), mark)
    if sel in (27, 28, 29):
        low, high = at(0), at(1)
        s = ("_{%s}" % low if low else "") + ("^{%s}" % high if high else "")
        if var & 1:
            return "{}" + s
        if high == r"^\circ" and not low:
            return r"^\circ"
        return s if before else "{}" + s
    if sel == 31:
        body = at(0)
        return (r"\vec{%s}" if len(body) == 1 else r"\overrightarrow{%s}") % body
    if sel in (32, 33):
        return (r"\widetilde{%s}" if sel == 32 else r"\widehat{%s}") % at(0)
    if sel == 34:
        return r"\overset{\frown}{%s}" % at(0)
    if sel == 36:
        return r"\cancel{%s}" % at(0)
    if sel == 37:
        return r"\boxed{%s}" % at(0)
    raise ValueError(f"unknown template {sel}/{var}")


def latex(data):
    """data: the whole "Equation Native" stream."""
    header = struct.unpack_from("<H", data, 0)[0]
    r = Reader(data[header:header + struct.unpack_from("<I", data, 8)[0]])
    if r.u8() != 5:
        raise ValueError("not MTEF 5")
    r.i += 4
    r.cstr()
    r.u8()
    out = render(r.objects()).strip()
    while out.startswith(("\\ ", "\\,")):
        out = out[2:].strip()
    while out.endswith(("\\ ", "\\,", "\\")):
        out = out[:-2].strip() if out.endswith(("\\ ", "\\,")) else out[:-1].strip()
    # a decimal comma must not be followed by the space TeX puts after a list comma
    return re.sub(r"\d+(?:,\d+)+", lambda m: m[0].replace(",", "{,}") if m[0].count(",") == 1 else m[0], out)
