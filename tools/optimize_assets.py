#!/usr/bin/env python3
"""Optimize published images in place for the NY Gifts Agency static site.

Run from repository root. Pillow is the only dependency.
Keep the original asset versions in Git history, but remove them from the
published checkout so the distribution ZIP is significantly smaller.
"""
from pathlib import Path
from PIL import Image, ImageOps
import io
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"
HTML = ROOT / "index.html"
CSS = ROOT / "styles.css"
JS = ROOT / "main.js"

def config(name):
    if name == "hero-background.png":
        return (2050, 750_000)
    if name.startswith("party-photo-"):
        return (1800, 580_000)
    if name.startswith("prediction-"):
        return (1650, 480_000)
    if name.startswith("step-"):
        return (900, 200_000)
    return (1400, 450_000)

def optimized_webp(source, max_side, target):
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image)
        image.load()
        has_alpha = image.mode in ("RGBA", "LA", "PA") or (
            image.mode == "P" and "transparency" in image.info
        )
        image = image.convert("RGBA" if has_alpha else "RGB")
        if max(image.size) > max_side:
            ratio = max_side / max(image.size)
            image = image.resize(
                (max(1, round(image.width * ratio)), max(1, round(image.height * ratio))),
                Image.Resampling.LANCZOS,
            )

        best = b""
        for quality in (84, 81, 78, 75, 72, 69, 66):
            output = io.BytesIO()
            image.save(output, "WEBP", quality=quality, method=6, exact=has_alpha)
            best = output.getvalue()
            if len(best) <= target:
                break
        return best

html, css, js = (p.read_text("utf-8") for p in (HTML, CSS, JS))
files = sorted(ASSETS.glob("*.png"))
saved_bytes = 0
converted = []
for path in files:
    name = path.name
    if name == "final-promo.png":
        continue  # no longer part of the site; removed separately below
    if name == "new-year-title.png" and path.stat().st_size < 80_000:
        continue  # existing tiny transparent PNG is already more efficient
    max_side, target = config(name)
    result = optimized_webp(path, max_side, target)
    if len(result) >= path.stat().st_size * .97:
        print(f"Keep original: {name} ({path.stat().st_size:,} bytes)")
        continue
    dest = path.with_suffix(".webp")
    dest.write_bytes(result)
    old_size = path.stat().st_size
    saved_bytes += old_size - len(result)
    converted.append((name, dest.name, old_size, len(result)))
    # Update references across site HTML, CSS and dynamically generated cards.
    html = html.replace(name, dest.name)
    css = css.replace(name, dest.name)
    js = js.replace(name, dest.name)
    path.unlink()

# Remove the entirely discontinued promotion assets from the distributable site.
unused = ["final-promo.png", "silver-foil.svg"]
for name in unused:
    p = ASSETS / name
    if p.exists():
        saved_bytes += p.stat().st_size
        p.unlink()
for p in (ASSETS / "final-wrap").glob("*.webp"):
    saved_bytes += p.stat().st_size
    p.unlink()
if (ASSETS / "final-wrap").exists():
    (ASSETS / "final-wrap").rmdir()

# Performance hints: the hero should load immediately; lower content lazily.
html = html.replace(
    'data-source="hero-background.png">',
    'data-source="hero-background.webp" fetchpriority="high" loading="eager" decoding="async">',
)
html = re.sub(
    r'(<img\b(?![^>]*\bdecoding=)[^>]*\bloading="lazy"[^>]*)(>)',
    r'\1 decoding="async"\2',
    html,
)
js = js.replace('loading="lazy">', 'loading="lazy" decoding="async">')
if '<link rel="preload" as="image"' not in html:
    html = html.replace(
        '  <link rel="stylesheet"',
        '  <link rel="preload" as="image" href="./assets/hero-background.webp" fetchpriority="high">\n'
        '  <link rel="stylesheet"',
        1,
    )
# Bust cached references to HTML-managed CSS/JS after deployment.
html = re.sub(r'styles\.css\?v=[^"]+', "styles.css?v=optimized-20261223", html)
html = re.sub(r'main\.js\?v=[^"]+', "main.js?v=optimized-20261223", html)

HTML.write_text(html, "utf-8")
CSS.write_text(css, "utf-8")
JS.write_text(js, "utf-8")
print(f"Optimized {len(converted)} images; saved at least {saved_bytes / 1048576:.1f} MiB")
for old, new, before, after in converted:
    print(f"  {old} -> {new}: {before/1024:.0f} KB -> {after/1024:.0f} KB")
