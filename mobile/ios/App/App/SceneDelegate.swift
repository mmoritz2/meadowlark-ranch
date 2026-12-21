import UIKit
import Capacitor

/// iOS 27 stops any app built with its SDK that has not adopted the scene life
/// cycle. The window and the game view controller come from Main.storyboard
/// (see UIApplicationSceneManifest in Info.plist); this class only passes links
/// on, because iOS no longer calls the app delegate for them.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {

    var window: UIWindow?

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        for context in URLContexts {
            _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, open: context.url, options: [:])
        }
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        _ = ApplicationDelegateProxy.shared.application(UIApplication.shared, continue: userActivity, restorationHandler: { _ in })
    }
}
