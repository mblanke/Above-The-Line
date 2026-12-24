"""Contact sheet of finished drawings. python Models/contact.py out.jpg slug slug ... (needs Pillow)"""

import sys
from pathlib import Path

from PIL import Image

out, slugs = sys.argv[1], sys.argv[2:]
cols, w, h = 5, 460, 307
sheet = Image.new("RGB", (cols * w, -(-len(slugs) // cols) * h), "white")
for i, s in enumerate(slugs):
    im = Image.open(Path(__file__).parent / "out/sheets" / f"{s}.jpg").resize((w, h), Image.LANCZOS)
    sheet.paste(im, (i % cols * w, i // cols * h))
sheet.save(out, quality=88)
