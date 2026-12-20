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
        self.assertEqual(len(set(files)), 102)
        self.assertEqual(files[96:], [Path('source/Videos') / (name+'.mp4') for name in archive.MACHINES])
        self.assertTrue(all('4K stills' in p.parts and p.suffix == '.png' for p in files[:96]))

    def test_film_length_matches_each_sequence(self):
        with tempfile.TemporaryDirectory() as work:
            root = Path(work).resolve()
            (root/'Videos').mkdir()
            (root/'Shot previews').mkdir()
            for name, end in zip(archive.MACHINES, [977, 977, 977, 978, 977, 982]):
                (root/'Shot previews'/(name+'.json')).write_text(json.dumps({'16': [888, end, end]}))
                film = root/'Videos'/(name+'.mp4')
                film.write_bytes(b'film')
                with patch('imageio_ffmpeg.count_frames_and_secs', return_value=(end, end/24)) as count:
                    self.assertEqual(archive.prepare(film, True), b'film')
                    count.return_value = (end-1, (end-1)/24)
                    with self.assertRaises(ValueError):
                        archive.prepare(film, True)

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
