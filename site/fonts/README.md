# fonts/

`GeistPixel-Circle.woff2` is **not** in the repo — drop your licensed copy here.

It is the *fallback* display face. The primary is BubbledotICG-FinePos, loaded
from the OnlineWebFonts CDN in `index.html`; Geist Pixel Circle only renders if
that CDN is unreachable, and `monospace` catches the case where neither loads.

Until the file is added, the browser logs a 404 for it and falls through to
`monospace`. Nothing else breaks.
