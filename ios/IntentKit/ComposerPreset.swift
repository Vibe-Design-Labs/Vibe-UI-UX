import Foundation
import SwiftUI
import UniformTypeIdentifiers

struct ComposerPreset: Codable, Equatable {
    static let maximumBytes = 64 * 1024
    let format: String
    let version: Int
    var name: String
    let plan: Plan

    struct Plan: Codable, Equatable {
        let size: String
        let effects: Effects

        var enabledEffectCount: Int {
            [effects.pattern, effects.lift, effects.image, effects.turn].filter(\.enabled).count
        }

        struct Effects: Codable, Equatable {
            let pattern, lift, image, turn: Effect
        }

        struct Effect: Codable, Equatable {
            let enabled: Bool
            let target: String
            let shadow, duration, distance, saturation: Double?
            let color: String?
        }
    }

    static func decode(_ data: Data) throws -> Self {
        guard data.count <= maximumBytes else { throw PresetError.fileTooLarge }
        var preset = try JSONDecoder().decode(Self.self, from: data)
        preset.name = preset.name.trimmingCharacters(in: .whitespacesAndNewlines)
        let effects = preset.plan.effects
        guard preset.format == "intentkit-composer", preset.version == 1,
              !preset.name.isEmpty, preset.name.utf16.count <= 60,
              ["desktop", "mobile"].contains(preset.plan.size),
              effects.pattern.target == "background",
              (effects.pattern.color ?? "").wholeMatch(of: /#[0-9a-fA-F]{6}/) != nil,
              (0...40).contains(effects.pattern.shadow ?? -1),
              ["card", "button"].contains(effects.lift.target),
              (0...1200).contains(effects.lift.duration ?? -1),
              (0...24).contains(effects.lift.distance ?? -1),
              ["card", "picture"].contains(effects.image.target),
              (0...1400).contains(effects.image.duration ?? -1),
              (0...1).contains(effects.image.saturation ?? -1),
              effects.turn.target == "card",
              (0...1600).contains(effects.turn.duration ?? -1)
        else { throw PresetError.invalidFile }
        return preset
    }

    static func read(from url: URL) throws -> Self {
        let accessed = url.startAccessingSecurityScopedResource()
        defer { if accessed { url.stopAccessingSecurityScopedResource() } }
        let file = try FileHandle(forReadingFrom: url)
        defer { try? file.close() }
        return try decode(file.read(upToCount: maximumBytes + 1) ?? Data())
    }

    var filename: String {
        let invalid = CharacterSet(charactersIn: "<>:\"/\\|?*").union(.controlCharacters)
        return name.components(separatedBy: invalid).joined(separator: "_") + ".intentkit.json"
    }
}

enum PresetError: LocalizedError {
    case invalidFile, fileTooLarge, previewUnavailable

    var errorDescription: String? {
        switch self {
        case .invalidFile: "请选择从 IntentKit 导出的 JSON 方案。"
        case .fileTooLarge: "方案文件不能超过 64 KB。"
        case .previewUnavailable: "无法加载互动预览。"
        }
    }
}

struct PresetDocument: FileDocument {
    static let readableContentTypes: [UTType] = [.json]
    let preset: ComposerPreset

    init(_ preset: ComposerPreset) { self.preset = preset }

    init(configuration: ReadConfiguration) throws {
        guard let data = configuration.file.regularFileContents else { throw PresetError.invalidFile }
        preset = try ComposerPreset.decode(data)
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return FileWrapper(regularFileWithContents: try encoder.encode(preset))
    }
}

struct SavedPreset: Identifiable, Codable {
    var id = UUID()
    let preset: ComposerPreset
}

struct PresetLibrary {
    private let url = URL.applicationSupportDirectory
        .appending(path: "IntentKit", directoryHint: .isDirectory)
        .appending(path: "presets.json")

    func load() throws -> [SavedPreset] {
        do {
            return try JSONDecoder().decode([SavedPreset].self, from: Data(contentsOf: url))
        } catch let error as CocoaError where error.code == .fileReadNoSuchFile {
            guard let sample = Bundle.main.url(forResource: "sample", withExtension: "json", subdirectory: "Preview")
            else { throw PresetError.invalidFile }
            return [SavedPreset(preset: try ComposerPreset.read(from: sample))]
        }
    }

    func save(_ entries: [SavedPreset]) throws {
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try JSONEncoder().encode(entries).write(to: url, options: .atomic)
    }
}
