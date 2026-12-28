// The one screen: a full-screen web view, and the few things the page asks the phone to do.
import UIKit
import WebKit

final class PaperController: UIViewController, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    private var webView: WKWebView!
    private var address: NSKeyValueObservation?
    private var copies: [(file: URL, reply: (Any?, String?) -> Void)] = []
    private var offer: DispatchWorkItem?

    override var prefersStatusBarHidden: Bool { true }
    // A stray swipe from an edge asks twice before it leaves the picture.
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override func loadView() {
        let configuration = WKWebViewConfiguration()
        configuration.setURLSchemeHandler(SiteHandler(folder: Bundle.main.bundleURL.appendingPathComponent("www")), forURLScheme: Site.scheme)
        configuration.websiteDataStore = .default()   // pictures and settings stay on the device
        configuration.allowsInlineMediaPlayback = true
        configuration.dataDetectorTypes = []
        let bridge = Bundle.main.url(forResource: "bridge", withExtension: "js").flatMap { try? String(contentsOf: $0, encoding: .utf8) }
        configuration.userContentController.addUserScript(WKUserScript(source: bridge!, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        configuration.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "colouring")

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.allowsLinkPreview = false
        webView.isOpaque = false
        webView.backgroundColor = UIColor(named: "Launch")
        // The page reads the safe areas itself (viewport-fit=cover).
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        view = webView
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        address = webView.observe(\.url) { [weak self] _, _ in
            MainActor.assumeIsolated { self?.keepAwake() }
        }
        WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "offline", encodedContentRuleList: Site.blockRules) { [weak self] rules, error in
            guard let self else { return }
            if let rules { webView.configuration.userContentController.add(rules) } else { NSLog("Block rules failed: %@", String(describing: error)) }
            webView.load(URLRequest(url: Site.start))
        }
    }

    // The screen stays on while a page or a shape is being painted.
    private func keepAwake() {
        let place = webView.url?.fragment ?? ""
        UIApplication.shared.isIdleTimerDisabled = place.hasPrefix("page/") || place.hasPrefix("turn/")
    }

    func rest() { webView?.evaluateJavaScript("window.colouringPause?.()") }
    func wake() { webView?.evaluateJavaScript("window.colouringResume?.()") }

    // MARK: staying inside the app

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        decisionHandler(Site.isOurs(action.request.url) ? .allow : .cancel)
    }

    // iOS may close a web view's process to free memory.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Site.start)) }

    // MARK: what the page asks for (see bridge.js)

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping @MainActor (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, let body = message.body as? [String: Any], let type = body["type"] as? String else { return replyHandler(false, nil) }
        switch type {
        case "save": return keep(body, replyHandler)
        case "print": printPage()
        case "buzz": UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case "notsaved": tell("No copy saved yet", "Choose Save copies and keep the pictures somewhere first. Nothing was taken down.")
        default: break
        }
        replyHandler(true, nil)
    }

    private func printPage() {
        let printer = UIPrintInteractionController.shared
        let info = UIPrintInfo(dictionary: nil)
        info.jobName = "Colouring"
        info.outputType = .general
        info.orientation = .portrait
        printer.printInfo = info
        printer.printFormatter = webView.viewPrintFormatter()   // uses the page's print styles
        if traitCollection.userInterfaceIdiom == .pad {
            printer.present(from: middle, in: view, animated: true)
        } else {
            printer.present(animated: true)
        }
    }

    private var middle: CGRect { CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1) }

    // Pictures arrive one by one. They are gathered and offered together in one share sheet.
    private func keep(_ body: [String: Any], _ reply: @escaping @MainActor (Any?, String?) -> Void) {
        guard let name = body["name"] as? String, let text = body["data"] as? String, let data = Data(base64Encoded: text) else { return reply(false, nil) }
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let file = folder.appendingPathComponent((name as NSString).lastPathComponent)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try data.write(to: file)
        } catch {
            tell("Not saved", "There may be no room left on this device.")
            return reply(false, nil)
        }
        copies.append((file, reply))
        offerSoon()
    }

    private func offerSoon() {
        offer?.cancel()
        let work = DispatchWorkItem { [weak self] in self?.share() }
        offer = work
        // Longer than the gap between pictures in coloring/js/grownups.js.
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5, execute: work)
    }

    private func share() {
        guard !copies.isEmpty else { return }
        guard presentedViewController == nil else { return offerSoon() }
        let batch = copies
        copies = []
        let sheet = UIActivityViewController(activityItems: batch.map(\.file), applicationActivities: nil)
        // These leave no lasting copy, so they must not count as saving.
        sheet.excludedActivityTypes = [.copyToPasteboard, .assignToContact, .print, .addToReadingList]
        sheet.completionWithItemsHandler = { _, done, _, error in
            MainActor.assumeIsolated {
                for copy in batch {
                    copy.reply(done && error == nil, nil)
                    try? FileManager.default.removeItem(at: copy.file.deletingLastPathComponent())
                }
            }
        }
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = middle
        sheet.popoverPresentationController?.permittedArrowDirections = []
        present(sheet, animated: true)
    }

    private func tell(_ title: String, _ words: String) {
        guard presentedViewController == nil else { return }
        let alert = UIAlertController(title: title, message: words, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default))
        present(alert, animated: true)
    }
}
