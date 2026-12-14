"""Generate the GitHub Pages entry point and WebP byte ranges from the release."""
import json
from pathlib import Path
import struct
from zipfile import ZIP_STORED, ZipFile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'


def build():
    catalog = (DIST / 'catalog.js').read_text(encoding='utf-8')
    names = {p['id'] for p in json.loads(catalog.split('=', 1)[1].strip().rstrip(';'))}
    images = {}
    for archive in sorted((ROOT / 'photo-packs').glob('*.zip')):
        buf = archive.read_bytes()
        with ZipFile(archive) as pack:
            for info in pack.infolist():
                key = Path(info.filename).stem
                if key in images or info.filename != key + '.webp' or info.compress_type != ZIP_STORED:
                    raise ValueError(f'Expected a unique, uncompressed WebP for {info.filename}')
                # File data follows the local header, filename and optional extra fields.
                n, extra = struct.unpack_from('<HH', buf, info.header_offset + 26)
                start = info.header_offset + 30 + n + extra
                image = buf[start:start + info.file_size]
                if image != pack.read(info) or image[:4] != b'RIFF' or image[8:12] != b'WEBP':
                    raise ValueError(f'Invalid photo range for {key}')
                images[key] = [archive.name, start, info.file_size]
    if images.keys() != names:
        raise ValueError(f'Catalog and photos disagree on {images.keys() ^ names}')
    (DIST / 'photo-index.json').write_text(json.dumps(images, separators=(',', ':')) + '\n')
    template = (DIST / 'index.html').read_text(encoding='utf-8')
    (ROOT / 'index.html').write_text(template.replace('<head>', '<head>\n<base href="./dist/">', 1), encoding='utf-8')
    print(f'Verified {len(images)} photo ranges and built the Pages entry point')


if __name__ == '__main__':
    build()
