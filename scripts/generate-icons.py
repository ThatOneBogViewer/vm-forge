"""Generate VM Forge raster icons from the black/violet brand mark.

Run from the repository root:
    python scripts/generate-icons.py

Requires Pillow. The vector source of truth is public/favicon.svg and the
animated in-app mark in src/main.js (logoSvg).
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ICON_DIR = ROOT / "src-tauri" / "icons"
SCALE = 4

PURPLE = (168, 85, 247, 255)
PURPLE_LIGHT = (216, 180, 254, 255)
DEEP = (109, 40, 217, 255)
BACKGROUND = (7, 4, 13, 255)
WHITE = (245, 243, 255, 255)


def render(size: int) -> Image.Image:
    s = size * SCALE
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded black tile.
    draw.rounded_rectangle((0, 0, s - 1, s - 1), radius=int(s * 0.22), fill=BACKGROUND)

    def p(x: float, y: float) -> tuple[int, int]:
        return int(x / 64 * s), int(y / 64 * s)

    hex_points = [p(*pt) for pt in [(32, 6), (55, 19), (55, 45), (32, 58), (9, 45), (9, 19)]]

    # Soft violet glow behind the mark.
    glow = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.line(hex_points + [hex_points[0]], fill=PURPLE[:3] + (180,), width=max(2, s // 18), joint="curve")
    gd.line([p(19, 22), p(32, 45), p(45, 22)], fill=PURPLE_LIGHT[:3] + (200,), width=max(2, s // 12), joint="curve")
    glow = glow.filter(ImageFilter.GaussianBlur(radius=max(2, s // 28)))
    img = Image.alpha_composite(img, glow)
    draw = ImageDraw.Draw(img)

    draw.line(hex_points + [hex_points[0]], fill=PURPLE_LIGHT, width=max(2, s // 32), joint="curve")
    draw.line([p(19, 22), p(32, 45), p(45, 22)], fill=PURPLE, width=max(3, s // 16), joint="curve")
    r = max(2, s // 20)
    cx, cy = p(32, 32)
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    targets = {
        "32x32.png": 32,
        "128x128.png": 128,
        "128x128@2x.png": 256,
        "icon.png": 512,
    }
    images: dict[int, Image.Image] = {}
    for name, size in targets.items():
        img = render(size)
        images[size] = img
        img.save(ICON_DIR / name)
        print(f"wrote {ICON_DIR / name}")

    ico = ICON_DIR / "icon.ico"
    images[256].save(
        ico,
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print(f"wrote {ico}")

    try:
        images[256].save(ICON_DIR / "icon.icns", format="ICNS")
        print(f"wrote {ICON_DIR / 'icon.icns'}")
    except Exception as exc:  # ICNS is optional on Windows hosts.
        print(f"skipped icon.icns: {exc}")


if __name__ == "__main__":
    main()
