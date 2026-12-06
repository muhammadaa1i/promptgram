# 0006 File type from magic bytes, own small check

- Status: accepted, 2026-12-06
- Context: the type must come from the bytes, not the name.
- Decision: a small function in `services/` reads the first bytes:
  PNG, JPEG, GIF, WebP, PDF; text only if valid UTF-8 without NUL.
  Everything else (SVG included) is refused. Files are stored under
  random names and served only through `/media/{id}` with `nosniff`.
- Why: an allow-list of six types needs ~20 lines; python-magic would
  add libmagic to the image for no gain.
- Consequences: adding a type means adding its signature and a test.
