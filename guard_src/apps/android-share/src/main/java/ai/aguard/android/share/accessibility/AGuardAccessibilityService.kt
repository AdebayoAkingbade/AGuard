package ai.aguard.android.share.accessibility

import ai.aguard.android.share.auth.LocalOnlyAuthSessionProvider
import ai.aguard.android.share.core.AccessibilityNodeSnapshot
import ai.aguard.android.share.core.AccessibilityProtectionEngine
import ai.aguard.android.share.core.AccessibilityProtectionResult
import ai.aguard.android.share.core.AccessibilityWindowSnapshot
import ai.aguard.android.share.core.DefaultSharePolicy
import ai.aguard.android.share.core.FilterAction
import ai.aguard.android.share.core.ProtectedAppCatalog
import ai.aguard.android.share.storage.SharedPreferencesPolicyRepository
import android.accessibilityservice.AccessibilityService
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class AGuardAccessibilityService : AccessibilityService() {
  private val handler = Handler(Looper.getMainLooper())
  private val supportedPackages = ProtectedAppCatalog.defaultApps.map { it.packageName }.toSet()
  private lateinit var protectionEngine: AccessibilityProtectionEngine
  private var overlayView: View? = null

  override fun onCreate() {
    super.onCreate()
    protectionEngine = AccessibilityProtectionEngine(
      policyRepository = SharedPreferencesPolicyRepository(
        preferences = getSharedPreferences("aguard.share.policy", MODE_PRIVATE),
        defaultPolicy = DefaultSharePolicy.activePolicy(),
        authSessionProvider = LocalOnlyAuthSessionProvider,
      ),
    )
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    val packageName = event?.packageName?.toString() ?: return
    handler.removeCallbacksAndMessages(null)
    if (!supportedPackages.contains(packageName) || !isSupportedEvent(event.eventType)) {
      removeOverlay()
      return
    }

    handler.postDelayed({
      val root = rootInActiveWindow ?: return@postDelayed
      val result = protectionEngine.evaluate(
        AccessibilityWindowSnapshot(
          packageName = packageName,
          eventType = event.eventType,
          root = root.toSnapshot(),
          nowEpochMillis = System.currentTimeMillis(),
        ),
      )
      applyResult(result)
    }, ACCESSIBILITY_DEBOUNCE_MS)
  }

  override fun onInterrupt() {
    handler.removeCallbacksAndMessages(null)
    removeOverlay()
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    removeOverlay()
    super.onDestroy()
  }

  private fun applyResult(result: AccessibilityProtectionResult) {
    if (!result.shouldShowOverlay || result.message == null || result.title == null) {
      removeOverlay()
      return
    }
    showOverlay(result)
  }

  private fun showOverlay(result: AccessibilityProtectionResult) {
    removeOverlay()
    val panel = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER
      setPadding(48, 48, 48, 48)
      setBackgroundColor(Color.argb(if (result.action == FilterAction.BLUR) 245 else 235, 16, 24, 40))
      addView(TextView(this@AGuardAccessibilityService).apply {
        text = "🛡️ ${result.title}\n\n${result.message}"
        textSize = 20f
        gravity = Gravity.CENTER
        setTextColor(Color.WHITE)
      })
      addView(Button(this@AGuardAccessibilityService).apply {
        text = "Go back"
        setOnClickListener {
          performGlobalAction(GLOBAL_ACTION_BACK)
          removeOverlay()
        }
      })
      if (result.showContinue) {
        addView(Button(this@AGuardAccessibilityService).apply {
          text = "Continue"
          setOnClickListener { removeOverlay() }
        })
      }
    }
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.MATCH_PARENT,
      WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
      WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
      android.graphics.PixelFormat.TRANSLUCENT,
    )
    getSystemService(WindowManager::class.java).addView(panel, params)
    overlayView = panel
  }

  private fun removeOverlay() {
    val view = overlayView ?: return
    runCatching {
      getSystemService(WindowManager::class.java).removeView(view)
    }
    overlayView = null
  }

  private fun AccessibilityNodeInfo.toSnapshot(depth: Int = 0): AccessibilityNodeSnapshot {
    if (depth >= MAX_ACCESSIBILITY_DEPTH) {
      return AccessibilityNodeSnapshot(text = text?.toString(), visibleToUser = isVisibleToUser)
    }
    val childSnapshots = mutableListOf<AccessibilityNodeSnapshot>()
    val childLimit = minOf(childCount, MAX_CHILDREN_PER_NODE)
    for (index in 0 until childLimit) {
      val child = getChild(index) ?: continue
      childSnapshots += child.toSnapshot(depth + 1)
      child.recycle()
    }
    val visibleText = text?.toString() ?: contentDescription?.toString()
    return AccessibilityNodeSnapshot(
      text = visibleText,
      visibleToUser = isVisibleToUser,
      children = childSnapshots,
    )
  }

  private fun isSupportedEvent(eventType: Int): Boolean {
    return eventType == AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED ||
      eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED ||
      eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED ||
      eventType == AccessibilityEvent.TYPE_VIEW_TEXT_CHANGED
  }

  private companion object {
    const val ACCESSIBILITY_DEBOUNCE_MS = 350L
    const val MAX_ACCESSIBILITY_DEPTH = 8
    const val MAX_CHILDREN_PER_NODE = 16
  }
}
