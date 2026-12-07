#!/usr/bin/env python3
"""Generate crisp, dependency-free PNG icons (16, 48, 128) for SpecSnap."""
import os
import struct
import zlib

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "icons")


def make_png(width, height, pixels):
    """Encode RGBA pixel list (height rows of width*(r,g,b,a)) to PNG bytes."""
    def chunk(tag, data):
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = bytearray()
    for row in pixels:
        raw.append(0)  # filter type 0
        for r, g, b, a in row:
            raw.extend((r, g, b, a))

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + chunk(b"IEND", b"")
    )


def render_icon(size):
    """Render a clean rounded-square indigo/cyan inspector crosshair icon."""
    pixels = []
    radius = size * 0.22
    pad = size * 0.06
    cx = cy = (size - 1) / 2.0

    for y in range(size):
        row = []
        for x in range(size):
            # Rounded rectangle SDF
            dx = max(abs(x - cx) - (size / 2.0 - pad - radius), 0.0)
            dy = max(abs(y - cy) - (size / 2.0 - pad - radius), 0.0)
            dist = (dx * dx + dy * dy) ** 0.5 - radius

            if dist > 0.7:
                row.append((0, 0, 0, 0))
                continue

            # Subtle gradient background (#1E1B4B -> #4F46E5)
            t = (x + y) / (2.0 * max(size - 1, 1))
            r = int(30 + (79 - 30) * t)
            g = int(27 + (70 - 27) * t)
            b = int(75 + (229 - 75) * t)
            a = int(255 * max(0.0, min(1.0, 0.7 - dist)))

            # Normalized coords [-1, 1]
            nx = (x - cx) / (size / 2.0)
            ny = (y - cy) / (size / 2.0)
            ax, ay = abs(nx), abs(ny)

            # Corner bracket frame (CSS box inspector motif)
            stroke = max(0.11, 2.2 / size)
            in_outer = 0.42 <= max(ax, ay) <= 0.42 + stroke
            in_corner = min(ax, ay) >= 0.16
            # Center dot / snap point
            in_center = (nx * nx + ny * ny) ** 0.5 <= 0.14

            if (in_outer and in_corner) or in_center:
                if in_center:
                    r, g, b = 56, 189, 248  # bright sky cyan (#38BDF8)
                else:
                    r, g, b = 248, 250, 252  # crisp slate-50 white

            row.append((r, g, b, a))
        pixels.append(row)
    return make_png(size, size, pixels)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    for size in (16, 48, 128):
        path = os.path.join(OUT_DIR, f"icon{size}.png")
        with open(path, "wb") as f:
            f.write(render_icon(size))
        print(f"Generated {path}")


if __name__ == "__main__":
    main()
