# Builds assets/notification-icon.png: the small status-bar icon for notifications.
# Android draws it as a white silhouette (colour is ignored), so it's plain white on transparent:
# a sun peeking out from behind a cloud. Run from the project root:  python scripts/buildNotificationIcon.py .
import sys, math
from PIL import Image, ImageDraw

root = sys.argv[1]
S = 96 * 4  # draw 4x bigger, then shrink, for smooth edges
img = Image.new("L", (S, S), 0)  # L = alpha mask
d = ImageDraw.Draw(img)

def circle(cx, cy, r, fill=255):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=fill)

# sun (upper right) with short rays
sx, sy, sr = S * 0.62, S * 0.36, S * 0.15
circle(sx, sy, sr)
for i in (0, 1, 5, 6, 7):  # only the rays that stay clear of the cloud
    a = i * math.pi / 4
    x1, y1 = sx + math.cos(a) * sr * 1.35, sy + math.sin(a) * sr * 1.35
    x2, y2 = sx + math.cos(a) * sr * 1.8, sy + math.sin(a) * sr * 1.8
    d.line((x1, y1, x2, y2), fill=255, width=int(S * 0.045))

# a transparent gap around the cloud so it reads separately from the sun
gap = S * 0.035
cloud = [(S * 0.30, S * 0.62, S * 0.14), (S * 0.48, S * 0.54, S * 0.18), (S * 0.66, S * 0.64, S * 0.12)]
for cx, cy, r in cloud:
    circle(cx, cy, r + gap, 0)
d.rectangle((S * 0.16 - gap, S * 0.62, S * 0.78 + gap, S * 0.76 + gap), fill=0)

# cloud: three puffs on a flat base
for cx, cy, r in cloud:
    circle(cx, cy, r)
d.rounded_rectangle((S * 0.16, S * 0.60, S * 0.78, S * 0.76), radius=int(S * 0.08), fill=255)

mask = img.resize((96, 96), Image.LANCZOS)
out = Image.new("RGBA", (96, 96), (255, 255, 255, 0))
out.putalpha(mask)
out.save(f"{root}/assets/notification-icon.png")
print("wrote assets/notification-icon.png")
