#!/bin/zsh
# Builds the Mac app into mac/build: "trial" (own data folder), "final" (~/PlannerPrivate) or "test" (no password, for automated tests).
# Each has its own port, because the window's storage belongs to the port. Run again after changing the pages: the app holds a copy of them.
set -e
cd "$(dirname "$0")"
case $1 in
  trial) name="Life Trial" id=trial port=8795 folder='~/PlannerPrivate-trial' flags=();;
  final) name="Life" id=app port=8794 folder='~/PlannerPrivate' flags=();;
  test) name="Life Test" id=test port=8796 folder="${TEST_FOLDER:?set TEST_FOLDER}" flags=(-D TEST);;
  *) echo "build.sh trial|final|test"; exit 1;;
esac
app="build/$name.app"; rm -rf "$app"; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources/site"
R="$app/Contents/Resources"
cp -R ../index.html ../icon.svg ../apple-touch-icon.png ../css ../js "$R/site/"; mkdir "$R/site/tools"; cp ../tools/server.py ../tools/planner_data.py "$R/site/tools/"; cp app_server.py "$R/"
if [[ ! -f build/icon.icns || ../icon.svg -nt build/icon.icns ]]; then
  mkdir -p build/icon.iconset
  cat > build/icon.swift <<'S'
import Cocoa
let img = NSImage(contentsOfFile: "../icon.svg")!
for (n, s) in [("16x16",16),("16x16@2x",32),("32x32",32),("32x32@2x",64),("128x128",128),("128x128@2x",256),("256x256",256),("256x256@2x",512),("512x512",512),("512x512@2x",1024)] {
  let r = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: s, pixelsHigh: s, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: r)
  let m = Double(s) * 0.1; img.draw(in: NSRect(x: m, y: m, width: Double(s) - 2*m, height: Double(s) - 2*m))
  try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: "build/icon.iconset/icon_\(n).png"))
}
S
  swiftc -o build/icon build/icon.swift && build/icon && iconutil -c icns -o build/icon.icns build/icon.iconset
fi
cp build/icon.icns "$R/"
cat > "$app/Contents/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>$name</string><key>CFBundleDisplayName</key><string>$name</string>
<key>CFBundleIdentifier</key><string>local.planner-board.$id</string><key>CFBundleExecutable</key><string>Life</string>
<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleShortVersionString</key><string>1.0</string><key>CFBundleVersion</key><string>1</string>
<key>CFBundleIconFile</key><string>icon</string><key>LSMinimumSystemVersion</key><string>13.0</string><key>NSHighResolutionCapable</key><true/>
<key>LSMultipleInstancesProhibited</key><true/>
<key>NSFaceIDUsageDescription</key><string>Open Life</string>
<key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
<key>PlannerPort</key><string>$port</string><key>PlannerFolder</key><string>$folder</string>
</dict></plist>
P
swiftc -O $flags -o "$app/Contents/MacOS/Life" Life.swift
codesign --force -s - "$app"
echo "Built mac/$app"
