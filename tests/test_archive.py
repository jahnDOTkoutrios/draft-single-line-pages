"""Offline checks for the public archive. Run with python3 -B tests/test_archive.py."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
import archive_exports as archive
from archive_media import clean_png


class ArchiveTests(unittest.TestCase):
    def test_queue_is_finite_and_skips_intermediate_frames(self):
        files = list(archive.queue_files(Path('source')))
        self.assertEqual(len(set(files)), 97)
        self.assertEqual(files[-1], Path('source/Videos/01-Pen-Plotter.mp4'))
        self.assertTrue(all('4K stills' in p.parts and p.suffix == '.png' for p in files[:-1]))

    def test_no_local_paths_in_public_png(self):
        from PIL import Image, PngImagePlugin
        from io import BytesIO
        meta = PngImagePlugin.PngInfo()
        meta.add_text('File', '/Users/example/private.blend')
        buf = BytesIO()
        pixels = Image.new('RGB', (3, 5), (42, 59, 255))
        pixels.save(buf, 'PNG', pnginfo=meta)
        result = clean_png(buf.getvalue())
        self.assertNotIn(b'/Users/', result)
        self.assertEqual(Image.open(BytesIO(result)).tobytes(), pixels.tobytes())
        with self.assertRaises(ValueError):
            clean_png(result[:-2])

    def test_refuse_collisions_and_verify_remote_digest(self):
        with tempfile.TemporaryDirectory() as work:
            f = Path(work).resolve() / 'shot.json'
            f.write_bytes(b'{}')
            match = dict(state='uploaded', size=2, digest='sha256:' + hashlib.sha256(b'{}').hexdigest())
            existing = {f.name: match}
            with patch.object(archive, 'gh') as upload, patch.object(
                    archive, 'remote_assets', side_effect=[{}, existing, existing, existing]):
                done = set()
                archive.sync('test', [f], done, False)
                self.assertEqual(done, {f})
                archive.sync('test', [f], set(), False)
                f.write_bytes(b'[]')
                with self.assertRaises(ValueError):
                    archive.sync('test', [f], set(), False)
                upload.assert_called_once()

    def test_catalog_matches_preview_and_release_names(self):
        folder = ROOT / 'archive'
        catalog = json.loads((folder / 'catalog.json').read_text())
        self.assertEqual([x['file'] for x in catalog['scenes']], [m+'.zip' for m in archive.MACHINES])
        for machine in archive.MACHINES:
            self.assertTrue((folder / 'previews' / (machine+'.jpg')).is_file())
        for entries in catalog.values():
            for asset in entries:
                self.assertTrue(asset['url'].startswith(f'https://github.com/{archive.REPO}/releases/download/'))
                self.assertTrue(asset['url'].endswith('/' + asset['file']))
                self.assertRegex(asset['sha256'], r'^[0-9a-f]{64}$')


if __name__ == '__main__':
    unittest.main()
