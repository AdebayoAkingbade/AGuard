package ai.aguard.android.share

import ai.aguard.android.share.core.AiUnavailableClassifier
import ai.aguard.android.share.core.CachedPolicyRepository
import ai.aguard.android.share.core.FeedbackReason
import ai.aguard.android.share.core.FeedbackVote
import ai.aguard.android.share.core.FilterAction
import ai.aguard.android.share.core.ProtectionDecision
import ai.aguard.android.share.core.ProtectionDecisionCoordinator
import ai.aguard.android.share.core.ShareIntentContract
import ai.aguard.android.share.core.SharePayloadParser
import ai.aguard.android.share.storage.SharedPreferencesFeedbackStore
import ai.aguard.android.share.storage.SharedPreferencesVerifiedPolicyRepository
import android.app.Activity
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

class ShareProtectionActivity : Activity() {
  private val parser = SharePayloadParser()
  private val coordinator: ProtectionDecisionCoordinator by lazy { buildCoordinator() }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    renderChecking()
    handleShareIntent(intent)
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    renderChecking()
    handleShareIntent(intent)
  }

  private fun handleShareIntent(intent: Intent?) {
    val input = ShareIntentContract.fromAndroidIntent(
      intent = intent,
      callingPackageName = callingPackage,
      referrer = referrer,
    )
    val payloadResult = parser.parse(input)

    payloadResult.error?.let { error ->
      renderMessage(
        title = "AGuard could not check this",
        body = error.userMessage,
        primary = "Go back",
        primaryAction = { finish() },
      )
      return
    }

    val payload = payloadResult.payload
    if (payload == null) {
      renderMessage(
        title = "AGuard could not check this",
        body = "No shared text was available.",
        primary = "Go back",
        primaryAction = { finish() },
      )
      return
    }

    val decision = coordinator.evaluate(payload)
    renderDecision(decision) { vote, reason ->
      coordinator.recordFeedback(decision, vote, reason)
      renderMessage(
        title = "Thanks for the feedback",
        body = "AGuard saved privacy-safe feedback without storing the shared text.",
        primary = "Done",
        primaryAction = { finish() },
      )
    }
  }

  private fun buildCoordinator(): ProtectionDecisionCoordinator {
    val policyRepository = CachedPolicyRepository(
      SharedPreferencesVerifiedPolicyRepository(
        preferences = getSharedPreferences("aguard.share.policy", MODE_PRIVATE),
      ),
    )
    val feedbackStore = SharedPreferencesFeedbackStore(
      preferences = getSharedPreferences("aguard.share.feedback", MODE_PRIVATE),
    )
    return ProtectionDecisionCoordinator(
      policyRepository = policyRepository,
      aiClassifier = AiUnavailableClassifier,
      feedbackStore = feedbackStore,
    )
  }

  private fun renderChecking() {
    setContentView(
      baseLayout(
        title = "AGuard",
        body = "Checking...",
      ),
    )
  }

  private fun renderDecision(
    decision: ProtectionDecision,
    onFeedback: (FeedbackVote, FeedbackReason?) -> Unit,
  ) {
    val actions = actionsForDecision(decision)
    val feedback = if (shouldShowFeedback(decision)) {
      LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(0, 32, 0, 0)
        addView(sectionLabel("Was AGuard right?"))
        addView(horizontalActions(
          actionButton("👍 Yes") { onFeedback(FeedbackVote.CORRECT, null) },
          actionButton("👎 No") { renderIncorrectFeedback(decision, onFeedback) },
        ))
      }
    } else {
      null
    }

    setContentView(
      baseLayout(
        title = decision.title,
        body = bodyForDecision(decision),
        state = stateForDecision(decision),
        actions = actions,
        footer = feedback,
      ),
    )
  }

  private fun actionsForDecision(decision: ProtectionDecision): List<View> {
    return when (decision.action) {
      FilterAction.ALLOW -> listOf(actionButton("Done") {
        setResult(RESULT_OK)
        finish()
      })
      FilterAction.WARN,
      FilterAction.SHOW_LESS,
      FilterAction.BLUR,
      -> listOf(
        actionButton("Go back") {
          setResult(RESULT_CANCELED)
          finish()
        },
        actionButton("Continue") {
          setResult(RESULT_OK)
          finish()
        },
      )
      FilterAction.BLOCK -> listOf(actionButton("Go back") {
        setResult(RESULT_CANCELED)
        finish()
      })
    }
  }

  private fun shouldShowFeedback(decision: ProtectionDecision): Boolean {
    return !(decision.childDevice && decision.action == FilterAction.BLOCK)
  }

  private fun bodyForDecision(decision: ProtectionDecision): String {
    return listOfNotNull(
      decision.userExplanation.takeIf { it.isNotBlank() },
      decision.lockedPolicyMessage,
    ).joinToString(separator = "\n\n")
  }

  private fun stateForDecision(decision: ProtectionDecision): String? {
    return if (decision.offline) {
      decision.policyStateMessage
    } else {
      null
    }
  }

  private fun renderIncorrectFeedback(
    decision: ProtectionDecision,
    onFeedback: (FeedbackVote, FeedbackReason?) -> Unit,
  ) {
    val reasons = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      addView(actionButton("Wrong category") {
        onFeedback(FeedbackVote.INCORRECT, FeedbackReason.WRONG_CATEGORY)
      })
      addView(actionButton("Should have been allowed") {
        onFeedback(FeedbackVote.INCORRECT, FeedbackReason.SHOULD_HAVE_ALLOWED)
      })
      addView(actionButton("Should have been blocked") {
        onFeedback(FeedbackVote.INCORRECT, FeedbackReason.SHOULD_HAVE_BLOCKED)
      })
      addView(actionButton("Other") {
        onFeedback(FeedbackVote.INCORRECT, FeedbackReason.OTHER)
      })
      addView(actionButton("Cancel") {
        renderDecision(decision, onFeedback)
      })
    }

    setContentView(
      baseLayout(
        title = "What was incorrect?",
        body = "Choose a privacy-safe reason. AGuard will not store the shared text.",
        footer = reasons,
      ),
    )
  }

  private fun renderMessage(
    title: String,
    body: String,
    primary: String,
    primaryAction: () -> Unit,
  ) {
    setContentView(
      baseLayout(
        title = title,
        body = body,
        actions = listOf(actionButton(primary, primaryAction)),
      ),
    )
  }

  private fun baseLayout(
    title: String,
    body: String,
    state: String? = null,
    actions: List<View> = emptyList(),
    footer: View? = null,
  ): ScrollView {
    val container = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      setPadding(40, 56, 40, 40)
      setBackgroundColor(Color.rgb(247, 248, 251))
    }

    container.addView(TextView(this).apply {
      text = title
      textSize = 28f
      setTextColor(Color.rgb(16, 24, 40))
      gravity = Gravity.CENTER
    })
    if (body.isNotBlank()) {
      container.addView(TextView(this).apply {
        text = body
        textSize = 18f
        setTextColor(Color.rgb(52, 64, 84))
        gravity = Gravity.CENTER
        setPadding(0, 24, 0, 0)
      })
    }
    if (state != null) {
      container.addView(TextView(this).apply {
        text = state
        textSize = 14f
        setTextColor(Color.rgb(71, 84, 103))
        gravity = Gravity.CENTER
        setPadding(0, 20, 0, 0)
      })
    }
    if (actions.isNotEmpty()) {
      container.addView(horizontalActions(*actions.toTypedArray()))
    }
    footer?.let(container::addView)

    return ScrollView(this).apply {
      addView(container)
    }
  }

  private fun horizontalActions(vararg views: View): LinearLayout {
    return LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER
      setPadding(0, 28, 0, 0)
      views.forEach { addView(it) }
    }
  }

  private fun actionButton(label: String, action: () -> Unit): Button {
    return Button(this).apply {
      text = label
      setOnClickListener { action() }
    }
  }

  private fun sectionLabel(label: String): TextView {
    return TextView(this).apply {
      text = label
      textSize = 16f
      setTextColor(Color.rgb(52, 64, 84))
      gravity = Gravity.CENTER
    }
  }
}
