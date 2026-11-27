# Genera los íconos PNG de la app (bolsa de compras con un tilde).
# Uso: powershell -ExecutionPolicy Bypass -File herramientas\generar-iconos.ps1
Add-Type -AssemblyName System.Drawing

$destino = Join-Path $PSScriptRoot '..\icons'
New-Item -ItemType Directory -Force $destino | Out-Null

function Nuevo-Icono([int]$tam) {
  $bmp = New-Object System.Drawing.Bitmap $tam, $tam
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::FromArgb(47, 125, 79))   # verde de la app

  $s = $tam / 100.0   # trabajamos en una grilla de 100x100
  $blanco = [System.Drawing.Color]::FromArgb(255, 255, 255)

  # Manija de la bolsa
  $lapiz = New-Object System.Drawing.Pen $blanco, (6 * $s)
  $g.DrawArc($lapiz, [single](38 * $s), [single](22 * $s), [single](24 * $s), [single](24 * $s), 180, 180)

  # Cuerpo de la bolsa (rectángulo redondeado)
  $x = 26 * $s; $y = 34 * $s; $w = 48 * $s; $h = 44 * $s; $r = 8 * $s
  $camino = New-Object System.Drawing.Drawing2D.GraphicsPath
  $camino.AddArc($x, $y, $r, $r, 180, 90)
  $camino.AddArc($x + $w - $r, $y, $r, $r, 270, 90)
  $camino.AddArc($x + $w - $r, $y + $h - $r, $r, $r, 0, 90)
  $camino.AddArc($x, $y + $h - $r, $r, $r, 90, 90)
  $camino.CloseFigure()
  $g.FillPath((New-Object System.Drawing.SolidBrush $blanco), $camino)

  # Tilde verde adentro
  $tilde = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(47, 125, 79)), (6.5 * $s)
  $tilde.StartCap = 'Round'; $tilde.EndCap = 'Round'; $tilde.LineJoin = 'Round'
  $puntos = [System.Drawing.PointF[]]@(
    (New-Object System.Drawing.PointF ([single](38 * $s)), ([single](56 * $s))),
    (New-Object System.Drawing.PointF ([single](46 * $s)), ([single](64 * $s))),
    (New-Object System.Drawing.PointF ([single](62 * $s)), ([single](48 * $s)))
  )
  $g.DrawLines($tilde, $puntos)

  $g.Dispose()
  $ruta = Join-Path $destino "icon-$tam.png"
  $bmp.Save($ruta, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Output "Creado $ruta"
}

foreach ($t in 180, 192, 512) { Nuevo-Icono $t }
