# Φτιάχνει τυχαίο μυστικό, το γράφει στο .env (δίπλα σε αυτό το αρχείο) και το αντιγράφει στο πρόχειρο,
# για να το επικολλήσεις στη Vercel ως MORE_IMPORT_SECRET. Εκτέλεση:
#   powershell -ExecutionPolicy Bypass -File new-secret.ps1

$ErrorActionPreference = 'Stop'
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$secret = ([Convert]::ToBase64String($bytes)) -replace '[+/=]', ''

$env = Join-Path $PSScriptRoot '.env'
"SITE_URL=https://cinema-skg.vercel.app`r`nMORE_IMPORT_SECRET=$secret" | Set-Content -Path $env -Encoding ascii
Set-Clipboard -Value $secret

Write-Host 'OK: το .env γράφτηκε και το μυστικό είναι στο πρόχειρο (Ctrl+V).'
Write-Host 'Επικόλλησέ το στη Vercel: Settings -> Environment Variables -> MORE_IMPORT_SECRET (Production + Preview).'
