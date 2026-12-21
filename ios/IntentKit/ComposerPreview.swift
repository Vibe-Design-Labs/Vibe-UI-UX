import SwiftUI
import WebKit

struct ComposerPreview: View {
    private enum Mode: Hashable { case preview, compare }
    private enum LoadState { case loading, ready, failed }

    @Environment(\.dismiss) private var dismiss
    let preset: ComposerPreset
    @State private var loadState: LoadState = .loading
    @State private var mode: Mode = .preview
    @State private var resetCount = 0
    @State private var exportPreset: ComposerPreset?
    @State private var exportFailed = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 16) {
                Picker("预览模式", selection: $mode) {
                    Text("预览").tag(Mode.preview)
                    Text("前后对比").tag(Mode.compare)
                }
                .pickerStyle(.segmented)
                .disabled(loadState != .ready)
                .padding(.horizontal, 16)

                if loadState == .failed {
                    ContentUnavailableView("无法加载互动预览", systemImage: "exclamationmark.circle")
                } else {
                    ZStack {
                        LocalComposer(preset: preset, comparing: mode == .compare, resetCount: resetCount) {
                            loadState = .ready
                        } onFailure: {
                            loadState = .failed
                        }
                        if loadState == .loading {
                            ProgressView("正在加载预览")
                                .frame(maxWidth: .infinity, maxHeight: .infinity)
                                .background(IntentTheme.paper)
                        }
                    }
                }
            }
            .padding(.top, 10)
            .background(IntentTheme.paper)
            .safeAreaInset(edge: .bottom, spacing: 0) {
                VStack(spacing: 0) {
                    Divider()
                    HStack {
                        Button("复位") { resetCount += 1 }
                            .buttonStyle(.bordered)
                            .disabled(loadState != .ready)
                        Spacer()
                        Button("导出方案") { exportPreset = preset }
                            .buttonStyle(.borderedProminent)
                            .tint(IntentTheme.yellow)
                            .foregroundStyle(IntentTheme.ink)
                    }
                    .buttonBorderShape(.capsule)
                    .font(.headline)
                    .controlSize(.large)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                }
                .background(.white)
            }
            .navigationTitle(preset.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("完成") { dismiss() }
                }
            }
        }
        .presetExporter($exportPreset) { exportFailed = true }
        .alert("无法导出方案。", isPresented: $exportFailed) {
            Button("好", role: .cancel) {}
        }
    }
}

private struct LocalComposer: UIViewRepresentable {
    let preset: ComposerPreset
    let comparing: Bool
    let resetCount: Int
    let onReady: () -> Void
    let onFailure: () -> Void

    func makeCoordinator() -> Coordinator { Coordinator(onReady: onReady, onFailure: onFailure) }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        let setup = Result {
            guard let page = Bundle.main.url(forResource: "composer", withExtension: "html", subdirectory: "Preview")
            else { throw PresetError.previewUnavailable }
            let data = try JSONEncoder().encode(preset)
            let source = """
            const bytes = Uint8Array.from(atob('\(data.base64EncodedString())'), letter => letter.charCodeAt(0));
            globalThis.intentKitPreview = JSON.parse(new TextDecoder().decode(bytes));
            """
            configuration.userContentController.addUserScript(WKUserScript(
                source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true
            ))
            return page
        }
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.isOpaque = false
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.navigationDelegate = context.coordinator
        switch setup {
        case .success(let page):
            context.coordinator.page = page
            view.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        case .failure:
            Task { @MainActor in onFailure() }
        }
        return view
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        context.coordinator.update(webView, comparing: comparing, resetCount: resetCount)
    }

    final class Coordinator: NSObject, WKNavigationDelegate {
        var page: URL?
        private var ready = false
        private var comparing = false
        private var appliedComparison = false
        private var resetCount = 0
        private var appliedResetCount = 0
        let onReady: () -> Void
        let onFailure: () -> Void

        init(onReady: @escaping () -> Void, onFailure: @escaping () -> Void) {
            self.onReady = onReady
            self.onFailure = onFailure
        }

        func update(_ webView: WKWebView, comparing: Bool, resetCount: Int) {
            self.comparing = comparing
            self.resetCount = resetCount
            applyControls(to: webView)
        }

        private func applyControls(to webView: WKWebView) {
            let reset = resetCount != appliedResetCount
            guard ready, comparing != appliedComparison || reset else { return }
            appliedResetCount = resetCount
            appliedComparison = comparing
            webView.evaluateJavaScript("""
                globalThis.intentKitPreviewControls.setComparing(\(comparing));
                if (\(reset)) globalThis.intentKitPreviewControls.reset();
                """) { _, error in
                if error != nil { self.onFailure() }
            }
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction) async -> WKNavigationActionPolicy {
            navigationAction.request.url == page ? .allow : .cancel
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            webView.evaluateJavaScript("Boolean(globalThis.intentKitPreviewControls)") { result, _ in
                guard result as? Bool == true else {
                    self.onFailure()
                    return
                }
                self.ready = true
                self.applyControls(to: webView)
                self.onReady()
            }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: any Error) {
            onFailure()
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: any Error) {
            onFailure()
        }

        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            onFailure()
        }
    }
}
