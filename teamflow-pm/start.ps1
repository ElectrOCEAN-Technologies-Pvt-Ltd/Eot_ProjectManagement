param(
  [int]$Port = 8090
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $Root "data"
$DbFile = Join-Path $DataDir "teamflow-db.json"
$BackupFile = Join-Path $DataDir "teamflow-db.bak.json"

if (-not (Test-Path $DataDir)) {
  New-Item -ItemType Directory -Path $DataDir -Force | Out-Null
}

$Listener = New-Object System.Net.HttpListener
$Prefix = "http://localhost:$Port/"
$Listener.Prefixes.Add($Prefix)
$Listener.Start()

Write-Host "TeamFlow PM server running at $Prefix"
Write-Host "Database file: $DbFile"
Write-Host "Press Ctrl+C to stop."

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png"  = "image/png"
  ".svg"  = "image/svg+xml"
}

function Send-Json($Context, [int]$StatusCode, [string]$JsonString) {
  $Context.Response.StatusCode = $StatusCode
  $Context.Response.ContentType = "application/json; charset=utf-8"
  $Context.Response.Headers.Add("Cache-Control", "no-store")
  $Bytes = [System.Text.Encoding]::UTF8.GetBytes($JsonString)
  $Context.Response.ContentLength64 = $Bytes.Length
  $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Method = $Context.Request.HttpMethod.ToUpperInvariant()
    $RawPath = $Context.Request.Url.AbsolutePath

    # Database API Endpoints
    if ($RawPath -eq "/api/health" -and $Method -eq "GET") {
      $Payload = @{
        ok     = $true
        engine = "TeamFlow DiskDB"
        dbFile = $DbFile
      } | ConvertTo-Json -Compress
      Send-Json $Context 200 $Payload
      $Context.Response.Close()
      continue
    }

    if ($RawPath -eq "/api/state" -and $Method -eq "GET") {
      if (Test-Path $DbFile -PathType Leaf) {
        $JsonContent = [System.IO.File]::ReadAllText($DbFile, [System.Text.Encoding]::UTF8)
        Send-Json $Context 200 $JsonContent
      } else {
        Send-Json $Context 200 '{"empty":true}'
      }
      $Context.Response.Close()
      continue
    }

    if ($RawPath -eq "/api/state" -and $Method -eq "POST") {
      try {
        $Reader = New-Object System.IO.StreamReader($Context.Request.InputStream, [System.Text.Encoding]::UTF8)
        $Body = $Reader.ReadToEnd()
        $Reader.Close()

        # Validate JSON before saving
        $null = $Body | ConvertFrom-Json

        if (Test-Path $DbFile -PathType Leaf) {
          [System.IO.File]::Copy($DbFile, $BackupFile, $true)
        }
        [System.IO.File]::WriteAllText($DbFile, $Body, [System.Text.Encoding]::UTF8)

        $Resp = @{
          ok      = $true
          savedAt = (Get-Date).ToString("o")
        } | ConvertTo-Json -Compress
        Send-Json $Context 200 $Resp
      } catch {
        $ErrResp = @{
          ok    = $false
          error = $_.Exception.Message
        } | ConvertTo-Json -Compress
        Send-Json $Context 400 $ErrResp
      }
      $Context.Response.Close()
      continue
    }

    # Static File Serving
    $RelPath = $RawPath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($RelPath)) { $RelPath = "index.html" }
    $FilePath = Join-Path $Root $RelPath

    if (Test-Path $FilePath -PathType Leaf) {
      $Ext = [System.IO.Path]::GetExtension($FilePath).ToLowerInvariant()
      $Context.Response.ContentType = if ($MimeTypes.ContainsKey($Ext)) { $MimeTypes[$Ext] } else { "application/octet-stream" }
      $Bytes = [System.IO.File]::ReadAllBytes($FilePath)
      $Context.Response.ContentLength64 = $Bytes.Length
      $Context.Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    } else {
      $Context.Response.StatusCode = 404
      $Msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
      $Context.Response.OutputStream.Write($Msg, 0, $Msg.Length)
    }
    $Context.Response.Close()
  }
} finally {
  $Listener.Stop()
}
