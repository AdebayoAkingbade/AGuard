package ai.aguard.android.share.keyboard

import ai.aguard.android.share.auth.LocalOnlyAuthSessionProvider
import ai.aguard.android.share.core.DefaultSharePolicy
import ai.aguard.android.share.core.FilterAction
import ai.aguard.android.share.core.KeyboardFieldMetadata
import ai.aguard.android.share.core.KeyboardInputSnapshot
import ai.aguard.android.share.core.KeyboardProtectionEngine
import ai.aguard.android.share.core.SensitiveInputDetector
import ai.aguard.android.share.storage.SharedPreferencesPolicyRepository
import android.inputmethodservice.InputMethodService
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.View
import android.view.inputmethod.EditorInfo
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView

class AGuardKeyboardService : InputMethodService() {
  private val handler = Handler(Looper.getMainLooper())
  private var warningPanel: LinearLayout? = null
  private lateinit var protectionEngine: KeyboardProtectionEngine
  private var sensitiveInput = true
  private var lastTextLength = 0

  private val evaluationRunnable = Runnable {
    evaluateCurrentBuffer()
  }

  override fun onCreate() {
    super.onCreate()
    protectionEngine = KeyboardProtectionEngine(
      policyRepository = SharedPreferencesPolicyRepository(
        preferences = getSharedPreferences("aguard.share.policy", MODE_PRIVATE),
        defaultPolicy = DefaultSharePolicy.activePolicy(),
        authSessionProvider = LocalOnlyAuthSessionProvider,
      ),
    )
  }

  override fun onStartInput(attribute: EditorInfo?, restarting: Boolean) {
    super.onStartInput(attribute, restarting)
    lastTextLength = 0
    sensitiveInput = SensitiveInputDetector.isSensitive(metadataFromEditorInfo(attribute))
    hideWarning()
  }

  override fun onFinishInput() {
    handler.removeCallbacks(evaluationRunnable)
    lastTextLength = 0
    sensitiveInput = true
    hideWarning()
    super.onFinishInput()
  }

  override fun onDestroy() {
    handler.removeCallbacks(evaluationRunnable)
    lastTextLength = 0
    sensitiveInput = true
    warningPanel = null
    super.onDestroy()
  }

  override fun onCreateInputView(): View {
    return LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(8, 8, 8, 8)
      addView(createWarningPanel())
      addView(keyRow("qwertyuiop"))
      addView(keyRow("asdfghjkl"))
      addView(keyRow("zxcvbnm"))
      addView(controlRow())
    }
  }

  private fun createWarningPanel(): LinearLayout {
    val message = TextView(this).apply {
      tag = WARNING_TEXT_TAG
      textSize = 16f
      gravity = Gravity.CENTER
      setPadding(8, 8, 8, 8)
    }
    val actions = LinearLayout(this).apply {
      gravity = Gravity.CENTER
      orientation = LinearLayout.HORIZONTAL
      addView(actionButton("Go back") {
        currentInputConnection?.deleteSurroundingText(lastTextLength, 0)
        lastTextLength = 0
        hideWarning()
      })
      addView(actionButton("Continue") {
        hideWarning()
      }.apply { tag = CONTINUE_BUTTON_TAG })
    }

    return LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      visibility = View.GONE
      setPadding(8, 8, 8, 8)
      addView(message)
      addView(actions)
      warningPanel = this
    }
  }

  private fun keyRow(keys: String): LinearLayout {
    return LinearLayout(this).apply {
      gravity = Gravity.CENTER
      orientation = LinearLayout.HORIZONTAL
      keys.forEach { key ->
        addView(actionButton(key.toString()) {
          commitKey(key.toString())
        })
      }
    }
  }

  private fun controlRow(): LinearLayout {
    return LinearLayout(this).apply {
      gravity = Gravity.CENTER
      orientation = LinearLayout.HORIZONTAL
      addView(actionButton("Space") { commitKey(" ") })
      addView(actionButton("Back") {
        currentInputConnection?.deleteSurroundingText(1, 0)
        if (!sensitiveInput) {
          scheduleEvaluation()
        }
      })
      addView(actionButton("Go") {
        currentInputConnection?.performEditorAction(EditorInfo.IME_ACTION_GO)
      })
    }
  }

  private fun commitKey(value: String) {
    currentInputConnection?.commitText(value, 1)
    if (sensitiveInput) {
      return
    }
    scheduleEvaluation()
  }

  private fun scheduleEvaluation() {
    handler.removeCallbacks(evaluationRunnable)
    handler.postDelayed(evaluationRunnable, KEYBOARD_DEBOUNCE_MS)
  }

  private fun evaluateCurrentBuffer() {
    if (sensitiveInput) {
      hideWarning()
      return
    }
    val currentText = currentInputConnection
      ?.getTextBeforeCursor(MAX_QUERY_CHARS, 0)
      ?.toString()
      .orEmpty()
    lastTextLength = currentText.length
    val result = protectionEngine.evaluate(
      KeyboardInputSnapshot(
        text = currentText,
        metadata = metadataFromEditorInfo(currentInputEditorInfo),
        nowEpochMillis = System.currentTimeMillis(),
      ),
    )
    if (result.action == FilterAction.ALLOW || result.message == null) {
      hideWarning()
      return
    }
    showWarning(result.message, result.showContinue)
  }

  private fun showWarning(message: String, showContinue: Boolean) {
    val panel = warningPanel ?: return
    val text = panel.findViewWithTag<TextView>(WARNING_TEXT_TAG)
    val continueButton = panel.findViewWithTag<Button>(CONTINUE_BUTTON_TAG)
    text.text = "🛡️ AGuard\n\n$message"
    continueButton.visibility = if (showContinue) View.VISIBLE else View.GONE
    panel.visibility = View.VISIBLE
  }

  private fun hideWarning() {
    warningPanel?.visibility = View.GONE
  }

  private fun actionButton(label: String, action: () -> Unit): Button {
    return Button(this).apply {
      text = label
      setOnClickListener { action() }
    }
  }

  private fun metadataFromEditorInfo(info: EditorInfo?): KeyboardFieldMetadata {
    return KeyboardFieldMetadata(
      packageName = info?.packageName,
      inputType = info?.inputType,
      hintText = info?.hintText?.toString(),
      fieldId = info?.fieldName,
      autofillHints = emptyList(),
    )
  }

  private companion object {
    const val KEYBOARD_DEBOUNCE_MS = 250L
    const val MAX_QUERY_CHARS = 512
    const val WARNING_TEXT_TAG = "aguard.keyboard.warning_text"
    const val CONTINUE_BUTTON_TAG = "aguard.keyboard.continue_button"
  }
}
