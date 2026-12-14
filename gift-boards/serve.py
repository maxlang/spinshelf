"""Restore the checked-in WebP files. Optionally serve the static prototype."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'


def restore():
    text = (DIST / 'catalog.js').read_text(encoding='utf-8')
    products = json.loads(text.split('=', 1)[1].strip().rstrip(';'))
    names = {p['id'] + '.webp' for p in products}
    dest = DIST / 'p'
    dest.mkdir(exist_ok=True)
    seen = set()
    for path in sorted((ROOT / 'photo-packs').glob('*.zip')):
        with ZipFile(path) as pack:
            for entry in pack.infolist():
                name = entry.filename
                if (not re.fullmatch(r'[a-zA-Z0-9_-]+[.]webp', name)
                        or name not in names or name in seen or entry.file_size > 4_000_000):
                    raise ValueError(f'Invalid entry in {path.name} — {name!r}')
                data = pack.read(entry)
                if data[:4] != b'RIFF' or data[8:12] != b'WEBP':
                    raise ValueError(f'Expected a WebP for {name}')
                out = dest / name
                if out.is_symlink():
                    raise ValueError(f'Unexpected symlink at {name}')
                if not out.exists() or out.read_bytes() != data:
                    out.write_bytes(data)
                seen.add(name)
    if seen != names:
        raise ValueError(f'{len(names - seen)} photos missing')
    print(f'{len(seen)} catalog photos ready')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--extract-only', action='store_true')
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    restore()
    if not args.extract_only:
        handler = partial(SimpleHTTPRequestHandler, directory=str(DIST))
        with ThreadingHTTPServer(('127.0.0.1', args.port), handler) as httpd:
            print(f'Open http://127.0.0.1:{httpd.server_port}/')
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                pass
