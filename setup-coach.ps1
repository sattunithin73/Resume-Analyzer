$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$root = Join-Path $PSScriptRoot 'venv\coach'
New-Item -ItemType Directory -Force $root | Out-Null
function Get-CoachAsset($url, $file, $sha) {
    $target = Join-Path $root $file
    if (!(Test-Path -LiteralPath $target)) {
        curl.exe -fLsS --retry 2 --connect-timeout 20 --max-time 1200 -o "$target.part" $url
        if ($LASTEXITCODE -ne 0) { throw "Download failed for $file" }
        if ((Get-FileHash -LiteralPath "$target.part").Hash -ne $sha) { throw "Bad download for $file" }
        Move-Item -LiteralPath "$target.part" -Destination $target
    } elseif ((Get-FileHash -LiteralPath $target).Hash -ne $sha) { throw "Check existing $file" }
}
Get-CoachAsset 'https://github.com/ggml-org/llama.cpp/releases/download/b13435/llama-b13435-bin-win-cpu-x64.zip' 'llama.zip' '370cb8d2d0c1735a5fb83eec6d4a6916f39566b9fbb864baee9f0d409b47189c'
Expand-Archive -LiteralPath "$root\llama.zip" -DestinationPath "$root\runtime" -Force
Get-CoachAsset 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf' 'coach.gguf' '6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e'
Write-Output 'Verified both downloads.'
