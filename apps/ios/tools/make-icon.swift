// Draws the app icon from the site's images/icons/icon.svg: square (iOS rounds it) and without see-through parts.
// Run from the repo root: swift apps/ios/tools/make-icon.swift
import AppKit

let svg = try String(contentsOfFile: "images/icons/icon.svg", encoding: .utf8).replacingOccurrences(of: #" clip-path="url(#c)""#, with: "")
let image = NSImage(data: Data(svg.utf8))!
let side = 1024
let canvas = CGContext(data: nil, width: side, height: side, bitsPerComponent: 8, bytesPerRow: 0,
                       space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
NSGraphicsContext.current = NSGraphicsContext(cgContext: canvas, flipped: false)
image.draw(in: NSRect(x: 0, y: 0, width: side, height: side))
let png = NSBitmapImageRep(cgImage: canvas.makeImage()!).representation(using: .png, properties: [:])!
try png.write(to: URL(fileURLWithPath: "apps/ios/Colouring/Assets.xcassets/AppIcon.appiconset/icon-1024.png"))
