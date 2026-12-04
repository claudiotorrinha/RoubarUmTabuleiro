"""Gera os ícones da app (PWA) em assets/icons/ — desenhados por código no estilo
do jogo: explosão de raios amarelo/laranja, ovo com manchas, contorno grosso e
sombra dura magenta (DT-37).

Uso (na raiz do projeto):  python tools/make-icons.py
Precisa de Pillow (pip install pillow).
"""
import math
import os

from PIL import Image, ImageDraw

INK = (17, 17, 17, 255)
PAPER = (255, 253, 242, 255)
YELLOW = (255, 230, 0, 255)
ORANGE = (255, 122, 0, 255)
MAGENTA = (255, 46, 136, 255)
CYAN = (0, 209, 255, 255)
LIME = (61, 255, 122, 255)

S = 2048  # desenha grande e reduz no fim (bordas suaves)
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'icons')


def sunburst(size, rays=24):
    img = Image.new('RGBA', (size, size), YELLOW)
    d = ImageDraw.Draw(img)
    c = size / 2
    r = size * 0.8
    step = 2 * math.pi / rays
    for i in range(0, rays, 2):
        a0, a1 = i * step - math.pi / 2, (i + 1) * step - math.pi / 2
        d.polygon([(c, c), (c + r * math.cos(a0), c + r * math.sin(a0)), (c + r * math.cos(a1), c + r * math.sin(a1))], fill=ORANGE)
    return img


def egg_points(cx, cy, w, h, n=240):
    """Forma de ovo: mais largo em baixo."""
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = math.sin(t)
        y = -math.cos(t)
        k = 1 + 0.18 * y  # parte de baixo (y>0) mais larga
        pts.append((cx + x * w / 2 * k, cy + y * h / 2))
    return pts


def draw_egg(img, cx, cy, h):
    w = h * 0.76
    d = ImageDraw.Draw(img)
    outline = h * 0.045
    shadow = h * 0.045
    # sombra dura: magenta e depois tinta
    d.polygon(egg_points(cx + shadow * 1.9, cy + shadow * 1.9, w + outline * 2, h + outline * 2), fill=INK)
    d.polygon(egg_points(cx + shadow, cy + shadow, w + outline * 2, h + outline * 2), fill=MAGENTA)
    # contorno
    d.polygon(egg_points(cx, cy, w + outline * 2, h + outline * 2), fill=INK)
    # casca com manchas (recortadas à forma do ovo)
    shell = Image.new('RGBA', img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(shell)
    sd.polygon(egg_points(cx, cy, w, h), fill=PAPER)
    spots = [(-0.2, 0.02, 0.13, MAGENTA), (0.2, 0.02, 0.12, CYAN), (-0.12, 0.26, 0.1, CYAN),
             (0.16, 0.33, 0.13, MAGENTA), (0.07, -0.3, 0.08, LIME), (-0.04, -0.17, 0.05, MAGENTA)]
    for sx, sy, sr, col in spots:
        x, y, r = cx + sx * h, cy + sy * h, sr * h
        sd.ellipse([x - r - outline * 0.45, y - r - outline * 0.45, x + r + outline * 0.45, y + r + outline * 0.45], fill=INK)
        sd.ellipse([x - r, y - r, x + r, y + r], fill=col)
    mask = Image.new('L', img.size, 0)
    ImageDraw.Draw(mask).polygon(egg_points(cx, cy, w, h), fill=255)
    img.paste(shell, (0, 0), Image.composite(shell, Image.new('RGBA', img.size), mask).getchannel('A'))
    # brilho
    d.ellipse([cx - w * 0.36, cy - h * 0.36, cx - w * 0.2, cy - h * 0.14], fill=(255, 255, 255, 235))


def sparkle(img, x, y, r):
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(8):
        a = i * math.pi / 4 - math.pi / 2
        rr = r if i % 2 == 0 else r * 0.32
        pts.append((x + rr * math.cos(a), y + rr * math.sin(a)))
    big = [(x + (px - x) * 1.35, y + (py - y) * 1.35) for px, py in pts]
    d.polygon(big, fill=INK)
    d.polygon(pts, fill=PAPER)


def artwork(egg_scale):
    """Fundo a toda a área + ovo. egg_scale = altura do ovo / tamanho."""
    img = sunburst(S)
    h = S * egg_scale
    draw_egg(img, S * 0.47, S * 0.5, h)
    sparkle(img, S * (0.5 + egg_scale * 0.48), S * (0.5 - egg_scale * 0.36), S * egg_scale * 0.13)
    sparkle(img, S * (0.5 - egg_scale * 0.5), S * (0.5 + egg_scale * 0.34), S * egg_scale * 0.08)
    return img


def rounded_tile(art):
    """Ícone normal: quadrado de cantos redondos com contorno grosso."""
    pad = int(S * 0.03)
    radius = int(S * 0.2)
    border = int(S * 0.035)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    box = [pad, pad, S - pad, S - pad]
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle(box, radius, fill=255)
    out.paste(art, (0, 0), mask)
    ImageDraw.Draw(out).rounded_rectangle(box, radius, outline=INK, width=border)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    tile = rounded_tile(artwork(0.62))
    maskable = artwork(0.5)  # 20% de margem: o sistema recorta em círculo/quadrado
    save = lambda im, name, size: im.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name))
    save(tile, 'icon-512.png', 512)
    save(tile, 'icon-192.png', 192)
    save(maskable, 'icon-maskable-512.png', 512)
    save(maskable.convert('RGB'), 'apple-touch-icon.png', 180)
    tile.resize((256, 256), Image.LANCZOS).save(os.path.join(OUT, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48), (256, 256)])
    print('Ícones gerados em', os.path.normpath(OUT))


if __name__ == '__main__':
    main()
