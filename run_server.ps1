# ==========================================================================
# POWERSHELL LIGHTWEIGHT LOCAL WEB SERVER
# No installations required. Runs a local HTTP server to test PWA capabilities.
# ==========================================================================

$port = 8080
$ipAddress = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.InterfaceAlias -notlike "*Loopback*" } | Select-Object -First 1).IPAddress

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
if ($ipAddress) {
    $listener.Prefixes.Add("http://$($ipAddress):$port/")
}

try {
    $listener.Start()
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "  Todo & Notes AI Web Server is running successfully!" -ForegroundColor Green
    Write-Host "==========================================================" -ForegroundColor Green
    Write-Host "1. Tren may tinh: Mo trinh duyet va truy cap:"
    Write-Host "   -> http://localhost:$port/" -ForegroundColor Cyan
    if ($ipAddress) {
        Write-Host "2. Tren dien thoai iPhone (cung mang Wi-Fi):"
        Write-Host "   -> http://$($ipAddress):$port/" -ForegroundColor Cyan
        Write-Host "   (Sau do, bam nut Share -> chon 'Add to Home Screen')"
    }
    Write-Host "=========================================================="
    Write-Host "Nhan Ctrl+C de dung server." -ForegroundColor Yellow
    
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $request = $context.Request
        $response = $context.Response
        
        $path = $request.Url.LocalPath
        if ($path -eq "/") { $path = "/index.html" }
        
        # Clean query parameters or hash from path for file resolving
        if ($path.Contains("?")) { $path = $path.Split("?")[0] }
        if ($path.Contains("#")) { $path = $path.Split("#")[0] }
        
        $filePath = Join-Path $PSScriptRoot $path
        
        if (Test-Path $filePath -PathType Leaf) {
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            
            # Content-type detection
            $ext = [System.IO.Path]::GetExtension($filePath).ToLower()
            $contentType = "text/plain; charset=utf-8"
            if ($ext -eq ".html") { $contentType = "text/html; charset=utf-8" }
            elseif ($ext -eq ".css") { $contentType = "text/css; charset=utf-8" }
            elseif ($ext -eq ".js") { $contentType = "text/javascript; charset=utf-8" }
            elseif ($ext -eq ".json") { $contentType = "application/json; charset=utf-8" }
            elseif ($ext -eq ".svg") { $contentType = "image/svg+xml" }
            
            $response.ContentType = $contentType
            $response.ContentLength64 = $bytes.Length
            $response.OutputStream.Write($bytes, 0, $bytes.Length)
        } else {
            $response.StatusCode = 404
            $errBytes = [System.Text.Encoding]::UTF8.GetBytes("File not found: $path")
            $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
        }
        $response.Close()
    }
}
catch {
    Write-Host "Loi khi khoi dong server: $_" -ForegroundColor Red
}
finally {
    $listener.Stop()
    $listener.Close()
}
