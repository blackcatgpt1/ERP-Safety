$ErrorActionPreference = "Stop"

Set-Location -LiteralPath $PSScriptRoot

Write-Host "Stopping old Catalyst processes..." -ForegroundColor Yellow

Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" |
Where-Object {
    $_.CommandLine -like "*zcatalyst-cli*" -and
    $_.CommandLine -like "*$PSScriptRoot*"
} |
ForEach-Object {
    Write-Host "Stopping PID: $($_.ProcessId)"
    Stop-Process -Id $_.ProcessId -Force
}

Start-Sleep -Seconds 2

if (Test-Path ".\.build") {
    Write-Host "Cleaning build cache..." -ForegroundColor Yellow
    Remove-Item -LiteralPath ".\.build" -Recurse -Force
}

if (Test-Path ".\.build") {
    throw "Unable to remove .build directory"
}

Write-Host "Starting Safety ERP Backend..." -ForegroundColor Green

catalyst serve --only functions
