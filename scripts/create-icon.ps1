Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$assetsDir = Join-Path $root "assets"
$iconPath = Join-Path $assetsDir "icon.ico"
$pngPath = Join-Path $assetsDir "icon-256.png"

New-Item -ItemType Directory -Force -Path $assetsDir | Out-Null

function New-RoundedRectanglePath {
  param(
    [float] $X,
    [float] $Y,
    [float] $Width,
    [float] $Height,
    [float] $Radius
  )

  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $diameter = $Radius * 2
  $path.AddArc($X, $Y, $diameter, $diameter, 180, 90)
  $path.AddArc($X + $Width - $diameter, $Y, $diameter, $diameter, 270, 90)
  $path.AddArc($X + $Width - $diameter, $Y + $Height - $diameter, $diameter, $diameter, 0, 90)
  $path.AddArc($X, $Y + $Height - $diameter, $diameter, $diameter, 90, 90)
  $path.CloseFigure()
  return $path
}

function New-IconBitmap {
  param([int] $Size)

  $bitmap = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $scale = $Size / 256.0
  $background = New-RoundedRectanglePath (12 * $scale) (12 * $scale) (232 * $scale) (232 * $scale) (48 * $scale)
  $shadow = New-RoundedRectanglePath (18 * $scale) (22 * $scale) (220 * $scale) (218 * $scale) (44 * $scale)

  $shadowBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(45, 0, 0, 0))
  $graphics.FillPath($shadowBrush, $shadow)

  $bgBrush = [System.Drawing.Drawing2D.LinearGradientBrush]::new(
    [System.Drawing.RectangleF]::new(12 * $scale, 12 * $scale, 232 * $scale, 232 * $scale),
    [System.Drawing.Color]::FromArgb(255, 17, 106, 104),
    [System.Drawing.Color]::FromArgb(255, 10, 79, 78),
    [System.Drawing.Drawing2D.LinearGradientMode]::ForwardDiagonal
  )
  $graphics.FillPath($bgBrush, $background)

  $accentBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 200, 111, 61))
  $accentPath = New-RoundedRectanglePath (34 * $scale) (34 * $scale) (54 * $scale) (188 * $scale) (22 * $scale)
  $graphics.FillPath($accentBrush, $accentPath)

  $panelBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(238, 255, 253, 248))
  $linePen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 255, 253, 248)), (10 * $scale)
  $linePen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $linePen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $thinPen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(190, 255, 253, 248)), (7 * $scale)
  $thinPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $thinPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

  $cardBack = New-RoundedRectanglePath (90 * $scale) (63 * $scale) (100 * $scale) (72 * $scale) (14 * $scale)
  $cardMid = New-RoundedRectanglePath (78 * $scale) (84 * $scale) (116 * $scale) (82 * $scale) (16 * $scale)
  $cardFront = New-RoundedRectanglePath (66 * $scale) (109 * $scale) (128 * $scale) (88 * $scale) (18 * $scale)
  $graphics.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(92, 255, 253, 248))), $cardBack)
  $graphics.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(142, 255, 253, 248))), $cardMid)
  $graphics.FillPath($panelBrush, $cardFront)

  $graphics.DrawLine($linePen, 93 * $scale, 154 * $scale, 116 * $scale, 133 * $scale)
  $graphics.DrawLine($linePen, 116 * $scale, 133 * $scale, 137 * $scale, 158 * $scale)
  $graphics.DrawLine($linePen, 137 * $scale, 158 * $scale, 167 * $scale, 124 * $scale)
  $graphics.FillEllipse($accentBrush, 148 * $scale, 127 * $scale, 17 * $scale, 17 * $scale)
  $graphics.DrawLine($thinPen, 96 * $scale, 176 * $scale, 163 * $scale, 176 * $scale)

  $graphics.Dispose()

  return $bitmap
}

function Convert-BitmapToIcoDibBytes {
  param([System.Drawing.Bitmap] $Bitmap)

  $width = $Bitmap.Width
  $height = $Bitmap.Height
  $xorStride = $width * 4
  $andStride = [Math]::Ceiling($width / 32.0) * 4
  $xorSize = $xorStride * $height
  $andSize = $andStride * $height

  $stream = New-Object System.IO.MemoryStream
  $writer = New-Object System.IO.BinaryWriter $stream

  $writer.Write([UInt32]40)
  $writer.Write([Int32]$width)
  $writer.Write([Int32]($height * 2))
  $writer.Write([UInt16]1)
  $writer.Write([UInt16]32)
  $writer.Write([UInt32]0)
  $writer.Write([UInt32]$xorSize)
  $writer.Write([Int32]0)
  $writer.Write([Int32]0)
  $writer.Write([UInt32]0)
  $writer.Write([UInt32]0)

  for ($y = $height - 1; $y -ge 0; $y--) {
    for ($x = 0; $x -lt $width; $x++) {
      $pixel = $Bitmap.GetPixel($x, $y)
      $writer.Write([byte]$pixel.B)
      $writer.Write([byte]$pixel.G)
      $writer.Write([byte]$pixel.R)
      $writer.Write([byte]$pixel.A)
    }
  }

  for ($i = 0; $i -lt $andSize; $i++) {
    $writer.Write([byte]0)
  }

  $writer.Flush()
  $bytes = $stream.ToArray()
  $writer.Dispose()
  $stream.Dispose()
  return $bytes
}

$sizes = @(256, 128, 64, 48, 32, 16)
$images = @()
foreach ($size in $sizes) {
  $bitmap = New-IconBitmap $size
  $bytes = Convert-BitmapToIcoDibBytes $bitmap

  if ($size -eq 256) {
    $pngStream = New-Object System.IO.MemoryStream
    $bitmap.Save($pngStream, [System.Drawing.Imaging.ImageFormat]::Png)
    [System.IO.File]::WriteAllBytes($pngPath, $pngStream.ToArray())
    $pngStream.Dispose()
  }

  $bitmap.Dispose()

  $images += [pscustomobject]@{
    Size = $size
    Bytes = $bytes
  }
}

$iconStream = New-Object System.IO.MemoryStream
$writer = New-Object System.IO.BinaryWriter $iconStream
$writer.Write([UInt16]0)
$writer.Write([UInt16]1)
$writer.Write([UInt16]$images.Count)

$offset = 6 + (16 * $images.Count)
foreach ($image in $images) {
  $sizeByte = if ($image.Size -eq 256) { 0 } else { $image.Size }
  $writer.Write([byte]$sizeByte)
  $writer.Write([byte]$sizeByte)
  $writer.Write([byte]0)
  $writer.Write([byte]0)
  $writer.Write([UInt16]1)
  $writer.Write([UInt16]32)
  $writer.Write([UInt32]$image.Bytes.Length)
  $writer.Write([UInt32]$offset)
  $offset += $image.Bytes.Length
}

foreach ($image in $images) {
  $writer.Write($image.Bytes)
}

$writer.Flush()
[System.IO.File]::WriteAllBytes($iconPath, $iconStream.ToArray())
$writer.Dispose()
$iconStream.Dispose()

Write-Host "Created $iconPath"
Write-Host "Created $pngPath"
