import XCTest

final class PreviewTests: XCTestCase {
    @MainActor func testQuickOpenScrollsResultsWithoutScrollingFeed() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        let trigger = web.descendants(matching: .any).matching(
            NSPredicate(format: "label == %@", "快速打开")
        ).firstMatch
        XCTAssertTrue(trigger.waitForExistence(timeout: 25))
        for _ in 0..<3 where trigger.frame.minY < web.frame.minY {
            web.swipeDown(velocity: .fast)
        }
        let pageTop = trigger.frame.minY
        trigger.tap()

        let query = web.textFields["搜索入口或设计词条"]
        XCTAssertTrue(query.waitForExistence(timeout: 10))
        let row = web.descendants(matching: .any).matching(
            NSPredicate(format: "label BEGINSWITH %@", "浏览设计词库")
        ).firstMatch
        XCTAssertTrue(row.exists)
        let rowTop = row.frame.minY
        let origin = web.coordinate(withNormalizedOffset: .zero)
        let x = query.frame.midX - web.frame.minX
        let y = query.frame.maxY - web.frame.minY
        let lower = origin.withOffset(CGVector(dx: x, dy: y + 170))
        let upper = origin.withOffset(CGVector(dx: x, dy: y + 65))
        lower.press(forDuration: 0.04, thenDragTo: upper)
        XCTAssertLessThan(row.frame.minY, rowTop - 5)
        lower.press(forDuration: 0.04, thenDragTo: upper)

        web.buttons["关闭"].tap()
        XCTAssertTrue(trigger.waitForExistence(timeout: 5))
        XCTAssertEqual(trigger.frame.minY, pageTop, accuracy: 2)
    }

    @MainActor func testSamplePreviewAndFileRoundTrip() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        app.tabBars.buttons["工作台"].tap()

        let sample = app.buttons["preset.山野手记"]
        XCTAssertTrue(sample.waitForExistence(timeout: 8))
        capture("IntentKit-library")
        sample.tap()
        let preview = app.webViews.firstMatch
        let flip = preview.buttons["查看背面"]
        XCTAssertTrue(flip.waitForExistence(timeout: 25))
        // Wait for WebKit to commit the styled layout before hit testing.
        let centered = XCTNSPredicateExpectation(predicate: NSPredicate { _, _ in
            flip.frame.midX > preview.frame.midX - 24 && flip.frame.midY > preview.frame.midY * 0.8
        }, object: nil)
        XCTAssertEqual(XCTWaiter.wait(for: [centered], timeout: 15), .completed)
        capture("IntentKit-preview")
        flip.tap()
        XCTAssertTrue(preview.buttons["返回正面"].waitForExistence(timeout: 4))

        app.buttons["前后对比"].tap()
        XCTAssertTrue(preview.descendants(matching: .any)["组合前"].firstMatch.waitForExistence(timeout: 8))
        XCTAssertTrue(preview.descendants(matching: .any)["组合后"].firstMatch.exists)
        capture("IntentKit-native-compare")
        app.buttons["复位"].tap()
        app.buttons["预览"].tap()
        XCTAssertTrue(flip.waitForExistence(timeout: 8))
        XCTAssertFalse(preview.descendants(matching: .any)["组合前"].firstMatch.exists)

        app.buttons["导出方案"].tap()
        let save = app.buttons["DOCPicker.actionButton"]
        XCTAssertTrue(save.waitForExistence(timeout: 15))
        let folder = app.cells["IntentKit, Container"]
        let onDeviceTitle = app.navigationBars.staticTexts.matching(
            NSPredicate(format: "label IN %@", ["我的iPhone", "我的 iPhone", "On My iPhone"])
        ).firstMatch
        XCTAssertTrue(onDeviceTitle.exists || app.navigationBars.staticTexts["IntentKit"].exists)

        let token = "Check" + UUID().uuidString.prefix(8)
        // Files can publish its toolbar before the remote filename field has loaded.
        let filename = app.textFields["DOCPicker.filenameTextField"]
        XCTAssertTrue(filename.waitForExistence(timeout: 20), app.debugDescription)
        filename.tap()
        filename.typeText(String(token))
        save.tap()
        XCTAssertTrue(app.buttons["完成"].waitForExistence(timeout: 8))
        app.buttons["完成"].tap()
        XCTAssertTrue(app.buttons["导入方案"].waitForExistence(timeout: 8))

        app.buttons["导入方案"].tap()
        let exported = app.cells.matching(NSPredicate(format: "label CONTAINS %@", String(token))).firstMatch
        if !exported.waitForExistence(timeout: 5) {
            if !folder.exists {
                let browse = app.tabBars.buttons.matching(NSPredicate(format: "label IN %@", ["浏览", "Browse"])).firstMatch
                if browse.exists { browse.tap() }
                let onDevice = app.cells.matching(NSPredicate(format: "label IN %@", ["我的iPhone", "我的 iPhone", "On My iPhone"])).firstMatch
                if onDevice.exists { onDevice.tap() }
            }
            if folder.exists {
                folder.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25)).tap()
            }
        }
        XCTAssertTrue(exported.waitForExistence(timeout: 8), app.debugDescription)
        exported.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.25)).tap()
        XCTAssertTrue(app.webViews.firstMatch.buttons["查看背面"].waitForExistence(timeout: 25))
    }

    @MainActor func testSiteTabsLoadBundledContent() {
        continueAfterFailure = false
        let app = XCUIApplication()
        app.launch()
        let web = app.webViews.firstMatch
        XCTAssertTrue(web.links["打开 Anime.js（新标签页）"].waitForExistence(timeout: 25), app.debugDescription)
        XCTAssertTrue(web.searchFields.firstMatch.waitForExistence(timeout: 12))
        capture("IntentKit-mobile-home")

        web.links["试错落入场"].tap()
        let search = web.searchFields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 20))
        XCTAssertTrue(web.descendants(matching: .any)["79 / 79"].firstMatch.waitForExistence(timeout: 15))
        search.tap()
        search.typeText("stagger")
        let result = web.switches.matching(NSPredicate(format: "label CONTAINS[c] %@", "staggered reveal")).firstMatch
        XCTAssertTrue(result.waitForExistence(timeout: 8))
        result.tap()
        XCTAssertTrue(web.descendants(matching: .any)["错落入场"].firstMatch.waitForExistence(timeout: 8))
        capture("IntentKit-mobile-catalog")

        app.tabBars.buttons["灵感"].tap()
        XCTAssertTrue(web.searchFields.firstMatch.waitForExistence(timeout: 15))
        XCTAssertTrue(web.descendants(matching: .any)["打开 Winter CV（新标签页）"].firstMatch.exists)

        app.tabBars.buttons["工作台"].tap()
        XCTAssertTrue(app.buttons["preset.山野手记"].exists)
        app.buttons["编辑组合"].tap()
        XCTAssertTrue(web.buttons["保存到工作台"].waitForExistence(timeout: 15))
        let name = web.textFields["方案名称"].firstMatch
        XCTAssertTrue(name.waitForExistence(timeout: 5))
        name.tap()
        let newPreset = "Mobile QA " + String(UUID().uuidString.prefix(8))
        name.typeText(newPreset)
        web.buttons["保存到工作台"].tap()
        XCTAssertTrue(app.buttons["preset." + newPreset].waitForExistence(timeout: 8))
    }

    @MainActor private func capture(_ name: String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = name
        image.lifetime = .keepAlways
        add(image)
    }
}
