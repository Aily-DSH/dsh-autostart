$ErrorActionPreference = 'Stop'
$key  = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$name = 'DeepSeek Harness'

$value = (Get-ItemProperty -Path $key -Name $name -ErrorAction SilentlyContinue).$name
if ($value) {
  Remove-ItemProperty -Path $key -Name $name
  Write-Host "已取消开机自启（原来：$value）"
} else {
  Write-Host '本来就没有设置'
}

$here = $PSScriptRoot
if (-not $here) { $here = (Get-Location).Path }
$vbs = Join-Path $here 'launch.vbs'
if (Test-Path -LiteralPath $vbs) {
  Remove-Item -LiteralPath $vbs -Force
  Write-Host '已删除 launch.vbs'
}
