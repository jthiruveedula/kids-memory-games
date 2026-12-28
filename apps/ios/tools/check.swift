// Runs the app's own site handler and bridge in a Mac web view: a check that needs no simulator.
// It does not prove anything about iOS itself. From the repo root:
//   node scripts/coloring-www.mjs /tmp/www
//   swiftc -parse-as-library apps/ios/Colouring/Web.swift apps/ios/tools/check.swift -o /tmp/colouring-check
//   /tmp/colouring-check /tmp/www apps/ios/Colouring/bridge.js write && /tmp/colouring-check /tmp/www apps/ios/Colouring/bridge.js read
import WebKit

@MainActor final class Spy: NSObject, WKScriptMessageHandlerWithReply {
    var seen: [String] = []
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor (Any?, String?) -> Void) {
        seen.append((message.body as? [String: Any])?["type"] as? String ?? "?")
        replyHandler(false, nil)   // as if the share sheet was closed without saving
    }
}

@main struct Check {
    @MainActor static func main() async throws {
        let args = CommandLine.arguments
        guard args.count == 4 else { print("usage: check <www folder> <bridge.js> write|read"); exit(2) }
        let writing = args[3] == "write"
        let store = UUID(uuidString: "6B1D9C1E-0C0B-4C5F-9C57-2F0B7E0C0A11")!
        let spy = Spy()
        let config = WKWebViewConfiguration()
        config.websiteDataStore = WKWebsiteDataStore(forIdentifier: store)
        config.setURLSchemeHandler(SiteHandler(folder: URL(fileURLWithPath: args[1])), forURLScheme: Site.scheme)
        config.userContentController.addUserScript(WKUserScript(source: try String(contentsOfFile: args[2], encoding: .utf8), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.addScriptMessageHandler(spy, contentWorld: .page, name: "colouring")
        let rules = try await WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "offline", encodedContentRuleList: Site.blockRules)
        config.userContentController.add(rules!)
        let web = WKWebView(frame: CGRect(x: 0, y: 0, width: 800, height: 1000), configuration: config)
        web.load(URLRequest(url: Site.start))

        var failed = 0
        func check(_ name: String, _ js: String) async {
            do {
                let ok = try await web.callAsyncJavaScript(js, contentWorld: .page) as? Bool ?? false
                print(ok ? "ok   " : "FAIL ", name)
                if !ok { failed += 1 }
            } catch { print("FAIL ", name, (error as NSError).userInfo["WKJavaScriptExceptionMessage"] ?? error); failed += 1 }
        }
        try await Task.sleep(nanoseconds: 2_000_000_000)

        let db = "const db = await new Promise((y, n) => { const r = indexedDB.open('check'); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => y(r.result); r.onerror = () => n(r.error); });"
        if writing {
            await check("the page's modules ran", "return document.querySelector('#coloring h1') !== null")
            await check("address is our own", "return location.origin === 'colouring://app'")
            await check("fetch of the page list", "const r = await fetch('pages/manifest.json'); return r.ok && !!(await r.json())")
            await check("missing file is a 404", "return (await fetch('nothing.json')).status === 404")
            await check("folder address gives its page", "return (await (await fetch('./')).text()).includes('id=\"coloring\"')")
            await check("outside address is refused", "try { await fetch('https://example.com/'); return false; } catch { return true; }")
            await check("localStorage", "localStorage.setItem('check', 'kept'); return localStorage.getItem('check') === 'kept'")
            await check("IndexedDB keeps a picture", db + "const c = document.createElement('canvas'); c.width = c.height = 4; const blob = await new Promise(y => c.toBlob(y)); await new Promise((y, n) => { const t = db.transaction('s', 'readwrite'); t.objectStore('s').put(blob, 'p'); t.oncomplete = y; t.onerror = () => n(t.error); }); return true")
            await check("home link is hidden", "const a = document.querySelector('a.house'); return !!a && getComputedStyle(a).visibility === 'hidden'")
            await check("print and save reach the app", "window.print(); const a = document.createElement('a'); a.setAttribute('download', 'x.png'); a.setAttribute('href', 'data:image/png;base64,AAAA'); a.click(); await new Promise(y => setTimeout(y, 300)); return true")
            if !(spy.seen.contains("print") && spy.seen.contains("save")) { print("FAIL  messages seen:", spy.seen); failed += 1 }
            await check("a painting screen draws", "location.hash = 'pick'; await new Promise(y => setTimeout(y, 800)); const ids = (await (await fetch('pages/manifest.json')).json()); const list = Array.isArray(ids) ? ids : ids.pages; location.hash = 'page/' + (list[0].id ?? list[0]); await new Promise(y => setTimeout(y, 1500)); return document.querySelectorAll('#coloring canvas').length > 0")
        } else {
            await check("localStorage survives a restart", "return localStorage.getItem('check') === 'kept'")
            await check("IndexedDB survives a restart", db + "const blob = await new Promise(y => { const r = db.transaction('s').objectStore('s').get('p'); r.onsuccess = () => y(r.result); }); return !!blob && (await createImageBitmap(blob)).width === 4")
        }
        // Give the web view time to put its data on disk.
        try await Task.sleep(nanoseconds: 2_000_000_000)
        if !writing {
            await web.configuration.websiteDataStore.removeData(ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast)
        }
        print(failed == 0 ? "all passed" : "\(failed) failed")
        exit(failed == 0 ? 0 : 1)
    }
}
