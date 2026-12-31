# Valida que cada recurso referenciado por el código exista con mayúsculas exactas.
$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz

$script:dirs = @{}
function Test-Asset {
  param([string]$Ruta)
  if (-not (Test-Path -LiteralPath $Ruta)) { return $false }
  $dir = Split-Path -Parent $Ruta
  $nombre = Split-Path -Leaf $Ruta
  if (-not $script:dirs.ContainsKey($dir)) {
    $script:dirs[$dir] = @(Get-ChildItem -LiteralPath $dir -Force | ForEach-Object { $_.Name })
  }
  foreach ($real in $script:dirs[$dir]) {
    if ($real -ceq $nombre) { return $true }
  }
  return $false
}

$fallo = 0

# 1) Scripts referenciados en frogger/index.html (case-sensitive)
$html = Get-Content 'frogger/index.html' -Raw
foreach ($m in [regex]::Matches($html, 'src="([^"]+)"')) {
  $src = $m.Groups[1].Value
  if ($src -like 'http*') { continue }
  if (-not (Test-Asset (Join-Path 'frogger' $src))) {
    Write-Host "ERROR: falta frogger/$src"
    $fallo = 1
  }
}

# 2) Sprites declarados en SPRITE_NAMES (images/*.png)
$sprites = Get-Content 'frogger/sprites.js' -Raw
$mSprites = [regex]::Match($sprites, 'SPRITE_NAMES = \[([\s\S]*?)\]')
foreach ($m in [regex]::Matches($mSprites.Groups[1].Value, "'([^']+)'")) {
  $name = $m.Groups[1].Value
  if (-not (Test-Asset "images/$name.png")) {
    Write-Host "ERROR: falta images/$name.png"
    $fallo = 1
  }
}

# 3) Música y efectos declarados en MUSIC_NAMES/SOUND_NAMES (music/*.mp3)
$audio = Get-Content 'frogger/audio.js' -Raw
foreach ($m in [regex]::Matches($audio, "const (?:MUSIC_NAMES|SOUND_NAMES) = \[([^\]]*)\]")) {
  foreach ($n in [regex]::Matches($m.Groups[1].Value, "'([^']+)'")) {
    $name = $n.Groups[1].Value
    if (-not (Test-Asset "music/$name.mp3")) {
      Write-Host "ERROR: falta music/$name.mp3"
      $fallo = 1
    }
  }
}

if ($fallo -eq 0) { Write-Host 'check-assets: OK' }
exit $fallo