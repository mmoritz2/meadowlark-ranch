import UIKit
import Capacitor

/// The one full-screen game view. Riding keeps both thumbs near the edges of the
/// screen, so a first swipe there must reach the game instead of closing the app
/// or pulling down Notification Center. A second swipe still works as normal.
class RanchViewController: CAPBridgeViewController {

    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all }

    override var prefersStatusBarHidden: Bool { true }

    /// Menus move keyboard focus by themselves. Without this, opening one could pop
    /// up the keyboard or a list picker that nobody touched.
    override func capacitorDidLoad() {
        webView?.capacitor.setKeyboardShouldRequireUserInteraction(true)
    }
}
