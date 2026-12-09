# Δημιουργεί (ή ενημερώνει) την προγραμματισμένη εργασία των Windows "Cinema SKG more-sync":
# τρέχει το more-sync.mjs κάθε μέρα στις 17:30 και 23:00 (όταν το laptop είναι συνήθως ανοιχτό).
# Αν εκείνη την ώρα ήταν κλειστό ή σε αναστολή, τρέχει μόλις ανοίξει. Εκτέλεση (μία φορά), από αυτόν τον φάκελο:
#   powershell -ExecutionPolicy Bypass -File install-task.ps1

$ErrorActionPreference = 'Stop'
$folder = $PSScriptRoot
$node = (Get-Command node).Source

$action = New-ScheduledTaskAction -Execute $node -Argument '"more-sync.mjs"' -WorkingDirectory $folder
$triggers = @(
  (New-ScheduledTaskTrigger -Daily -At 17:30),
  (New-ScheduledTaskTrigger -Daily -At 23:00)
)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName 'Cinema SKG more-sync' -Action $action -Trigger $triggers -Settings $settings `
  -Description 'Πρόγραμμα more.com -> Cinema SKG' -Force | Out-Null

Write-Host 'OK: η εργασία "Cinema SKG more-sync" τρέχει κάθε μέρα 17:30 και 23:00.'
Write-Host 'Δοκιμή τώρα:   Start-ScheduledTask -TaskName "Cinema SKG more-sync"'
Write-Host 'Αφαίρεση:      Unregister-ScheduledTask -TaskName "Cinema SKG more-sync"'
