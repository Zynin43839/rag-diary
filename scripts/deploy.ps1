<#
.SYNOPSIS
    Deploy one or all of the project's sites, refusing to run from the wrong branch.

.DESCRIPTION
    Git -> Vercel automatic deploys stopped on 29 Nov 2026 (every project's newest
    deployment was eight hours old while the repository had newer commits). Until the
    GitHub integration is reconnected, every push needs this script.

    The branch check exists because a deploy was once run from a feature branch, which
    put unfinished work on production for two minutes.

.EXAMPLE
    .\scripts\deploy.ps1 -Target all
    .\scripts\deploy.ps1 -Target app
    .\scripts\deploy.ps1 -Target blueprint -DryRun
#>
[CmdletBinding()]
param(
    [ValidateSet('app', 'api', 'blueprint', 'space', 'signal', 'all')]
    [string]$Target = 'all',
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$projects = @{
    # app and api are deliberately not deployable from here: both Vercel projects set a
    # Root Directory (frontend/ and server/), so `vercel --prod` from the subfolder makes
    # Vercel look for frontend/frontend and fail with "The specified Root Directory does
    # not exist". Deploy those two by pushing to main.
    blueprint = @{ Path = 'C:\Users\TEEREDCOM\Desktop\Learning\Code-along\oranut-blueprint';  Name = 'oranut-blueprint' }
    space     = @{ Path = 'C:\Users\TEEREDCOM\Desktop\Learning\Boostcamp\dao-space';          Name = 'dao-space' }
    signal    = @{ Path = 'C:\Users\TEEREDCOM\Desktop\Learning\Code-along\oranut-signal';      Name = 'oranut-signal' }
    app       = @{ Path = ''; Name = 'rag-diary-app' }
    api       = @{ Path = ''; Name = 'rag-diary-api' }
}

$targets = if ($Target -eq 'all') { $projects.Keys } else { @($Target) }

foreach ($key in $targets) {
    $project = $projects[$key]
    Write-Host ""
    Write-Host "== $key ($($project.Name)) =="

    if (-not $project.Path) {
        Write-Host "  SKIP: this project deploys from a Root Directory; push to main instead."
        continue
    }

    if (-not (Test-Path $project.Path)) {
        Write-Host "  SKIP: folder not found: $($project.Path)"
        continue
    }

    Push-Location $project.Path
    try {
        $branch = (git rev-parse --abbrev-ref HEAD).Trim()
        # A CLI deploy ships the working tree, not a commit, so only tracked edits can
        # change what goes live. Untracked files (reports, screenshots) are reported but
        # do not block.
        $tracked = (git status --porcelain --untracked-files=no | Measure-Object).Count
        $untracked = (git status --porcelain | Measure-Object).Count - $tracked

        Write-Host "  branch: $branch   tracked edits: $tracked   untracked: $untracked"

        if ($branch -ne 'main') {
            Write-Host "  REFUSED: production deploys only from main (this is on '$branch')."
            continue
        }

        if ($tracked -gt 0) {
            Write-Host "  REFUSED: commit or stash the tracked edits first."
            continue
        }

        if ($DryRun) {
            Write-Host "  would run: npx vercel --prod --yes"
            continue
        }

        $output = npx --yes vercel@latest --prod --yes 2>&1
        $ready = $output | Select-String -Pattern 'Production URL|ready\. Production'
        if ($ready) {
            Write-Host "  deployed: $($ready.Line.Trim())"
        } else {
            Write-Host "  CHECK THE OUTPUT: no production URL found"
            $output | Select-Object -Last 5
        }
    } finally {
        Pop-Location
    }
}
