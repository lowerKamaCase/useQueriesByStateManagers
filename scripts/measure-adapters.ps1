param(
  [string]$SourceRoot = 'D:\myapps\tables-backend\frontend\src\shared\lib'
)

$managers = @('zustand', 'effector', 'mobx', 'jotai', 'rxjs', 'reatom', 'xstate')
$total = 0

foreach ($manager in $managers) {
  $prefix = $manager.Substring(0, 1).ToUpper() + $manager.Substring(1)
  $resourcePath = Join-Path $SourceRoot "$manager/use${prefix}Resource.ts"
  $actionPath = Join-Path $SourceRoot "$manager/use${prefix}Action.ts"
  $resourceLines = (Get-Content -LiteralPath $resourcePath).Count
  $actionLines = (Get-Content -LiteralPath $actionPath).Count
  $total += $resourceLines + $actionLines
  [pscustomobject]@{
    Manager = $manager
    Resource = $resourceLines
    Action = $actionLines
    Total = $resourceLines + $actionLines
  }
}

Write-Output "Total: $total lines"
