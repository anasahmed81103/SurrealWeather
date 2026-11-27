# Builds the app icons from the brand logo (assets/brand/logo2.png):
#   assets/icon.png           1024, full square (stores / iOS / legacy Android; the OS rounds it)
#   assets/adaptive-icon.png  1024, Android adaptive foreground: logo shrunk into the safe zone
#                             on the logo's own navy, so circle / squircle masks never cut the art
#   assets/splash-icon.png    1024, the logo as a rounded tile on transparent (splash screen)
#   assets/favicon.png        48, web
# The logo has a faint rounded edge baked in; we cut just inside it and lay it on its inner navy,
# so launcher masks don't show a second edge. Keep BG in sync with app.json (adaptive + splash colour).
# Run from the project root:  python scripts/buildAppIcons.py .
import sys
from PIL import Image, ImageDraw, ImageFilter

root = sys.argv[1]
SRC = f"{root}/assets/brand/logo2.png"
OUT = 1024
BG = (19, 28, 61)  # #131C3D — the logo's own background, sampled inside its tile
ADAPTIVE_SCALE = 0.70  # logo size on the adaptive canvas (art stays inside Android's 66% safe zone)

logo = Image.open(SRC).convert("RGBA")


def rounded_mask(size, inset, radius, feather):
    """Soft-edged rounded square (white = keep), drawn at `size`."""
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle((inset, inset, size - 1 - inset, size - 1 - inset), radius, fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather)) if feather else m


def clean_square(size):
    """The logo, full bleed: its baked-in rim and corners replaced by the flat navy."""
    art = logo.resize((size, size), Image.LANCZOS)
    tile = Image.new("RGBA", (size, size), BG + (255,))
    k = size / 512  # mask numbers are in the logo's 512 px space
    tile.paste(art, (0, 0), rounded_mask(size, int(3 * k), int(112 * k), 2 * k))  # measured: rim at the edge, corner radius ~110
    return tile


# 1. Store / legacy icon — full square, no transparency
clean_square(OUT).convert("RGB").save(f"{root}/assets/icon.png")

# 2. Adaptive foreground — smaller logo, edges melting into the same navy as the background colour
fg = Image.new("RGBA", (OUT, OUT), BG + (255,))
inner = int(OUT * ADAPTIVE_SCALE)
small = clean_square(inner)
fg.paste(small, ((OUT - inner) // 2,) * 2, rounded_mask(inner, 0, int(inner * 0.18), inner * 0.03))
fg.convert("RGB").save(f"{root}/assets/adaptive-icon.png")

# 3. Splash — rounded tile on transparent
splash = clean_square(OUT)
splash.putalpha(rounded_mask(OUT, 0, int(OUT * 0.2), 0))
splash.save(f"{root}/assets/splash-icon.png")

# 4. Web favicon
clean_square(OUT).convert("RGB").resize((48, 48), Image.LANCZOS).save(f"{root}/assets/favicon.png")

print("[icons] built icon, adaptive-icon, splash-icon, favicon from", SRC)
