"""Publish prebuilt District files from public main. Install a pinned copy as a site-only user."""
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tarfile
import tempfile
from urllib.request import Request, urlopen

REPO = 'thutaxaung/power-bolt-engineering'
DOMAIN = 'powerboltengineering.com'
ROOT = Path('/var/www') / DOMAIN / 'deploy'
SHA = re.compile(r'[0-9a-f]{40}')
ASSET = re.compile(r'assets/[a-zA-Z0-9_-]+\.(?:png|webp|jpg|woff)')
CORE = {'index.html', 'district.js', 'site.css', 'assets/OFL.txt', '.nojekyll'}
MB = 1024 * 1024


def download(host, path, limit):
    url = 'https://' + host + path
    request = Request(url, headers={'User-Agent': 'District-static-publisher', 'Cache-Control': 'no-cache'})
    with urlopen(request, timeout=35) as response:
        if response.geturl() != url or response.status != 200:
            raise ValueError('Unexpected response from ' + host)
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError('Response too large')
        return data


def main_sha():
    ref = json.loads(download('api.github.com', '/repos/' + REPO + '/git/ref/heads/main', MB))
    head = ref['object']['sha']
    if not SHA.fullmatch(head) or ref['object']['type'] != 'commit':
        raise ValueError('Invalid revision')
    return head


def bundle(data, revision):
    """Read regular, explicitly allowed files only. Never extract or run the repository."""
    prefix = 'power-bolt-engineering-' + revision + '/'
    files = {}
    total = 0
    with tarfile.open(fileobj=io.BytesIO(data), mode='r|gz') as archive:
        for number, member in enumerate(archive):
            total += member.size
            if number > 2500 or total > 180 * MB or member.size < 0:
                raise ValueError('Archive limits exceeded')
            if not member.name.startswith(prefix) or member.isdir():
                continue
            name = member.name[len(prefix):]
            if name.startswith('website/'):
                name = name[len('website/'):]
                if name not in CORE and not ASSET.fullmatch(name):
                    continue
            elif name != 'assets-by-page.json':
                continue
            if not member.isfile() or member.size > 5 * MB or name in files:
                raise ValueError('Unexpected archive member ' + name)
            files[name] = archive.extractfile(member).read()
    assets = json.loads(files.pop('assets-by-page.json'))['district']
    if not isinstance(assets, list) or not assets or not all(ASSET.fullmatch(a) for a in assets):
        raise ValueError('Unexpected District assets')
    selected = {name: files[name] for name in CORE.union(assets)}
    if any(not body for key, body in selected.items() if key != '.nojekyll'):
        raise ValueError('Empty file in release')
    html = selected['index.html'].decode()
    refs = set(ASSET.findall(html + selected['site.css'].decode()))
    if not refs.issubset(selected) or 'assets/power-bolt.png' not in refs:
        raise ValueError('Missing local media')
    for marker in ['data-design="district"', 'class="capabilities"', 'class="solar-route"', 'id="contact"', '</html>']:
        if marker not in html:
            raise ValueError('Incomplete District page')
    for name in ['district.js', 'site.css']:
        version = hashlib.sha256(selected[name]).hexdigest()[:12]
        if '"' + name + '?v=' + version + '"' not in html:
            raise ValueError('Rebuild website before publishing ' + name)
    return selected


def check_origin(files):
    for name in ['index.html', 'district.js', 'site.css', 'assets/power-bolt.png']:
        path = '' if name == 'index.html' else name
        response = subprocess.check_output([
            '/usr/bin/curl', '-qfsS', '--noproxy', '*', '--max-time', '10',
            '--resolve', DOMAIN + ':443:127.0.0.1', 'https://' + DOMAIN + '/' + path
        ])
        if response != files[name]:
            raise RuntimeError('Origin mismatch for ' + name)


def point(root, target):
    temp = root / '.next'
    temp.unlink(missing_ok=True)
    temp.symlink_to(target)
    os.replace(temp, root / 'current')


def publish(root, revision, files, check):
    previous = os.readlink(root / 'current')
    destination = root / revision
    if previous == revision:
        return
    if not SHA.fullmatch(revision) or not (root / previous / 'index.html').is_file():
        raise ValueError('Expected a valid rollback release')
    if destination.exists():
        if destination.is_symlink() or any((destination / k).read_bytes() != b for k, b in files.items()):
            raise ValueError('Existing release mismatch')
    else:
        with tempfile.TemporaryDirectory(dir=root, prefix='.stage-') as temp:
            stage = Path(temp)
            (stage / 'assets').mkdir()
            for name, body in files.items():
                (stage / name).write_bytes(body)
            stage.chmod(0o755)
            stage.rename(destination)
    point(root, revision)
    try:
        check(files)
    except BaseException:
        point(root, previous)
        raise
    print('Published', revision, len(files), 'files', flush=True)
    # Keep the active and previous versions, plus one other recent release.
    older = sorted((d for d in root.iterdir() if SHA.fullmatch(d.name) and
                    d.name not in {revision, previous} and not d.is_symlink() and d.is_dir()),
                   key=lambda d: d.stat().st_mtime, reverse=True)
    for directory in older[1:]:
        shutil.rmtree(directory)


def run():
    os.umask(0o022)
    if not os.geteuid() or ROOT.resolve() != ROOT or ROOT.stat().st_uid != os.geteuid():
        raise PermissionError('Run under the dedicated site publisher account')
    revision = main_sha()
    if os.readlink(ROOT / 'current') == revision:
        return
    archive = download('codeload.github.com', '/' + REPO + '/tar.gz/' + revision, 64 * MB)
    files = bundle(archive, revision)
    if main_sha() != revision:
        raise RuntimeError('Branch advanced during staging, retry on next tick')
    publish(ROOT, revision, files, check_origin)


if __name__ == '__main__':
    run()
