"""
Builds public/fonts/currency-signs-<weight>.ttf: the Gulf currency signs the site writes prices with,
drawn to sit with the site typeface's digits (Benton Sans Wide) at each of its weights. Pure Python,
no font library: a minimal TrueType file (cmap, glyf, head, hhea, hmtx, loca, maxp, name, OS/2, post).

- U+20C3 UAE DIRHAM SIGN (Central Bank of the UAE, 2025; Unicode 18.0, Sept 2026)
- U+20C1 SAUDI RIYAL SIGN (Saudi Central Bank, 2025; Unicode 17.0, Sept 2025)

Why: phones and computers do not all draw these yet. The site serves this font for these characters
only (CSS unicode-range), so every price reads with its sign wherever the shopper is (UAE-G900).

Saudi riyal sign: SAMA's own outline, unchanged (its rules keep the geometry and proportions), from
the official SVG (sama.gov.sa/ar-sa/Currency/Documents/Saudi_Riyal_Symbol-2.svg), scaled to the
digits' height and set on their baseline; one weight, as SAMA draws it.

Dirham sign: the official symbol's structure (a D with two horizontal bars that run past the stem on the
left and past the bowl on the right, the left tips rising, the right tips dipping), its proportions
measured from the official artwork (designsystem.gov.ae, 600 px image): bars 0.092 of the height
thick, centred 0.102 of the height above and below the middle, running 0.13 of the height past the
D on each side; the bowl starts 43 % across the D. The CBUAE guidance lets the sign follow a
typeface's stroke weight and serifs as long as that structure stays: this is the sans form, with
the stem of the digits of each weight, the same height as the digits and on their baseline.

Run from the repository root: python scripts/fonts/build-currency-signs.py
"""
import math
import os
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONTS = os.path.join(ROOT, "public", "fonts")

UPM = 1000
DIRHAM = 0x20C3
RIYAL = 0x20C1
CAP = 740  # Benton Sans Wide's digit (cap) height at every weight
# Stem of each weight: the width of its "l" (measured from public/fonts/benton-sans-wide-*.ttf).
WEIGHTS = {200: 36, 300: 72, 400: 89, 500: 131, 700: 172}
# Vertical metrics copied from the site typeface, so the sign never makes a line taller.
HHEA = (944, -256, 0)
TYPO = (787, -213, 200)
WIN = {200: (954, 205), 300: (957, 205), 400: (959, 206), 500: (964, 211), 700: (966, 212)}


# SAMA's official Saudi riyal sign (viewBox 0 0 1124.14 1256.39), two filled paths.
RIYAL_VIEWBOX_HEIGHT = 1256.39
RIYAL_PATHS = [
    "M699.62,1113.02h0c-20.06,44.48-33.32,92.75-38.4,143.37l424.51-90.24c20.06-44.47,33.31-92.75,38.4-143.37"
    "l-424.51,90.24Z",
    "M1085.73,895.8c20.06-44.47,33.32-92.75,38.4-143.37l-330.68,70.33v-135.2l292.27-62.11c20.06-44.47,33.32-92.75,"
    "38.4-143.37l-330.68,70.27V66.13c-50.67,28.45-95.67,66.32-132.25,110.99v403.35l-132.25,28.11V0c-50.67,28.44-"
    "95.67,66.32-132.25,110.99v525.69l-295.91,62.88c-20.06,44.47-33.33,92.75-38.42,143.37l334.33-71.05v170.26l-358.3,"
    "76.14c-20.06,44.47-33.32,92.75-38.4,143.37l375.04-79.7c30.53-6.35,56.77-24.4,73.83-49.24l68.78-101.97v-.02c7.14-"
    "10.55,11.3-23.27,11.3-36.97v-149.98l132.25-28.11v270.4l424.53-90.28Z",
]


def svg_tokens(d):
    import re
    return re.findall(r"[MmLlHhVvCcZz]|-?(?:\d+\.\d*|\.\d+|\d+)(?:e-?\d+)?", d)


def svg_contours(d):
    """Absolute contours of an SVG path (M, L, H, V, C, Z; absolute or relative) as
    lists of segments: ("L", p) or ("C", c1, c2, p)."""
    toks = svg_tokens(d)
    i = 0
    cmd = None
    x = y = 0.0
    start = (0.0, 0.0)
    contours, cur = [], None

    def num():
        nonlocal i
        v = float(toks[i])
        i += 1
        return v

    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
            if cmd in "Zz":
                if cur:
                    contours.append((start, cur))
                cur = None
                x, y = start
                continue
        rel = cmd.islower()
        c = cmd.upper()
        if c == "M":
            nx, ny = num(), num()
            x, y = (x + nx, y + ny) if rel else (nx, ny)
            start, cur = (x, y), []
            cmd = "l" if rel else "L"
        elif c == "L":
            nx, ny = num(), num()
            x, y = (x + nx, y + ny) if rel else (nx, ny)
            cur.append(("L", (x, y)))
        elif c == "H":
            nx = num()
            x = x + nx if rel else nx
            cur.append(("L", (x, y)))
        elif c == "V":
            ny = num()
            y = y + ny if rel else ny
            cur.append(("L", (x, y)))
        elif c == "C":
            vals = [num() for _ in range(6)]
            if rel:
                vals = [vals[k] + (x if k % 2 == 0 else y) for k in range(6)]
            cur.append(("C", (vals[0], vals[1]), (vals[2], vals[3]), (vals[4], vals[5])))
            x, y = vals[4], vals[5]
    return contours


def cubic_to_quads(p0, c1, c2, p3, pieces=4):
    """A cubic Bezier as `pieces` quadratic ones: [(control, end)], each from a split of the cubic."""
    def at(t):
        mt = 1 - t
        return tuple(mt ** 3 * a + 3 * mt * mt * t * b + 3 * mt * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, c1, c2, p3))

    def deriv(t):
        mt = 1 - t
        return tuple(3 * mt * mt * (b - a) + 6 * mt * t * (c - b) + 3 * t * t * (d - c) for a, b, c, d in zip(p0, c1, c2, p3))

    out = []
    for k in range(pieces):
        t0, t1 = k / pieces, (k + 1) / pieces
        a, b = at(t0), at(t1)
        da, db = deriv(t0), deriv(t1)
        h = t1 - t0
        # Control point: where the end tangents meet (best quadratic for a short cubic piece).
        q1 = (a[0] + da[0] * h / 2, a[1] + da[1] * h / 2)
        q2 = (b[0] - db[0] * h / 2, b[1] - db[1] * h / 2)
        out.append((((q1[0] + q2[0]) / 2, (q1[1] + q2[1]) / 2), b))
    return out


def signed_area(points):
    return sum(points[k][0] * points[(k + 1) % len(points)][1] - points[(k + 1) % len(points)][0] * points[k][1]
               for k in range(len(points))) / 2


def riyal_contours():
    """SAMA's outline, scaled to the digits' height, y up, on the baseline; outer contours clockwise."""
    scale = CAP / RIYAL_VIEWBOX_HEIGHT
    lsb = 60
    def tr(p):
        return (p[0] * scale + lsb, (RIYAL_VIEWBOX_HEIGHT - p[1]) * scale)

    contours = []
    for d in RIYAL_PATHS:
        for start, segs in svg_contours(d):
            pts = [(tr(start)[0], tr(start)[1], True)]
            prev = start
            for seg in segs:
                if seg[0] == "L":
                    if seg[1] != prev:
                        p = tr(seg[1])
                        pts.append((p[0], p[1], True))
                    prev = seg[1]
                else:
                    for ctrl, end in cubic_to_quads(prev, seg[1], seg[2], seg[3]):
                        c = tr(ctrl)
                        e = tr(end)
                        pts.append((c[0], c[1], False))
                        pts.append((e[0], e[1], True))
                    prev = seg[3]
            pts = [(round(x), round(y), on) for x, y, on in pts]
            # drop repeats (also the closing point equal to the first)
            clean = []
            for p in pts:
                if not clean or clean[-1][:2] != p[:2]:
                    clean.append(p)
            if len(clean) > 1 and clean[0][:2] == clean[-1][:2]:
                clean.pop()
            # TrueType fills on the right of travel: outer contours clockwise (negative area, y up).
            if signed_area([(x, y) for x, y, _ in clean]) > 0:
                clean.reverse()
            contours.append(clean)
    width = round(1124.14 * scale)
    # The space SAMA asks for between sign and number is a real space in the text: a normal side bearing here.
    advance = lsb + width + 60
    return contours, advance


def ellipse_points(cx, cy, rx, ry, start_deg, end_deg):
    """On/off curve points of an elliptic arc in 45-degree quadratic segments (exact at the ends)."""
    step = 45 if end_deg > start_deg else -45
    k = 1 / math.cos(math.radians(22.5))
    pts = []
    angle = start_deg
    while angle != end_deg:
        mid = math.radians(angle + step / 2)
        nxt = angle + step
        pts.append((cx + rx * k * math.cos(mid), cy + ry * k * math.sin(mid), False))
        pts.append((cx + rx * math.cos(math.radians(nxt)), cy + ry * math.sin(math.radians(nxt)), True))
        angle = nxt
    return pts


def glyph_contours(stem):
    H = CAP
    lsb = 40
    ext = round(0.13 * H)              # bars past the D on each side
    body = round(0.82 * H)             # stem to the bowl's rightmost point
    xs = lsb + ext                     # stem, left edge
    xr = xs + body                     # bowl, rightmost
    xb = max(round(xs + 0.43 * body), xs + stem + 20)  # where the bowl starts curving
    rx, ry = xr - xb, H / 2
    t = round(stem * 0.86)             # top and bottom strokes, a little lighter than the stem
    curve = round(stem * 1.08)         # the bowl at its widest
    rx_in, ry_in = rx - curve, ry - t
    bar = max(24, round(0.6 * stem))   # each bar
    offset = round(0.102 * H)          # bar centres from the middle
    x0, x1 = lsb, xr + ext

    # Filled area on the right of travel (TrueType: outer contours clockwise).
    outer = [(xs, 0, True), (xs, H, True), (xb, H, True)] + ellipse_points(xb, H / 2, rx, ry, 90, -90)
    inner = [(xs + stem, H - t, True), (xs + stem, t, True), (xb, t, True)] + ellipse_points(
        xb, H / 2, rx_in, ry_in, -90, 90
    )
    bars = []
    for centre in (H / 2 + offset, H / 2 - offset):
        lo, hi = centre - bar / 2, centre + bar / 2
        slant = bar * 0.5  # left tip rises, right tip dips, as in the official sign
        bars.append([(x0 + slant, lo, True), (x0, hi, True), (x1 - slant, hi, True), (x1, lo, True)])
    contours = [outer, inner] + bars
    # Drop the repeated end point of closed arcs (the contour closes itself).
    cleaned = []
    for c in contours:
        pts = [(round(x), round(y), on) for x, y, on in c]
        if len(pts) > 1 and pts[0][:2] == pts[-1][:2]:
            pts = pts[:-1]
        cleaned.append(pts)
    # The gap to the digits that follow, with their own side bearing about 0.14 of the digit height,
    # as in the official price example (no space character is used).
    advance = x1 + 60
    return cleaned, advance


def encode_glyph(contours):
    xs = [p[0] for c in contours for p in c]
    ys = [p[1] for c in contours for p in c]
    bbox = (min(xs), min(ys), max(xs), max(ys))
    out = struct.pack(">hhhhh", len(contours), *bbox)
    end = -1
    for c in contours:
        end += len(c)
        out += struct.pack(">H", end)
    out += struct.pack(">H", 0)  # no instructions
    points = [p for c in contours for p in c]
    out += bytes(0x01 if on else 0x00 for _, _, on in points)
    px = py = 0
    xd, yd = b"", b""
    for x, y, _ in points:
        xd += struct.pack(">h", x - px)
        yd += struct.pack(">h", y - py)
        px, py = x, y
    out += xd + yd
    while len(out) % 4:
        out += b"\0"
    return out, bbox, len(points)


def checksum(data):
    data += b"\0" * ((4 - len(data) % 4) % 4)
    return sum(struct.unpack(f">{len(data) // 4}I", data)) & 0xFFFFFFFF


def name_table(weight):
    style = "Bold" if weight >= 700 else "Regular"
    names = {
        0: "UAE dirham sign after the Central Bank of the UAE's symbol (2025); Saudi riyal sign: the Saudi Central Bank's outline (2025).",
        1: "Currency Signs",
        2: style,
        3: f"Currency Signs {weight}",
        4: f"Currency Signs {weight}",
        5: "Version 1.100",
        6: f"CurrencySigns-W{weight}",
    }
    records, strings = b"", b""
    for nid in sorted(names):
        s = names[nid].encode("utf-16-be")
        records += struct.pack(">HHHHHH", 3, 1, 0x0409, nid, len(s), len(strings))
        strings += s
    header = struct.pack(">HHH", 0, len(names), 6 + 12 * len(names))
    return header + records + strings


def cmap_table(mapping):
    """mapping: {codepoint: glyph id}, one segment each."""
    seg = [(cp, cp, (gid - cp) & 0xFFFF) for cp, gid in sorted(mapping.items())] + [(0xFFFF, 0xFFFF, 1)]
    n = len(seg)
    search = 2 * (2 ** int(math.log2(n)))
    sub = struct.pack(">HHHHHHH", 4, 16 + 8 * n, 0, 2 * n, search, int(math.log2(search / 2)), 2 * n - search)
    sub += b"".join(struct.pack(">H", e) for _, e, _ in seg) + struct.pack(">H", 0)
    sub += b"".join(struct.pack(">H", s) for s, _, _ in seg)
    sub += b"".join(struct.pack(">H", d) for _, _, d in seg)
    sub += b"".join(struct.pack(">H", 0) for _ in seg)
    head = struct.pack(">HH", 0, 2) + struct.pack(">HHI", 0, 3, 20) + struct.pack(">HHI", 3, 1, 20)
    return head + sub


def build(weight, stem):
    # Glyph 1: the dirham sign (per weight); glyph 2: the Saudi riyal sign (SAMA's, one weight).
    drawn = [glyph_contours(stem), riyal_contours()]
    glyphs = [encode_glyph(contours) for contours, _ in drawn]
    advances = [adv for _, adv in drawn]
    xmin = min(b[0] for _, b, _ in glyphs)
    ymin = min(b[1] for _, b, _ in glyphs)
    xmax = max(b[2] for _, b, _ in glyphs)
    ymax = max(b[3] for _, b, _ in glyphs)
    advance = max(advances)
    npoints = max(n for _, _, n in glyphs)
    contours = max((c for c, _ in drawn), key=len)
    notdef_adv = 500

    glyf = b"".join(g for g, _, _ in glyphs)
    offsets = [0, 0]
    for g, _, _ in glyphs:
        offsets.append(offsets[-1] + len(g))
    loca = struct.pack(f">{len(offsets)}I", *offsets)
    hmtx = struct.pack(">Hh", notdef_adv, 0) + b"".join(
        struct.pack(">Hh", adv, b[0]) for adv, (_, b, _) in zip(advances, glyphs)
    )
    head = struct.pack(
        ">IIIIHHqqhhhhHHhhh",
        0x00010000, 0x00010000, 0, 0x5F0F3CF5, 0x0003, UPM, 0, 0,
        xmin, ymin, xmax, ymax, 0x01 if weight >= 700 else 0, 8, 2, 1, 0,
    )
    hhea = struct.pack(
        ">IhhhHhhhhhhhhhhhH",
        0x00010000, HHEA[0], HHEA[1], HHEA[2], advance, xmin,
        min(adv - b[2] for adv, (_, b, _) in zip(advances, glyphs)), xmax,
        1, 0, 0, 0, 0, 0, 0, 0, 3,
    )
    maxp = struct.pack(">IHHHHHHHHHHHHHH", 0x00010000, 3, npoints, len(contours), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
    win_asc, win_desc = WIN[weight]
    fs_selection = 0x20 if weight >= 700 else 0x40
    os2 = struct.pack(
        ">HhHHH" + "h" * 10 + "h" + "10s" + "IIII" + "4s" + "HHH" + "hhh" + "HH" + "II" + "hh" + "HHH",
        4, advance, weight, 5, 0,
        650, 600, 0, 75, 650, 600, 0, 350, 50, 300,
        0, b"\0" * 10,
        0, 1 << 1, 0, 0,  # Unicode range: Currency Symbols (bit 33)
        b"NONE",
        fs_selection, RIYAL, DIRHAM,
        TYPO[0], TYPO[1], TYPO[2],
        win_asc, win_desc,
        1, 0,
        0, CAP,
        0, 0x20, 1,
    )
    post = struct.pack(">IIhhIIIII", 0x00030000, 0, -100, 50, 0, 0, 0, 0, 0)
    tables = {
        "OS/2": os2, "cmap": cmap_table({DIRHAM: 1, RIYAL: 2}), "glyf": glyf, "head": head, "hhea": hhea,
        "hmtx": hmtx, "loca": loca, "maxp": maxp, "name": name_table(weight), "post": post,
    }
    tags = sorted(tables)
    n = len(tags)
    search = 16 * (2 ** int(math.log2(n)))
    directory = struct.pack(">IHHHH", 0x00010000, n, search, int(math.log2(search / 16)), n * 16 - search)
    offset = 12 + 16 * n
    body = b""
    records = b""
    head_offset = 0
    for tag in tags:
        data = tables[tag]
        if tag == "head":
            head_offset = offset
        records += struct.pack(">4sIII", tag.encode("latin-1"), checksum(data), offset, len(data))
        padded = data + b"\0" * ((4 - len(data) % 4) % 4)
        body += padded
        offset += len(padded)
    font = bytearray(directory + records + body)
    adjust = (0xB1B0AFBA - checksum(bytes(font))) & 0xFFFFFFFF
    struct.pack_into(">I", font, head_offset + 8, adjust)
    return bytes(font), advances, (xmin, ymin, xmax, ymax)


if __name__ == "__main__":
    for weight, stem in WEIGHTS.items():
        data, advance, bbox = build(weight, stem)
        path = os.path.join(FONTS, f"currency-signs-{weight}.ttf")
        with open(path, "wb") as f:
            f.write(data)
        print(f"{os.path.relpath(path, ROOT)}: {len(data)} bytes, advances {advance}, bbox {bbox}")
