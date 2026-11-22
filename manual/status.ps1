$key  = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$name = 'DeepSeek Harness'
$value = (Get-ItemProperty -Path $key -Name $name -ErrorAction SilentlyContinue).$name

if ($value) {
  Write-Host '状态：已启用'
  Write-Host "注册表项：$key\$name"
  Write-Host "值：$value"
  if ($value -like '*launch.vbs*') {
    $vbs = ($value -replace '^wscript\.exe\s+"', '') -replace '"$', ''
    if (Test-Path -LiteralPath $vbs) { Write-Host "延迟脚本：$vbs（存在）" } else { Write-Host "延迟脚本：$vbs（缺失）" }
  }
} else {
  Write-Host '状态：未启用'
}

$task = schtasks /Query /TN 'DeepSeek Harness' /FO LIST 2>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host ''
  Write-Host '注意：还存在同名计划任务，可能重复启动：'
  $task
}
