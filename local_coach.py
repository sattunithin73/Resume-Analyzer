"""Run the private CPU model alongside the development server on Windows."""
import os
from pathlib import Path
import secrets
import subprocess
import sys
import time

import httpx

ROOT = Path(__file__).resolve().parent
COACH = ROOT / 'venv' / 'coach'
TOKEN = COACH / 'token'
URL = 'http://127.0.0.1:8031/v1'


def start():
    exe = COACH / 'runtime' / 'llama-server.exe'
    model = COACH / 'coach.gguf'
    if not (exe.exists() and model.exists()):
        raise SystemExit('Run .\\setup-coach.ps1 first to install the local model.')
    if not TOKEN.exists():
        with TOKEN.open('x', encoding='ascii') as token:
            token.write(secrets.token_hex(32))
    args = [str(exe), '--model', str(model), '--host', '127.0.0.1', '--port', '8031',
            '--alias', 'resume-coach', '--api-key-file', str(TOKEN),
            '--no-webui', '--no-slots', '--parallel', '1', '--ctx-size', '4096',
            '--threads', '4', '--threads-batch', '6', '--batch-size', '256',
            '--ubatch-size', '128', '--log-disable']
    process = subprocess.Popen(args, creationflags=subprocess.CREATE_NO_WINDOW)
    try:
        with httpx.Client(trust_env=False, timeout=2) as client:
            for _ in range(120):
                if process.poll() is not None:
                    raise RuntimeError('The model stopped. Check available memory and port 8031.')
                try:
                    response = client.get(URL + '/models', headers={
                        'Authorization': 'Bearer ' + TOKEN.read_text().strip()})
                    if response.is_success and any(m['id'] == 'resume-coach' for m in response.json()['data']):
                        print('Qwen local API ready on port 8031.', flush=True)
                        return process
                except httpx.TransportError:
                    pass
                time.sleep(1)
        raise RuntimeError('The coach did not finish loading.')
    except BaseException:
        process.terminate()
        process.wait()
        raise


if __name__ == '__main__':
    server = start()
    try:
        if '--model-only' in sys.argv:
            sys.exit(server.wait())
        os.environ['DJANGO_SETTINGS_MODULE'] = 'core.local'
        sys.exit(subprocess.call([sys.executable, 'manage.py', 'runserver', '127.0.0.1:8030',
                                  '--noreload'], cwd=ROOT))
    finally:
        server.terminate()
        server.wait()
