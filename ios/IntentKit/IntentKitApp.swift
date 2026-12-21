import SwiftUI

enum IntentTheme {
    static let ink = Color(white: 0.07)
    static let yellow = Color(red: 1, green: 0.88, blue: 0.125)
    static let paper = Color(red: 0.98, green: 0.98, blue: 0.973)

    // The same artwork is already in the offline site. Read each image once.
    static let ribbon = artwork("intent-ribbon")
    static let mountain = artwork("mountain")

    private static func artwork(_ name: String) -> UIImage? {
        guard let url = Bundle.main.url(forResource: name, withExtension: "jpg", subdirectory: "pages")
        else { return nil }
        return UIImage(contentsOfFile: url.path)
    }
}

@main
struct IntentKitApp: App {
    var body: some Scene {
        WindowGroup {
            IntentKitTabs()
                .preferredColorScheme(.light)
                .tint(IntentTheme.ink)
        }
    }
}

private struct IntentKitTabs: View {
    @State private var selected: SiteTab = .home
    @State private var pages: [SiteTab: URL] = [:]
    @State private var editing = false

    var body: some View {
        TabView(selection: $selected) {
            site(.home)
                .tabItem { Label("灵感", systemImage: "sparkles") }
                .tag(SiteTab.home)
            site(.catalog)
                .tabItem { Label("效果库", systemImage: "square.grid.2x2") }
                .tag(SiteTab.catalog)
            PresetList(editing: $editing)
                .tabItem { Label("工作台", systemImage: "square.stack") }
                .tag(SiteTab.workbench)
        }
    }

    private func site(_ tab: SiteTab) -> some View {
        SiteBrowser(url: pages[tab] ?? tab.url) { url in
            guard let destination = SiteTab(url: url), destination != tab else { return false }
            pages[destination] = url
            selected = destination
            if destination == .workbench { editing = true }
            return true
        }
    }
}

struct PresetList: View {
    @Binding var editing: Bool
    @State private var entries: [SavedPreset] = []
    @State private var libraryLoaded = false
    @State private var selected: SavedPreset?
    @State private var importing = false
    @State private var exportPreset: ComposerPreset?
    @State private var alert: String?
    private let library = PresetLibrary()

    var body: some View {
        NavigationStack {
            List {
                PresetHeader(count: entries.count) { editing = true }
                    .disabled(!libraryLoaded)
                    .listRowInsets(EdgeInsets(top: 12, leading: 22, bottom: 22, trailing: 12))
                    .listRowSeparator(.hidden)
                    .listRowBackground(Color.white)

                if !libraryLoaded {
                    ProgressView("正在读取方案")
                } else if entries.isEmpty {
                    ContentUnavailableView("暂无方案", systemImage: "square.stack",
                                           description: Text("编辑一组效果，或导入已有的 JSON 方案。"))
                } else {
                    ForEach(entries) { entry in
                        Button {
                            selected = entry
                        } label: {
                            PresetRow(preset: entry.preset)
                        }
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("preset.\(entry.preset.name)")
                        .contextMenu {
                            Button("导出方案") { exportPreset = entry.preset }
                        }
                        .listRowInsets(EdgeInsets(top: 8, leading: 20, bottom: 8, trailing: 20))
                        .listRowBackground(IntentTheme.paper)
                        .listRowSeparator(.hidden)
                    }
                }
            }
            .listStyle(.plain)
            .scrollContentBackground(.hidden)
            .background(IntentTheme.paper)
            .navigationTitle("工作台")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button("导入") { importing = true }
                        .accessibilityLabel("导入方案")
                        .disabled(!libraryLoaded)
                }
            }
        }
        .task {
            guard !libraryLoaded else { return }
            do {
                entries = try library.load()
                libraryLoaded = true
            } catch {
                alert = "无法读取本机的方案列表。"
            }
        }
        .sheet(item: $selected) { entry in
            ComposerPreview(preset: entry.preset)
                .presentationDragIndicator(.visible)
        }
        .sheet(isPresented: $editing) {
            NavigationStack {
                SiteBrowser(url: SiteTab.workbench.url, savePreset: { preset in
                    if store(preset) != nil { editing = false }
                })
                .navigationTitle("编辑组合")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("完成") { editing = false }
                    }
                }
            }
        }
        .fileImporter(isPresented: $importing, allowedContentTypes: [.json]) { result in
            do {
                let entry = try ComposerPreset.read(from: result.get())
                selected = store(entry)
            } catch let error as PresetError {
                alert = error.localizedDescription
            } catch {
                alert = PresetError.invalidFile.localizedDescription
            }
        }
        .presetExporter($exportPreset) { alert = "无法导出方案。" }
        .alert(alert ?? "", isPresented: Binding(
            get: { alert != nil },
            set: { if !$0 { alert = nil } }
        )) {
            Button("好", role: .cancel) {}
        }
    }

    private func store(_ preset: ComposerPreset) -> SavedPreset? {
        guard libraryLoaded else { return nil }
        if let existing = entries.first(where: { $0.preset == preset }) { return existing }
        let saved = SavedPreset(preset: preset)
        let next = [saved] + entries
        do {
            try library.save(next)
            entries = next
            return saved
        } catch {
            alert = "无法保存方案。"
            return nil
        }
    }
}

private struct PresetHeader: View {
    let count: Int
    let edit: () -> Void
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        HStack(spacing: 0) {
            VStack(alignment: .leading, spacing: 10) {
                Text("组合方案")
                    .font(.largeTitle.bold())
                    .background(alignment: .topLeading) {
                        ZStack(alignment: .topLeading) {
                            Circle().fill(IntentTheme.yellow).frame(width: 38, height: 38)
                            Circle().fill(IntentTheme.yellow).frame(width: 10, height: 10)
                                .offset(x: 38, y: -4)
                        }
                        .offset(x: -7, y: 2)
                    }
                    .accessibilityAddTraits(.isHeader)
                Text("本机保存 · \(count) 份")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                Button("编辑组合", action: edit)
                    .font(.headline)
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                    .buttonBorderShape(.capsule)
                    .tint(IntentTheme.yellow)
                    .foregroundStyle(IntentTheme.ink)
                    .padding(.top, 6)
            }
            .layoutPriority(1)
            Spacer(minLength: 6)
            if !typeSize.isAccessibilitySize, let image = IntentTheme.ribbon {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFit()
                    .frame(maxWidth: 290)
                    .accessibilityHidden(true)
            }
        }
        .padding(.vertical, 8)
    }
}

private struct PresetRow: View {
    let preset: ComposerPreset

    var body: some View {
        HStack(spacing: 16) {
            if let image = IntentTheme.mountain {
                Image(uiImage: image)
                    .resizable()
                    .scaledToFill()
                    .saturation(preset.plan.effects.image.enabled ? preset.plan.effects.image.saturation ?? 1 : 1)
                    .frame(width: 78, height: 62)
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                    .accessibilityHidden(true)
            }
            VStack(alignment: .leading, spacing: 5) {
                Text(preset.name)
                    .font(.headline)
                    .fixedSize(horizontal: false, vertical: true)
                Text("\(preset.plan.size == "mobile" ? "手机" : "桌面") · \(preset.plan.enabledEffectCount) 个效果")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .padding(13)
        .background(.white, in: RoundedRectangle(cornerRadius: 20))
        .overlay(RoundedRectangle(cornerRadius: 20).strokeBorder(.black.opacity(0.09)))
        .contentShape(Rectangle())
    }
}

extension View {
    func presetExporter(_ preset: Binding<ComposerPreset?>, onError: @escaping () -> Void) -> some View {
        fileExporter(
            isPresented: Binding(
                get: { preset.wrappedValue != nil },
                set: { if !$0 { preset.wrappedValue = nil } }
            ),
            document: preset.wrappedValue.map(PresetDocument.init),
            contentType: .json,
            defaultFilename: preset.wrappedValue?.filename ?? "IntentKit"
        ) { result in
            if case .failure = result { onError() }
        }
    }
}
