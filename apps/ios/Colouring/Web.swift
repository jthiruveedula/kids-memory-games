// Serves the bundled site to the web view under its own address, and keeps every other address out.
// Only Foundation and WebKit here, so tools/check.swift can run the same code on a Mac.
import Foundation
import WebKit

enum Site {
    static let scheme = "colouring"
    static let host = "app"
    // Never change the scheme or host: saved pictures and settings belong to this address.
    static let start = URL(string: "colouring://app/coloring/index.html")!

    static func isOurs(_ url: URL?) -> Bool { url?.scheme == scheme && url?.host == host }

    /// A second lock beside the page's own security rules: nothing may reach out.
    static let blockRules = "[" + ["^https?:", "^wss?:", "^ftp:", "^file:"]
        .map { #"{"trigger":{"url-filter":"\#($0)"},"action":{"type":"block"}}"# }
        .joined(separator: ",") + "]"
}

final class SiteHandler: NSObject, WKURLSchemeHandler {
    private let folder: URL
    init(folder: URL) { self.folder = folder.standardizedFileURL }

    private static let types = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8", "json": "application/json", "webmanifest": "application/manifest+json",
        "svg": "image/svg+xml", "png": "image/png", "webp": "image/webp", "jpg": "image/jpeg",
    ]

    /// The bytes and kind for one address, or nil when the app has no such file.
    func file(for url: URL) -> (Data, String)? {
        guard Site.isOurs(url) else { return nil }
        var path = url.path   // already decoded, without the query or the part after #
        // The home link points above colouring: send it straight back.
        if path.isEmpty || path == "/" {
            return (Data(#"<!doctype html><meta http-equiv="refresh" content="0;url=coloring/index.html">"#.utf8), Self.types["html"]!)
        }
        if url.absoluteString.split(whereSeparator: { $0 == "?" || $0 == "#" }).first?.hasSuffix("/") == true { path += "/index.html" }
        let target = folder.appendingPathComponent(path).standardizedFileURL
        guard target.path.hasPrefix(folder.path + "/"), let data = try? Data(contentsOf: target) else { return nil }
        return (data, Self.types[target.pathExtension.lowercased()] ?? "application/octet-stream")
    }

    // Answers at once, so there is never anything left to stop.
    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let found = file(for: url)
        let (data, type) = found ?? (Data(), "text/plain")
        let headers = ["Content-Type": type, "Content-Length": String(data.count), "Cache-Control": "no-cache"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: found == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: headers)!)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}
}
