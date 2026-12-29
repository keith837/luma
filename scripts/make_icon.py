from PIL import Image, ImageDraw, ImageFilter
import os, math

S = 1024
img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
# soft drop shadow
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(shadow)
sd.rounded_rectangle((92, 104, 932, 944), radius=210, fill=(16, 60, 52, 70))
shadow = shadow.filter(ImageFilter.GaussianBlur(26))
img.alpha_composite(shadow)

# gradient rounded square
grad = Image.new('RGBA', (S, S), (0, 0, 0, 0))
px = grad.load()
for y in range(S):
    for x in range(S):
        t = (x * 0.55 + y * 0.45) / S
        # stops: mint #7CE7D2 -> teal #17A896 -> soft peach #FFB596
        if t < 0.55:
            k = t / 0.55
            c = (int(124 + (23 - 124) * k), int(231 + (168 - 231) * k), int(210 + (150 - 210) * k), 255)
        else:
            k = (t - 0.55) / 0.45
            c = (int(23 + (255 - 23) * k), int(168 + (181 - 168) * k), int(150 + (150 - 150) * k), 255)
        px[x, y] = c
mask = Image.new('L', (S, S), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle((80, 80, 944, 944), radius=208, fill=255)
img.paste(grad, (0, 0), mask)

# subtle top highlight sheen
sheen = Image.new('RGBA', (S, S), (0, 0, 0, 0))
shd = ImageDraw.Draw(sheen)
shd.ellipse((140, -260, 880, 380), fill=(255, 255, 255, 46))
sheen.putalpha(Image.composite(sheen.getchannel('A'), Image.new('L', (S, S), 0), mask))
img.alpha_composite(sheen.filter(ImageFilter.GaussianBlur(8)))

# decorative translucent orbit ring
ring = Image.new('RGBA', (S, S), (0, 0, 0, 0))
rd = ImageDraw.Draw(ring)
rd.ellipse((196, 196, 828, 828), outline=(255, 255, 255, 70), width=18)
img.alpha_composite(ring)

# central glass disc
disc = Image.new('RGBA', (S, S), (0, 0, 0, 0))
dd = ImageDraw.Draw(disc)
dd.ellipse((290, 286, 734, 730), fill=(255, 255, 255, 58))
dd.ellipse((290, 286, 734, 730), outline=(255, 255, 255, 190), width=10)
img.alpha_composite(disc.filter(ImageFilter.GaussianBlur(1.2)))

# play triangle (soft white)
tri = Image.new('RGBA', (S, S), (0, 0, 0, 0))
td = ImageDraw.Draw(tri)
pts = [(438, 382), (438, 636), (664, 509)]
# rounded triangle via line joins
td.polygon(pts, fill=(255, 255, 255, 248))
td.line(pts + [pts[0]], fill=(255, 255, 255, 248), width=34, joint='curve')
img.alpha_composite(tri.filter(ImageFilter.GaussianBlur(0.6)))

# little sparkle top-right inside icon (fresh touch)
star = Image.new('RGBA', (S, S), (0, 0, 0, 0))
st = ImageDraw.Draw(star)
cx, cy, r1, r2 = 770, 268, 44, 12
pts = []
for i in range(8):
    ang = math.pi / 4 * i - math.pi / 2
    r = r1 if i % 2 == 0 else r2
    pts.append((cx + r * math.cos(ang), cy + r * math.sin(ang)))
st.polygon(pts, fill=(255, 255, 255, 235))
img.alpha_composite(star.filter(ImageFilter.GaussianBlur(0.5)))

os.makedirs('assets/icon.iconset', exist_ok=True)
img.save('assets/icon-1024.png')
for sz in [16, 32, 128, 256, 512]:
    im = img.resize((sz, sz), Image.LANCZOS)
    im.save(f'assets/icon.iconset/icon_{sz}x{sz}.png')
    im2 = img.resize((sz*2, sz*2), Image.LANCZOS)
    im2.save(f'assets/icon.iconset/icon_{sz}x{sz}@2x.png')
print('icon generated')
