$ErrorActionPreference = "Stop"

$backendDir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $backendDir ".env"

if (-not (Test-Path $envFile)) {
  Write-Host "backend\.env not found. Generating it from Neon project misty-union-19314341..."
  & (Join-Path $PSScriptRoot "setup-neon-env.ps1")
}

Get-Content $envFile | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith("#")) {
    $parts = $line.Split("=", 2)
    if ($parts.Length -eq 2) {
      [System.Environment]::SetEnvironmentVariable($parts[0].Trim(), $parts[1].Trim(), "Process")
    }
  }
}

Push-Location $backendDir
try {
  mvn spring-boot:run
} finally {
  Pop-Location
}
