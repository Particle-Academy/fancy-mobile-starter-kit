import XCTest

/// Works the installed app on a simulator with Apple's own XCUITest, against the example
/// backend with https. `SHOTS` is a folder on the Mac: a process in the simulator can write there.
final class DeviceTests: XCTestCase {
  let app = XCUIApplication(bundleIdentifier: "com.example.helloworld")
  let tabs = ["home", "repairs", "report", "settings"]

  override func setUp() {
    continueAfterFailure = false
  }

  override func tearDown() {
    if let run = testRun, run.totalFailureCount > 0 { shot("failed-\(name.filter { $0.isLetter || $0.isNumber })") }
  }

  // MARK: helpers

  /// Asks the workflow to switch the simulator with `simctl`: `XCUIDevice.appearance` changes
  /// nothing on the runners.
  func phone(_ mode: String) {
    let folder = URL(fileURLWithPath: ProcessInfo.processInfo.environment["SHOTS"]!)
    XCTAssertNoThrow(try mode.write(to: folder.appendingPathComponent("want-mode"), atomically: true, encoding: .utf8))
    until("the simulator in \(mode)") {
      (try? String(contentsOf: folder.appendingPathComponent("has-mode"), encoding: .utf8)) == mode
    }
  }

  func shot(_ name: String) {
    guard let folder = ProcessInfo.processInfo.environment["SHOTS"] else { return }
    let file = URL(fileURLWithPath: folder).appendingPathComponent("\(name).png")
    XCTAssertNoThrow(try XCUIScreen.main.screenshot().pngRepresentation.write(to: file))
  }

  func part(_ id: String) -> XCUIElement { app.descendants(matching: .any).matching(identifier: id).firstMatch }

  func rows() -> XCUIElementQuery {
    app.descendants(matching: .button).matching(NSPredicate(format: "identifier BEGINSWITH 'repairs-list-item-'"))
  }

  @discardableResult
  func see(_ id: String, _ line: UInt = #line) -> XCUIElement {
    let element = part(id)
    XCTAssertTrue(element.waitForExistence(timeout: 15), "No \(id) on the screen", line: line)
    return element
  }

  func until(_ what: String, _ line: UInt = #line, _ test: @escaping () -> Bool) {
    let end = Date().addingTimeInterval(15)
    while !test() {
      if Date() > end { return XCTFail("Did not happen: \(what)", line: line) }
      Thread.sleep(forTimeInterval: 0.25)
    }
  }

  func says(_ id: String, _ text: String, _ line: UInt = #line) {
    until("\(id) says \(text)", line) { self.part(id).exists && self.part(id).label.contains(text) }
  }

  /// The words are somewhere on the screen.
  func reads(_ text: String, _ line: UInt = #line) {
    let found = app.staticTexts.matching(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
    XCTAssertTrue(found.waitForExistence(timeout: 15), "Nowhere on the screen: \(text)", line: line)
  }

  func go(_ tab: String) {
    see("tab-\(tab)").tap()
    see("\(tab)-heading")
    Thread.sleep(forTimeInterval: 0.4)
  }

  func start(_ tab: String? = nil, _ arguments: [String] = []) {
    app.terminate()
    app.launchArguments = arguments
    app.launch()
    see("home-heading")
    if let tab { go(tab) }
  }

  func sheetOpen(_ button: String) {
    see(button)
    Thread.sleep(forTimeInterval: 0.6)
  }

  func sheetGone(_ button: String, _ line: UInt = #line) {
    until("the sheet gone", line) { !self.part(button).exists }
  }

  /// Letter by letter: from a whole word in one `typeText` the runners keep only the first letter.
  func type(_ text: String, _ id: String, _ line: UInt = #line) {
    var expected = part(id).value as? String ?? ""
    for letter in text {
      expected.append(letter)
      see(id, line).typeText(String(letter))
      until("\(expected) in \(id)", line) { self.part(id).value as? String == expected }
    }
  }

  func reach(_ id: String, _ line: UInt = #line) -> XCUIElement {
    let element = see(id, line)
    for _ in 0..<8 where !element.isHittable {
      let from = app.coordinate(withNormalizedOffset: CGVector(dx: 0.02, dy: 0.45))
      from.press(forDuration: 0.05, thenDragTo: from.withOffset(CGVector(dx: 0, dy: -200)))
      Thread.sleep(forTimeInterval: 0.5)
    }
    XCTAssertTrue(element.isHittable, "\(id) cannot be reached", line: line)
    return element
  }

  func aboveKeyboard(_ id: String, _ line: UInt = #line) {
    let keyboard = app.keyboards.firstMatch
    XCTAssertTrue(keyboard.waitForExistence(timeout: 15), "No keyboard", line: line)
    until("\(id) above the keyboard", line) { self.part(id).frame.maxY <= keyboard.frame.minY }
  }

  func bigEnough(_ ids: [String]) {
    for id in ids {
      let frame = see(id).frame
      XCTAssertGreaterThanOrEqual(frame.width, 43.5, "\(id) is \(frame.width) pt wide")
      XCTAssertGreaterThanOrEqual(frame.height, 43.5, "\(id) is \(frame.height) pt high")
    }
  }

  // MARK: checks

  func test01Tabs() {
    start()
    says("home-heading-note", "repairs are open")
    for tab in tabs {
      go(tab)
      XCTAssertTrue(see("tab-\(tab)").isSelected, tab)
      shot("\(tab)-light")
    }
    bigEnough(tabs.map { "tab-\($0)" })
  }

  func test02HomeOpensARepair() {
    start()
    app.descendants(matching: .button).matching(NSPredicate(format: "identifier BEGINSWITH 'home-list-item-'")).firstMatch.tap()
    see("repair-heading")
    Thread.sleep(forTimeInterval: 0.6)
    shot("repair-light")
    app.navigationBars.buttons.firstMatch.tap()
    see("repairs-heading")
  }

  func test03ListAndFilter() {
    start("repairs")
    says("repairs-heading-note", "7 repairs")
    see("filter").tap()
    sheetOpen("filter-show")
    shot("filter-sheet")
    bigEnough(["filter-status-all", "filter-status-done", "filter-urgent", "filter-clear", "filter-show"])
    see("filter-status-done").tap()
    says("filter-show", "Show 2 repairs")
    see("filter-show").tap()
    sheetGone("filter-show")
    until("only the 2 that are done") { self.rows().count == 2 }
    shot("list-filtered")
    see("filter").tap()
    sheetOpen("filter-show")
    see("filter-clear").tap()
    see("filter-show").tap()
    sheetGone("filter-show")
    let top = see("repairs-heading").coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5))
    top.press(forDuration: 0.05, thenDragTo: top.withOffset(CGVector(dx: 0, dy: 400)))
    Thread.sleep(forTimeInterval: 1.5)
    says("repairs-heading-note", "7 repairs")
  }

  func test04Form() {
    start("report")
    reach("report-send").tap()
    see("report-title-error")
    aboveKeyboard("report-title")
    shot("form-missing")
    see("report-title").tap()
    type("Lamp", "report-title")
    reach("report-room").tap()
    type("999", "report-room")
    reach("report-details").tap()
    type("Dark", "report-details")
    shot("form-keyboard")
    reach("report-email").tap()
    aboveKeyboard("report-email")
    shot("form-last-field")
    reach("report-send").tap()
    see("report-room-error")
    Thread.sleep(forTimeInterval: 0.6)
    shot("form-server-error")
    see("report-room").tap()
    for _ in 0..<3 { see("report-room").typeText(XCUIKeyboardKey.delete.rawValue) }
    type("103", "report-room")
    reach("report-send").tap()
    see("report-see")
    shot("form-sent")
    see("report-see").tap()
    says("repair-heading", "Lamp")
  }

  func test05FinishAndDelete() {
    start("repairs")
    let row = rows().matching(NSPredicate(format: "label BEGINSWITH 'Lamp'")).firstMatch
    XCTAssertTrue(row.waitForExistence(timeout: 15), "The report is not in the list")
    row.tap()
    see("repair-finish").tap()
    until("done") { !self.part("repair-finish").exists }
    see("repair-delete").tap()
    sheetOpen("delete-yes")
    shot("delete-sheet")
    see("delete-no").tap()
    sheetGone("delete-no")
    see("repair-delete").tap()
    sheetOpen("delete-yes")
    see("delete-yes").tap()
    says("repairs-heading-note", "7 repairs")
  }

  func test06Dark() {
    start("settings")
    see("theme-item-dark").tap()
    until("dark selected") { self.part("theme-item-dark").isSelected }
    shot("settings-chosen-dark")
    see("theme-item-system").tap()
    phone("dark")
    defer { phone("light") }
    Thread.sleep(forTimeInterval: 0.6)
    for tab in tabs {
      go(tab)
      shot("\(tab)-dark")
    }
    go("repairs")
    rows().firstMatch.tap()
    see("repair-delete").tap()
    sheetOpen("delete-yes")
    shot("delete-sheet-dark")
  }

  func test07LargeText() {
    for (size, name) in [("UICTContentSizeCategoryXXXL", "xxxl"), ("UICTContentSizeCategoryAccessibilityXXXL", "ax5")] {
      start(nil, ["-UIPreferredContentSizeCategoryName", size])
      for tab in tabs {
        go(tab)
        let heading = see("\(tab)-heading").frame
        XCTAssertGreaterThanOrEqual(heading.minX, 0, tab)
        XCTAssertLessThanOrEqual(heading.maxX, app.frame.maxX, "\(tab) runs off the side at \(name)")
        shot("\(tab)-text-\(name)")
      }
      go("report")
      _ = reach("report-send")
      go("repairs")
      see("filter").tap()
      sheetOpen("filter-show")
      XCTAssertTrue(see("filter-show").isHittable, "The Sheet's button is out of reach at \(name)")
      shot("filter-sheet-text-\(name)")
    }
  }
}
