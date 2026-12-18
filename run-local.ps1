$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:DJANGO_SETTINGS_MODULE = 'core.local'
& .\venv\Scripts\python.exe manage.py migrate
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& .\venv\Scripts\python.exe local_coach.py
