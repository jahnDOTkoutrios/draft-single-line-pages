"""Publish selected exports, or follow the Overprints queue through the final film."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
import time

from archive_media import public_copy
from pack_scenes import MACHINES

REPO = 'jahnDOTkoutrios/draft-single-line-pages'


def gh(*args):
    return subprocess.check_output(
        ['gh', *args], text=True, timeout=1800,
        env={**os.environ, 'GODEBUG': 'http2client=0', 'GH_PROMPT_DISABLED': '1'})


def remote_assets(tag):
    release = json.loads(gh('api', f'repos/{REPO}/releases/tags/{tag}'))
    assets = gh('api', '--paginate', '--slurp',
                f"repos/{REPO}/releases/{release['id']}/assets?per_page=100")
    return {a['name']: a for page in json.loads(assets) for a in page}


def matches(asset, size, digest):
    return (asset and asset['state'] == 'uploaded' and asset['size'] == size
            and asset.get('digest') == digest)


def queue_files(root):
    for machine in MACHINES:
        for shot in range(1, 17):
            yield root / '4K stills' / machine / f'{machine}-Shot-{shot:02}.png'
    # The renderer decodes and counts every frame before this atomic rename.
    for machine in MACHINES:
        yield root / 'Videos' / f'{machine}.mp4'


def prepare(src, queued):
    if src.resolve() != src or not src.is_file() or src.stat().st_size == 0:
        raise ValueError(f'Expected a regular, nonempty file: {src.name}')
    if queued and src.suffix == '.png':
        from PIL import Image
        with Image.open(src) as image:
            if image.size != (3840, 2160):
                raise ValueError(f'Expected 4K: {src.name}')
            image.verify()
    if src.suffix == '.mp4':
        import imageio_ffmpeg
        frames, _ = imageio_ffmpeg.count_frames_and_secs(str(src))
        if queued:
            timing = src.parents[1] / 'Shot previews' / (src.stem + '.json')
            expected = json.loads(timing.read_text())['16'][1]
        if frames < 1 or (queued and frames != expected):
            raise ValueError(f'Unexpected frame count: {frames}')
    return public_copy(src)


def sync(tag, files, done, queued):
    pending = [f for f in files if f not in done and (not queued or f.exists())]
    if not pending:
        return
    remote = remote_assets(tag)
    for src in pending:
        data = prepare(src, queued)
        digest = 'sha256:' + hashlib.sha256(data).hexdigest()
        size = len(data)
        if src.name in remote:
            if not matches(remote[src.name], size, digest):
                raise ValueError(f'{src.name} differs on GitHub. Create a new edition.')
        else:
            with tempfile.TemporaryDirectory() as tmp:
                staged = Path(tmp) / src.name
                staged.write_bytes(data)
                gh('release', 'upload', tag, '--repo', REPO, str(staged))
            remote = remote_assets(tag)
            if not matches(remote.get(src.name), size, digest):
                raise ValueError(f'Upload verification failed: {src.name}')
        done.add(src)
        print(f'Verified {len(done)}/{len(files)}  {src.name}  {digest}', flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tag', help='Existing GitHub release tag')
    parser.add_argument('files', nargs='*', type=Path)
    parser.add_argument('--queue', type=Path, help='Overprints output folder')
    parser.add_argument('--watch', action='store_true', help='Wait for all 102 queue outputs')
    args = parser.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', args.tag):
        parser.error('Use a simple versioned release tag')
    if bool(args.files) == bool(args.queue) or (args.watch and not args.queue):
        parser.error('Select files or use --queue. Only --queue supports --watch.')
    if args.queue:
        root = args.queue.resolve(strict=True)
        if not (root / 'Draft-sequence.json').is_file():
            parser.error('Expected an Overprints export folder')
        files = list(queue_files(root))
    else:
        files = [p.parent.resolve() / p.name for p in args.files]
        if len(set(p.name for p in files)) != len(files):
            parser.error('Use unique filenames')
        for p in files:
            if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*\.(blend|glb|mp4|png|json)', p.name):
                parser.error(f'Unsupported export name: {p.name}')
    if args.watch:
        import fcntl
        lock = (root / '.archive.lock').open('a')
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            print('Archive watcher already active')
            return
    done = set()
    while len(done) < len(files):
        try:
            sync(args.tag, files, done, bool(args.queue))
        except (subprocess.CalledProcessError, subprocess.TimeoutExpired) as error:
            if not args.watch:
                raise
            print(f'Retrying in 60 seconds. {error}', flush=True)
        if not args.watch or len(done) == len(files):
            break
        time.sleep(60)


if __name__ == '__main__':
    main()
