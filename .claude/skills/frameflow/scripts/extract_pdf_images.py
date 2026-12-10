#!/usr/bin/env python
# Pull the screenshots out of a product PDF: python extract_pdf_images.py <pdf> <outdir> [--min 300]
# Needs pypdf + pillow (uv pip install --python tools/venv/Scripts/python.exe pypdf pillow).
# Output names: pNN_III.jpg (page, image index). Look at a contact sheet, pick the UI shots, copy them to build/assets.
import sys, os, io
from pypdf import PdfReader
from PIL import Image
pdf, out = sys.argv[1], sys.argv[2]
mn = int(sys.argv[sys.argv.index('--min') + 1]) if '--min' in sys.argv else 300
os.makedirs(out, exist_ok=True)
n = 0
for pi, page in enumerate(PdfReader(pdf).pages, 1):
    for im in page.images:
        try:
            img = Image.open(io.BytesIO(im.data)).convert('RGB')
        except Exception:
            continue
        if min(img.size) < mn * 0.6 or max(img.size) < mn: continue
        img.save(os.path.join(out, f'p{pi:02d}_{n:03d}.jpg'), quality=92); n += 1
print(f'{n} images -> {out}')
