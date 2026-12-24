"""Teaser Pickle at UTC: 1080x1920, 30fps, tanpa audio.

Guna: python3 make.py <folder_klip_asal>
"""
import glob, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont, ImageChops

W, H, FPS = 1080, 1920, 30
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1]
NAVY, TEAL, LIME, YELLOW = (43, 56, 131), (20, 170, 165), (205, 240, 40), (255, 214, 20)
WHITE, GREY = (255, 255, 255), (95, 100, 112)


def clip(key):
    return glob.glob(os.path.join(SRC, f"*{key}*.mp4"))[0]


def frames(key, start, n, tmp):
    d = os.path.join(tmp, key)
    os.makedirs(d, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(start), "-i", clip(key),
                    "-vf", f"fps={FPS},scale={W}:{H}:flags=lanczos", "-frames:v", str(n),
                    f"{d}/%04d.png"], check=True)
    files = sorted(glob.glob(f"{d}/*.png"))
    return lambda i: Image.open(files[min(i, len(files) - 1)]).convert("RGB")


def anton(size):
    return ImageFont.truetype(f"{HERE}/fonts/Anton-Regular.ttf", size)


def mont(size, weight=800):
    f = ImageFont.truetype(f"{HERE}/fonts/Montserrat.ttf", size)
    f.set_variation_by_axes([weight])
    return f


def ease(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def text(img, t, at, y, s, font, fill, spacing=0, shadow=False):
    """Teks di tengah, naik sambil fade masuk bermula pada saat `at`."""
    p = ease((t - at) / 0.45)
    if p <= 0:
        return
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    widths = [d.textlength(c, font=font) for c in s]
    x = (W - sum(widths) - spacing * (len(s) - 1)) / 2
    yy = y + (1 - p) * 60
    for c, w in zip(s, widths):
        if shadow:
            d.text((x + 4, yy + 6), c, font=font, fill=(0, 0, 0, int(170 * p)), anchor="lm")
        d.text((x, yy), c, font=font, fill=fill + (int(255 * p),), anchor="lm")
        x += w + spacing
    img.paste(layer, (0, 0), layer)


def shade(img, top, bottom, strength):
    """Gelapkan jalur supaya teks mudah dibaca."""
    mask = Image.new("L", (1, H), 0)
    for y in range(top, bottom):
        k = min(1, (y - top) / 180, (bottom - y) / 180)
        mask.putpixel((0, y), int(strength * k))
    img.paste((0, 0, 0), (0, 0), mask.resize((W, H)))


def trim(img):
    box = ImageChops.difference(img, Image.new("RGB", img.size, img.getpixel((5, 5)))) \
        .point(lambda v: 255 if v > 24 else 0).getbbox()
    return img.crop(box)


def on_white(dst, src, cx, cy, width, alpha):
    if alpha <= 0:
        return
    im = src.resize((width, round(src.height * width / src.width)), Image.LANCZOS)
    x, y = cx - width // 2, cy - im.height // 2
    region = dst.crop((x, y, x + width, y + im.height))
    dst.paste(Image.blend(region, ImageChops.multiply(region, im), alpha), (x, y))


def whiten(img):
    """Latar hampir putih dijadikan putih penuh."""
    return img.point(lambda v: 255 if v >= 244 else v)


def build(out):
    with tempfile.TemporaryDirectory() as tmp:
        ball = frames("493744457", 3.4, 135, tmp)
        flux = frames("902131170", 0.0, 90, tmp)
        logo = frames("lv_0", 4.2, 108, tmp)
        court = frames("272759741", 0.4, 150, tmp)
        partners_src = whiten(frames("375648092", 0.0, 1, tmp)(0))
        brand = trim(whiten(logo(105)))
        # satu pasang logo (MBK + Kesumba) daripada jalur berulang
        partners = trim(partners_src.crop((0, 0, int(W * 0.985), H)))

        def scene_ball(t, i):
            im = ball(i)
            shade(im, 1150, 1650, 150)
            text(im, t, 0.3, 1300, "JOM PICKLEBALL", anton(128), WHITE, 3, True)
            text(im, t, 0.9, 1450, "DI KUANTAN!", anton(128), YELLOW, 3, True)
            return im

        def scene_flux(t, i):
            return flux(i)

        def scene_logo(t, i):
            im = whiten(logo(i))
            text(im, t, 0.2, 460, "GELANGGANG PICKLEBALL", mont(60), NAVY, 2)
            text(im, t, 1.3, 1330, "COMING SOON", anton(150), NAVY, 4)
            text(im, t, 1.7, 1490, "2027", anton(170), TEAL, 18)
            text(im, t, 2.1, 1630, "NEAR YOU", mont(62), GREY, 16)
            return im

        logo_file = f"{HERE}/courtsite.png"  # logo rasmi, jika ada
        courtsite = None
        if os.path.exists(logo_file):
            rgba = Image.open(logo_file).convert("RGBA")
            courtsite = Image.alpha_composite(Image.new("RGBA", rgba.size, WHITE + (255,)), rgba)
            courtsite = trim(courtsite.convert("RGB"))

        def scene_promo(t, i):
            im = Image.new("RGB", (W, H), WHITE)
            on_white(im, brand, W // 2, 230, 640, ease(t / 0.4))
            text(im, t, 0.3, 450, "PROMOSI PEMBUKAAN", mont(58), TEAL, 4)
            if t > 0.6:
                d = ImageDraw.Draw(im)
                half = int(450 * ease((t - 0.6) / 0.4))
                d.rounded_rectangle((W / 2 - half, 540, W / 2 + half, 1010), 40, fill=NAVY)
            text(im, t, 0.8, 720, "RM10", anton(280), LIME, 6)
            text(im, t, 1.0, 935, "1 JAM / COURT", anton(80), WHITE, 5)
            text(im, t, 1.4, 1090, "1 - 14 JANUARI 2027", anton(88), NAVY, 3)
            text(im, t, 1.6, 1185, "Tertakluk kepada kekosongan gelanggang", mont(36, 600), GREY)
            text(im, t, 2.1, 1330, "TEMPAH MELALUI APLIKASI", mont(46), NAVY, 3)
            if courtsite is not None:
                on_white(im, courtsite, W // 2, 1465, 520, ease((t - 2.3) / 0.4))
            else:
                text(im, t, 2.3, 1465, "COURTSITE", anton(130), TEAL, 8)
            text(im, t, 2.6, 1600, "BERMULA 1.1.2027", mont(48), GREY, 4)
            return im

        def scene_court(t, i):
            im = court(i)
            text(im, t, 0.3, 250, "3 COURT + 1 VIP", anton(130), NAVY, 4)
            text(im, t, 0.7, 380, "JOM PILIH COURT ANDA", mont(52), TEAL, 3)
            text(im, t, 1.4, 1520, "VIP LENGKAP DENGAN", mont(50, 600), GREY, 5)
            text(im, t, 1.6, 1630, "RUANG SOFA", anton(120), NAVY, 6)
            return im

        def scene_end(t, i):
            im = Image.new("RGB", (W, H), WHITE)
            on_white(im, brand, W // 2, 360, 900, ease(t / 0.4))
            text(im, t, 0.4, 590, "SOFT OPENING", mont(58), GREY, 8)
            text(im, t, 0.6, 710, "1.1.2027", anton(140), NAVY, 6)
            if t > 1.0:
                d = ImageDraw.Draw(im)
                half = int(450 * ease((t - 1.0) / 0.4))
                d.rounded_rectangle((W / 2 - half, 825, W / 2 + half, 1140), 40, fill=NAVY)
            text(im, t, 1.2, 895, "GRAND OPENING", mont(52), WHITE, 6)
            text(im, t, 1.4, 1030, "15.1.2027", anton(170), LIME, 6)
            text(im, t, 1.9, 1220, "BERDEKATAN", mont(48, 600), GREY, 10)
            text(im, t, 2.1, 1315, "UTC KUANTAN", anton(120), TEAL, 6)
            on_white(im, partners, W // 2, 1525, 450, ease((t - 2.4) / 0.5))
            return im

        scenes = [(scene_ball, 135), (scene_flux, 90), (scene_logo, 108), (scene_court, 150), (scene_end, 165), (scene_promo, 180)]
        enc = subprocess.Popen(
            ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
             "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
             "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
             "-movflags", "+faststart", out], stdin=subprocess.PIPE)
        fade, prev = 8, None
        for fn, n in scenes:
            for i in range(n):
                im = fn(i / FPS, i)
                if prev is not None and i < fade:  # peralihan silang
                    im = Image.blend(prev, im, (i + 1) / (fade + 1))
                enc.stdin.write(im.tobytes())
            prev = im
        enc.stdin.close()
        if enc.wait():
            sys.exit("ffmpeg gagal")


build(f"{HERE}/out/teaser.mp4")
