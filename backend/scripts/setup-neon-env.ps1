$ErrorActionPreference = "Stop"

# Populates backend\.env from the linked Neon project (misty-union-19314341)
# without printing secrets to the console.
$backendDir = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $backendDir ".env"

$pooledRaw = (neon connection-string production --project-id misty-union-19314341 --pooled --ssl require).Trim()
$directRaw = (neon connection-string production --project-id misty-union-19314341 --ssl require).Trim()

$pooledUri = [System.Uri]$pooledRaw
$directUri = [System.Uri]$directRaw

$userInfo = $directUri.UserInfo.Split(':', 2)
$dbUser = [System.Uri]::UnescapeDataString($userInfo[0])
$dbPass = [System.Uri]::UnescapeDataString($userInfo[1])
$dbName = $directUri.AbsolutePath.TrimStart('/')

$pooledJdbc = "jdbc:postgresql://$($pooledUri.Host)/$dbName`?sslmode=require&prepareThreshold=0"
$directJdbc = "jdbc:postgresql://$($directUri.Host)/$dbName`?sslmode=require"

$bytes = New-Object byte[] 48
[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$jwtSecret = [Convert]::ToBase64String($bytes)

@(
  "DB_URL=$pooledJdbc"
  "DB_DIRECT_URL=$directJdbc"
  "DB_USER=$dbUser"
  "DB_PASSWORD=$dbPass"
  "JWT_SECRET=$jwtSecret"
  "JWT_EXPIRATION_MS=86400000"
  "CORS_ALLOWED_ORIGINS=http://localhost:4200"
) | Set-Content -Path $envFile -Encoding UTF8

Write-Host "Wrote $envFile from Neon project misty-union-19314341 (pooled runtime + direct Flyway URLs)."
