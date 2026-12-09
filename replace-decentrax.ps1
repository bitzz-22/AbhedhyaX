[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$Root = $PSScriptRoot
)

$ErrorActionPreference = 'Stop'
$oldName = 'DecentraX'
$newName = 'AbhedyaX'

# These folders contain generated/binary data and should not be rewritten.
$excludedDirectories = @(
    '.git',
    'node_modules',
    'dist',
    'chain-data'
)

$excludedFiles = @(
    'auth.sqlite',
    'auth.sqlite-shm',
    'auth.sqlite-wal',
    'wallet.key',
    (Split-Path -Leaf $PSCommandPath)
)

function Test-IsExcludedPath {
    param([string]$Path)

    # Use a .NET Framework-compatible relative path calculation for Windows PowerShell 5.1.
    $relativePath = $Path.Substring($Root.Length).TrimStart([char]92, [char]47)
    $segments = $relativePath -split '[\\/]'
    foreach ($segment in $segments) {
        if ($excludedDirectories -contains $segment) {
            return $true
        }
    }
    return $false
}

function Test-IsTextFile {
    param([string]$Path)

    $bytes = [System.IO.File]::ReadAllBytes($Path)
    if ($bytes.Length -eq 0) { return $true }

    # Treat a file as binary when it contains a NUL byte.
    return ($bytes -notcontains 0)
}

$files = Get-ChildItem -LiteralPath $Root -Recurse -File -Force |
    Where-Object {
        -not (Test-IsExcludedPath $_.FullName) -and
        $excludedFiles -notcontains $_.Name
    }

foreach ($file in $files) {
    if (-not (Test-IsTextFile $file.FullName)) {
        continue
    }

    try {
        $content = [System.IO.File]::ReadAllText($file.FullName)
    } catch {
        Write-Warning "Skipped unreadable or locked file: $($file.FullName)"
        continue
    }
    $updatedContent = [regex]::Replace(
        $content,
        [regex]::Escape($oldName),
        $newName,
        [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
    )

    if ($updatedContent -cne $content) {
        if ($PSCmdlet.ShouldProcess($file.FullName, "Replace $oldName with $newName")) {
            [System.IO.File]::WriteAllText($file.FullName, $updatedContent)
            Write-Host "Updated content: $($file.FullName)"
        }
    }
}

# Rename files and directories from deepest to shallowest so nested paths remain valid.
$itemsToRename = Get-ChildItem -LiteralPath $Root -Recurse -Force |
    Where-Object {
        $_.FullName -ne $Root -and
        -not (Test-IsExcludedPath $_.FullName) -and
        $excludedFiles -notcontains $_.Name -and
        $_.Name -match $oldName
    } |
    Sort-Object { $_.FullName.Length } -Descending

foreach ($item in $itemsToRename) {
    $newItemName = [regex]::Replace(
        $item.Name,
        [regex]::Escape($oldName),
        $newName,
        [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
    )

    if ($newItemName -ne $item.Name) {
        if ($PSCmdlet.ShouldProcess($item.FullName, "Rename to $newItemName")) {
            Rename-Item -LiteralPath $item.FullName -NewName $newItemName
            Write-Host "Renamed: $($item.FullName) -> $newItemName"
        }
    }
}

Write-Host "DecentraX replacement complete."
