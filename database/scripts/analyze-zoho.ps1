$ErrorActionPreference = "Stop"

$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

$source = Join-Path $root "database\imports\zoho_crm\extracted"
$output = Join-Path $root "database\logs"

New-Item -ItemType Directory -Force -Path $output | Out-Null

if (-not (Test-Path $source)) {
    throw "Zoho import directory not found: $source"
}

Add-Type -AssemblyName Microsoft.VisualBasic

$files = Get-ChildItem -Path $source -Recurse -Filter "*.csv" -File

$results = foreach ($file in $files) {

    $parser = $null
    $headers = @()
    $rowCount = 0
    $invalidRows = 0
    $status = "OK"

    try {
        $parser = New-Object Microsoft.VisualBasic.FileIO.TextFieldParser(
            $file.FullName,
            [System.Text.Encoding]::UTF8,
            $true
        )

        $parser.TextFieldType = "Delimited"
        $parser.SetDelimiters(",")
        $parser.HasFieldsEnclosedInQuotes = $true
        $parser.TrimWhiteSpace = $false

        if (-not $parser.EndOfData) {
            $headers = @($parser.ReadFields())
        }

        while (-not $parser.EndOfData) {
            $before = $parser.LineNumber

            try {
                $row = $parser.ReadFields()
                $rowCount++

                if ($row.Count -ne $headers.Count) {
                    $invalidRows++
                }
            }
            catch [Microsoft.VisualBasic.FileIO.MalformedLineException] {
                $invalidRows++

                if ($parser.LineNumber -eq $before) {
                    $status = "PARSE_ERROR"
                    break
                }
            }
        }

        if ($headers.Count -eq 0) {
            $status = "EMPTY_FILE"
        }
        elseif ($status -eq "OK" -and $invalidRows -gt 0) {
            $status = "CHECK_ROWS"
        }
    }
    catch {
        $status = "READ_ERROR"
    }
    finally {
        if ($null -ne $parser) {
            $parser.Close()
        }
    }

    [PSCustomObject]@{
        FileName    = $file.Name
        SizeBytes   = $file.Length
        SizeKB      = [math]::Round($file.Length / 1KB, 2)
        TotalRows   = $rowCount
        TotalFields = $headers.Count
        InvalidRows = $invalidRows
        Status      = $status
        Headers     = ($headers -join " | ")
    }
}

$results = @($results | Sort-Object FileName)

$results | Export-Csv `
    -Path (Join-Path $output "zoho-analysis.csv") `
    -NoTypeInformation `
    -Encoding UTF8

ConvertTo-Json -InputObject $results -Depth 10 |
    Set-Content `
        -Path (Join-Path $output "zoho-analysis.json") `
        -Encoding UTF8

Write-Host ""
Write-Host "====================================" -ForegroundColor Cyan
Write-Host " ZOHO CRM DATABASE ANALYSIS" -ForegroundColor Cyan
Write-Host "====================================" -ForegroundColor Cyan

$results |
    Select-Object FileName, TotalRows, TotalFields, InvalidRows, Status |
    Format-Table -AutoSize

Write-Host "Total CSV files: $($files.Count)"
Write-Host "Analysis completed." -ForegroundColor Green
Write-Host "Report directory: $output"