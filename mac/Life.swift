// Life.app: asks for the Mac password, starts the server, shows the pages in a window, and stops everything on quit.
import Cocoa
import LocalAuthentication
import WebKit

let info = Bundle.main.infoDictionary!
let port = info["PlannerPort"] as! String, folder = (info["PlannerFolder"] as! String as NSString).expandingTildeInPath
let name = info["CFBundleName"] as! String
let home = URL(string: "http://localhost:\(port)/")!

final class App: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
  var window: NSWindow!, web: WKWebView!, server: Process?, pipe = Pipe(), leaving = false

  func applicationDidFinishLaunching(_ n: Notification) {
    menus()
    #if TEST
    start()
    #else
    let c = LAContext(); var e: NSError?
    guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: &e) else { return fail("Este Mac não consegue pedir sua senha.", e?.localizedDescription ?? "") }
    c.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: "open Life") { ok, _ in
      DispatchQueue.main.async { if ok { self.start() } else { NSApp.terminate(nil) } }
    }
    #endif
  }

  func fail(_ title: String, _ text: String) {
    let a = NSAlert(); a.messageText = title; a.informativeText = text; a.runModal(); NSApp.terminate(nil)
  }

  func start() {
    let key = (0..<32).map { _ in String(format: "%02x", UInt8.random(in: 0...255)) }.joined()
    let p = Process(), out = Pipe()
    p.executableURL = URL(fileURLWithPath: "/usr/bin/python3")
    p.arguments = ["-B", Bundle.main.resourcePath! + "/app_server.py"]
    p.environment = ["PATH": "/usr/bin:/bin", "HOME": NSHomeDirectory(), "LANG": "en_US.UTF-8", "PLANNER_PORT": port, "PLANNER_FOLDER": folder, "PLANNER_KEY": key]
    p.standardInput = pipe; p.standardOutput = out; server = p
    p.terminationHandler = { _ in DispatchQueue.main.async { if !self.leaving { self.fail("O servidor do Life parou.", "Seus dados estão seguros. Abra o app de novo. Se isso se repetir, a porta \(port) pode estar em uso.") } } }
    do { try p.run() } catch { return fail("O Life não conseguiu abrir.", error.localizedDescription) }
    DispatchQueue.global().async {
      let ready = String(decoding: out.fileHandleForReading.availableData, as: UTF8.self).contains("READY")
      DispatchQueue.main.async { if ready { self.show(key) } }
    }
  }

  func show(_ key: String) {
    web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
    web.navigationDelegate = self; web.uiDelegate = self
    window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 860), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = name; window.contentView = web; window.isReleasedWhenClosed = false
    window.minSize = NSSize(width: 420, height: 480); window.center(); window.setFrameAutosaveName("main")
    window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true)
    let c = HTTPCookie(properties: [.name: "planner_key", .value: key, .domain: "localhost", .path: "/", HTTPCookiePropertyKey("HttpOnly"): "TRUE", .sameSitePolicy: "strict"])!
    web.configuration.websiteDataStore.httpCookieStore.setCookie(c) { self.web.load(URLRequest(url: home)) }
  }

  /* ---- the window: only Life opens here. Other links go to the Chrome profile whose folder is named in chrome-profile, in the data folder; without it, to the default browser ---- */
  func openOutside(_ u: URL) {
    guard u.scheme == "https" else { return }
    let text = (try? String(contentsOfFile: folder + "/chrome-profile", encoding: .utf8)) ?? ""
    let profile = (text.components(separatedBy: .newlines).first ?? "").trimmingCharacters(in: .whitespaces)
    guard !profile.isEmpty, let chrome = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.google.Chrome") else { NSWorkspace.shared.open(u); return }
    let p = Process(); p.executableURL = URL(fileURLWithPath: "/usr/bin/open")
    p.arguments = ["-na", chrome.path, "--args", "--profile-directory=" + profile, u.absoluteString]
    #if TEST
    print("OPEN", p.arguments!)
    #else
    do { try p.run() } catch { NSWorkspace.shared.open(u) }
    #endif
  }
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler done: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url else { return done(.cancel) }
    if a.shouldPerformDownload || u.scheme == "blob" { return done(.download) }
    if u.host == home.host && u.port == home.port || u.scheme == "about" { return done(.allow) }
    openOutside(u)
    done(.cancel)
  }
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? {
    if let u = a.request.url { openOutside(u) }
    return nil
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.load(URLRequest(url: home)) }
  func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping () -> Void) {
    let a = NSAlert(); a.messageText = m; a.runModal(); done()
  }
  func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping ([URL]?) -> Void) {
    let o = NSOpenPanel(); o.beginSheetModal(for: window) { done($0 == .OK ? o.urls : nil) }
  }
  func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
  func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename s: String, completionHandler done: @escaping (URL?) -> Void) {
    let o = NSSavePanel(); o.nameFieldStringValue = s
    o.beginSheetModal(for: window) { r in
      if r == .OK, let u = o.url { try? FileManager.default.removeItem(at: u); done(u) } else { done(nil) }   // the panel has asked before replacing
    }
  }

  /* ---- quitting: the last changes are saved and sent first, for at most 6 seconds ---- */
  func applicationShouldTerminateAfterLastWindowClosed(_ s: NSApplication) -> Bool { true }
  func applicationShouldTerminate(_ s: NSApplication) -> NSApplication.TerminateReply {
    if leaving { return .terminateLater }
    leaving = true
    guard let web = web else { stop(); return .terminateNow }
    var over = false
    let end = { if !over { over = true; self.stop(); s.reply(toApplicationShouldTerminate: true) } }
    web.callAsyncJavaScript("const s=await import('/js/sync.js');await new Promise(r=>setTimeout(r,900));await s.syncNow();await new Promise(r=>setTimeout(r,300))", arguments: [:], in: nil, in: .page) { _ in end() }
    DispatchQueue.main.asyncAfter(deadline: .now() + 6) { end() }
    return .terminateLater
  }
  func stop() { if let p = server, p.isRunning { p.terminate() } }
  func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows v: Bool) -> Bool { window?.makeKeyAndOrderFront(nil); return true }

  @objc func reload() { web?.reload() }
  @objc func bigger() { web?.pageZoom = min(2, web.pageZoom + 0.1) }
  @objc func smaller() { web?.pageZoom = max(0.6, web.pageZoom - 0.1) }
  @objc func actual() { web?.pageZoom = 1 }
  func menus() {
    let bar = NSMenu()
    func menu(_ t: String, _ items: [(String, Selector, String)?]) -> NSMenu {
      let m = NSMenu(title: t), i = NSMenuItem(); i.submenu = m; bar.addItem(i)
      for x in items { if let x = x { m.addItem(withTitle: x.0, action: x.1, keyEquivalent: x.2) } else { m.addItem(.separator()) } }
      return m
    }
    _ = menu(name, [("Sobre o " + name, #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""), nil, ("Ocultar o " + name, #selector(NSApplication.hide(_:)), "h"), nil, ("Encerrar o " + name, #selector(NSApplication.terminate(_:)), "q")])
    _ = menu("Editar", [("Desfazer", Selector(("undo:")), "z"), ("Refazer", Selector(("redo:")), "Z"), nil, ("Recortar", #selector(NSText.cut(_:)), "x"), ("Copiar", #selector(NSText.copy(_:)), "c"), ("Colar", #selector(NSText.paste(_:)), "v"), ("Selecionar Tudo", #selector(NSText.selectAll(_:)), "a")])
    _ = menu("Visualizar", [("Recarregar", #selector(reload), "r"), nil, ("Tamanho Real", #selector(actual), "0"), ("Ampliar", #selector(bigger), "="), ("Reduzir", #selector(smaller), "-")])
    NSApp.windowsMenu = menu("Janela", [("Minimizar", #selector(NSWindow.performMiniaturize(_:)), "m"), ("Zoom", #selector(NSWindow.performZoom(_:)), ""), ("Fechar", #selector(NSWindow.performClose(_:)), "w")])
    NSApp.mainMenu = bar
  }

  #if TEST
  // Built only by "build.sh test": no password, made-up folder. Runs a script in the page, prints its answer, saves a picture, quits.
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    let env = ProcessInfo.processInfo.environment
    guard let js = env["TEST_JS"].flatMap({ try? String(contentsOfFile: $0, encoding: .utf8) }) else { return }
    w.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
      switch r { case .success(let v): print("RESULT", v); case .failure(let e): print("FAILED", (e as NSError).userInfo) }
      w.takeSnapshot(with: nil) { i, _ in
        if let t = i?.tiffRepresentation, let p = env["TEST_PNG"] { try? NSBitmapImageRep(data: t)!.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: p)) }
        fflush(stdout); NSApp.terminate(nil)
      }
    }
  }
  #endif
}

let app = NSApplication.shared, delegate = App()
app.setActivationPolicy(.regular); app.delegate = delegate; app.run()
