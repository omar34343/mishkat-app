# Mishkat Al-Huda: checks GitHub every minute and pulls new changes.
# While "npx expo start" is running, Expo Go then refreshes the app on the phone by itself.
$repo = Split-Path -Parent $PSScriptRoot
Write-Host "Auto-update is on. Checking GitHub every 60 seconds. Keep this window open."
while ($true) {
  try {
    # npm may rewrite the lock file locally; drop that so the pull never conflicts
    git -C $repo checkout -- package-lock.json 2>$null
    $before = git -C $repo rev-parse HEAD
    git -C $repo pull --quiet --ff-only
    $after = git -C $repo rev-parse HEAD
    if ($before -ne $after) {
      Write-Host "$(Get-Date -Format 'HH:mm') new version downloaded"
      $changed = git -C $repo diff --name-only $before $after
      if ($changed -match 'package(-lock)?\.json|app\.json|assets/') {
        Write-Host "Libraries or app settings changed: close the other window and double-click start.bat again."
      }
    }
  } catch { }
  Start-Sleep -Seconds 60
}
