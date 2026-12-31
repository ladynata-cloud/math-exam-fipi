"""Deterministic, plain archives for the web kit and the editable documents."""

import io
import zipfile


def archive(parts):
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w") as z:
        for name in sorted(parts):
            part = zipfile.ZipInfo(name, (2026, 12, 31, 0, 0, 0))
            part.create_system = 3
            part.external_attr = 0o100644 << 16
            z.writestr(
                part, parts[name], compress_type=zipfile.ZIP_DEFLATED, compresslevel=9
            )
    return output.getvalue()
