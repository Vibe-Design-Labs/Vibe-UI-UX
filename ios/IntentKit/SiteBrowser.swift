import SwiftUI
import UniformTypeIdentifiers
import WebKit

enum SiteTab: String, Hashable {
    case home = "index.html"
    case catalog = "studio.html"
    case workbench = "composer.html"

    var url: URL { URL(string: "intentkit://site/" + rawValue)! }

    init?(url: URL) {
        let page = url.lastPathComponent
        self.init(rawValue: page.isEmpty || page == "inspiration.html" ? "index.html" : page)
    }
}

struct SiteBrowser: View {
    let url: URL
    var route: (URL) -> Bool = { _ in false }
    var savePreset: ((ComposerPreset) -> Void)?
    @State private var canGoBack = false
    @State private var goBack = 0
    @State private var loading = true
    @State private var failure = false
    @State private var download: SiteDownload?
    @State private var downloadFailed = false

    var body: some View {
        VStack(spacing: 0) {
            if canGoBack {
                HStack {
                    Button("返回") { goBack += 1 }
                    Spacer()
                }
                .padding(.horizontal, 16)
                .frame(minHeight: 44)
                .background(.bar)
            }
            if failure {
                ContentUnavailableView {
                    Label("页面暂时无法打开", systemImage: "exclamationmark.circle")
                } actions: {
                    Button("重新加载") { failure = false; loading = true }
                        .buttonStyle(.borderedProminent)
                        .tint(IntentTheme.yellow)
                        .foregroundStyle(IntentTheme.ink)
                }
            } else {
                ZStack {
                    SiteWebView(url: url, goBack: goBack, route: route, savePreset: savePreset) {
                        canGoBack = $0
                        loading = false
                    } onFailure: {
                        canGoBack = false
                        failure = true
                    } onDownload: { file in
                        download = SiteDownload(url: file)
                    } onDownloadFailure: {
                        downloadFailed = true
                    }
                    if loading {
                        ProgressView("正在加载")
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .background(Color.white)
                    }
                }
            }
        }
        .background(Color.white)
        .onChange(of: url) { _, _ in failure = false }
        .sheet(item: $download) { item in
            DownloadShare(url: item.url)
        }
        .alert("无法导出文件。", isPresented: $downloadFailed) {
            Button("好", role: .cancel) {}
        }
    }
}

private struct SiteDownload: Identifiable {
    let url: URL
    var id: URL { url }
}

private struct DownloadShare: UIViewControllerRepresentable {
    let url: URL

    func makeUIViewController(context: Context) -> UIActivityViewController {
        let controller = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        controller.completionWithItemsHandler = { _, _, _, _ in
            try? FileManager.default.removeItem(at: url.deletingLastPathComponent())
        }
        return controller
    }

    func updateUIViewController(_ controller: UIActivityViewController, context: Context) {}
}

private struct SiteWebView: UIViewRepresentable {
    let url: URL
    let goBack: Int
    let route: (URL) -> Bool
    let savePreset: ((ComposerPreset) -> Void)?
    let updateBack: (Bool) -> Void
    let onFailure: () -> Void
    let onDownload: (URL) -> Void
    let onDownloadFailure: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledSite(), forURLScheme: "intentkit")
        let source = """
        if (document.documentElement) document.documentElement.classList.add('intentkit-ios');
        else document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('intentkit-ios'), {once:true});
        if (!navigator.clipboard) {
            Object.defineProperty(navigator, 'clipboard', {value: {
                writeText(text) {
                    window.webkit.messageHandlers.copyIntentKitText.postMessage(String(text));
                    return Promise.resolve();
                }
            }});
        }
        """
        config.userContentController.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        config.userContentController.add(context.coordinator, name: "copyIntentKitText")
        if savePreset != nil {
            config.userContentController.add(context.coordinator, name: "saveIntentKitPreset")
        }
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        let coordinator = context.coordinator
        coordinator.parent = self
        if coordinator.requestedURL != url {
            coordinator.requestedURL = url
            view.load(URLRequest(url: url))
        }
        if coordinator.backRequest != goBack {
            coordinator.backRequest = goBack
            view.goBack()
        }
    }

    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.configuration.userContentController.removeScriptMessageHandler(forName: "copyIntentKitText")
        view.configuration.userContentController.removeScriptMessageHandler(forName: "saveIntentKitPreset")
    }

    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
        var parent: SiteWebView
        var requestedURL: URL?
        var backRequest = 0
        private var downloads: [ObjectIdentifier: URL] = [:]

        init(_ parent: SiteWebView) {
            self.parent = parent
            backRequest = parent.goBack
        }

        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
            guard let url = action.request.url else { return .cancel }
            guard action.targetFrame?.isMainFrame != false else { return .allow }
            if action.shouldPerformDownload && action.sourceFrame.isMainFrame &&
                ["intentkit", "blob"].contains(url.scheme) { return .download }
            if url.scheme == "intentkit", url.host == "site" {
                if url != requestedURL, action.navigationType != .backForward, parent.route(url) { return .cancel }
                return .allow
            }
            if action.navigationType == .linkActivated && ["http", "https"].contains(url.scheme) {
                await UIApplication.shared.open(url)
            }
            return .cancel
        }

        func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                     for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
            guard let url = action.request.url else { return nil }
            if url.scheme == "intentkit", url.host == "site" {
                if !parent.route(url) { webView.load(URLRequest(url: url)) }
            } else if ["http", "https"].contains(url.scheme) {
                UIApplication.shared.open(url)
            }
            return nil
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            parent.updateBack(webView.canGoBack)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: any Error) {
            if (error as NSError).code != NSURLErrorCancelled { parent.onFailure() }
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { parent.onFailure() }

        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
            download.delegate = self
        }

        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                      suggestedFilename: String) async -> URL? {
            let directory = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
            guard (try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)) != nil
            else { return nil }
            let filename = URL(fileURLWithPath: suggestedFilename).lastPathComponent
            let file = directory.appending(path: filename.isEmpty ? "IntentKit" : filename)
            downloads[ObjectIdentifier(download)] = file
            return file
        }

        func downloadDidFinish(_ download: WKDownload) {
            if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) { parent.onDownload(file) }
        }

        func download(_ download: WKDownload, didFailWithError error: any Error, resumeData: Data?) {
            if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) {
                try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
            }
            parent.onDownloadFailure()
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame, message.frameInfo.request.url?.scheme == "intentkit",
                  message.frameInfo.request.url?.host == "site",
                  let raw = message.body as? String, raw.utf8.count <= ComposerPreset.maximumBytes
            else { return }
            if message.name == "copyIntentKitText" {
                UIPasteboard.general.string = raw
            } else if message.name == "saveIntentKitPreset", message.frameInfo.request.url?.path == "/composer.html",
                      let preset = try? ComposerPreset.decode(Data(raw.utf8)) {
                parent.savePreset?(preset)
            }
        }
    }
}

private final class BundledSite: NSObject, WKURLSchemeHandler {
    private static let types = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
        "css": "text/css; charset=utf-8", "json": "application/json",
        "svg": "image/svg+xml", "woff2": "font/woff2", "txt": "text/plain; charset=utf-8",
        "webp": "image/webp", "jpg": "image/jpeg",
        "zip": "application/zip"
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "site",
              let root = Bundle.main.resourceURL?.appending(path: "pages")
        else {
            task.didFailWithError(URLError(.badURL))
            return
        }
        let path = url.path.isEmpty || url.path == "/" ? "index.html" : String(url.path.dropFirst())
        let file = root.appending(path: path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let type = Self.types[file.pathExtension],
              let data = try? Data(contentsOf: file),
              let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: [
                "Content-Type": type, "Access-Control-Allow-Origin": "*"
              ])
        else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
