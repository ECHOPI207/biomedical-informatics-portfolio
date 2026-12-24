"""Convert DA SVG charts (HR/NOVA/CHURN/SURVEY/DA-*.svg) to the dark palette.

Only color attributes change; geometry and data are untouched. The mapping
is by color role in the originals (white background, dark ink text, muted
grey-violet secondary text, pale-teal secondary bars, dark-teal highlight
bars, violet accent, pale gridlines). Bright series colors that already
read on dark (#2dd4bf, #e8c15a, #ff5c39, #8b5cf6, #e8a33d) are kept.
Idempotent: output colors are not mapping keys.
"""
import re
from pathlib import Path

IMG = Path(__file__).resolve().parents[1] / "img"
MAP = {
    "#ffffff": "#0D1017",   # background
    "#17122b": "#E2E8F0",   # title ink
    "#12262b": "#E2E8F0",   # label/value ink
    "#6b6494": "#94A3B8",   # muted text
    "#5d737a": "#94A3B8",   # muted text
    "#9fc4bd": "#38665F",   # secondary bars (pale teal -> muted dark teal)
    "#0f7a6d": "#14B8A6",   # highlight bars (dark teal -> bright teal)
    "#5e17eb": "#A78BFA",   # violet accent (brightened for dark)
    "#d9d2f7": "#232A3B",   # gridlines
}

if __name__ == "__main__":
    changed = []
    for path in sorted(IMG.glob("*.svg")):
        text = path.read_text()
        new = re.sub(r"#[0-9a-fA-F]{6}",
                     lambda m: MAP.get(m.group(0).lower(), m.group(0)), text)
        if new != text:
            path.write_text(new)
            changed.append(path.name)
    print(f"{len(changed)} SVGs converted:")
    print("\n".join(changed))
