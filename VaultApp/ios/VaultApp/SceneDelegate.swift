import React
import React_RCTAppDelegate
import ReactAppDependencyProvider
import UIKit

/// Lies over the app without taking the typing or the pickers away from it.
private final class Cover: UIWindow {
  override var canBecomeKey: Bool { false }
}

class SceneDelegate: RCTDefaultReactNativeFactoryDelegate, UIWindowSceneDelegate {
  var window: UIWindow?
  var reactNativeFactory: RCTReactNativeFactory?
  private var cover: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else {
      return
    }

    // Shared from another app while Oritra was not running.
    Arrival.receive(connectionOptions.urlContexts.map(\.url))
    Arrival.tidy()
    VaultStore.keepOutOfCloud()

    dependencyProvider = RCTAppDependencyProvider()
    reactNativeFactory = RCTReactNativeFactory(delegate: self)
    window = UIWindow(windowScene: windowScene)
    
    #if DEBUG
    let devMenuConfiguration = RCTDevMenuConfiguration(
      devMenuEnabled: true,
      shakeGestureEnabled: true,
      keyboardShortcutsEnabled: true
    )
    reactNativeFactory?.devMenuConfiguration = devMenuConfiguration
    #endif
    
    reactNativeFactory?.startReactNative(
      withModuleName: "VaultApp",
      in: window,
      connectionOptions: connectionOptions
    )
  }

  func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    Arrival.receive(URLContexts.map(\.url))
  }

  /// iOS shows and keeps a picture of the app in its list of open apps. It may not show papers.
  func sceneWillResignActive(_ scene: UIScene) {
    if !vaultIsAsking { hide(scene) }
  }

  private func hide(_ scene: UIScene) {
    guard let scene = scene as? UIWindowScene, cover == nil else { return }
    let cover = Cover(windowScene: scene)
    cover.rootViewController =
      UIStoryboard(name: "LaunchScreen", bundle: nil).instantiateInitialViewController()
    cover.windowLevel = .alert + 1
    cover.isHidden = false
    self.cover = cover
  }

  func sceneDidBecomeActive(_ scene: UIScene) {
    cover?.isHidden = true
    cover = nil
  }

  func sceneDidEnterBackground(_ scene: UIScene) {
    hide(scene)
    VaultStore.keepOutOfCloud()
  }

  /// Leaves the launch screen underneath the app until the in-app splash covers it, so that
  /// nothing blinks in between. (React Native drops its own `loadingView` too early for this.)
  override func customize(_ rootView: RCTRootView) {
    super.customize(rootView)
    RCTStatusBarAppearance.setStyle(.lightContent, animated: false)
    guard let launch = UIStoryboard(name: "LaunchScreen", bundle: nil)
      .instantiateInitialViewController()?.view else {
      return
    }
    launch.frame = rootView.bounds
    launch.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    rootView.backgroundColor = launch.backgroundColor
    rootView.insertSubview(launch, at: 0)
  }

  override func bundleURL() -> URL? {
    #if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    #else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
    #endif
  }
}
