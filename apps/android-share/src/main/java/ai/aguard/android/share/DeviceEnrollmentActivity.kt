package ai.aguard.android.share

import ai.aguard.android.share.storage.AndroidKeystoreCredentialCipher
import ai.aguard.android.share.storage.SecureDeviceCredentialStore
import ai.aguard.android.share.storage.SharedPreferencesKeyValueStore
import ai.aguard.android.share.storage.SharedPreferencesVerifiedPolicyCache
import ai.aguard.android.share.sync.DevicePolicySyncStatus
import ai.aguard.android.share.sync.DeviceProtectionSyncManager
import ai.aguard.android.share.sync.HttpDeviceProtectionApi
import ai.aguard.android.share.sync.RedeemEnrollmentInput
import android.app.Activity
import android.graphics.Color
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

class DeviceEnrollmentActivity : Activity() {
  private lateinit var statusView: TextView
  private lateinit var serverUrlInput: EditText
  private lateinit var enrollmentIdInput: EditText
  private lateinit var codeInput: EditText
  private lateinit var deviceNameInput: EditText

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    render()
  }

  private fun render() {
    val preferences = getSharedPreferences("aguard.share.config", MODE_PRIVATE)
    serverUrlInput = input("Server URL").apply {
      setText(intent.getStringExtra(EXTRA_BACKEND_URL) ?: preferences.getString(KEY_BACKEND_URL, "").orEmpty())
    }
    enrollmentIdInput = input("Enrollment ID").apply {
      setText(intent.getStringExtra(EXTRA_ENROLLMENT_ID).orEmpty())
    }
    codeInput = input("One-time code").apply {
      setText(intent.getStringExtra(EXTRA_ONE_TIME_CODE).orEmpty())
    }
    deviceNameInput = input("Device name").apply {
      setText(intent.getStringExtra(EXTRA_DEVICE_NAME) ?: defaultDeviceName())
    }
    statusView = TextView(this).apply {
      text = "Set up AGuard protection on this device."
      textSize = 16f
      setTextColor(Color.rgb(52, 64, 84))
      gravity = Gravity.CENTER
      setPadding(0, 20, 0, 20)
    }

    val enrollButton = Button(this).apply {
      text = "Set up protection"
      setOnClickListener { enroll() }
    }

    val container = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(40, 56, 40, 40)
      addView(TextView(this@DeviceEnrollmentActivity).apply {
        text = "AGuard"
        textSize = 28f
        setTextColor(Color.rgb(16, 24, 40))
        gravity = Gravity.CENTER
      })
      addView(statusView)
      addView(serverUrlInput)
      addView(enrollmentIdInput)
      addView(codeInput)
      addView(deviceNameInput)
      addView(enrollButton)
    }

    setContentView(ScrollView(this).apply { addView(container) })
  }

  private fun enroll() {
    val serverUrl = serverUrlInput.text.toString().trim()
    val enrollmentId = enrollmentIdInput.text.toString().trim()
    val oneTimeCode = codeInput.text.toString().trim()
    val deviceName = deviceNameInput.text.toString().trim().ifBlank { defaultDeviceName() }

    if (serverUrl.isBlank() || enrollmentId.isBlank() || oneTimeCode.isBlank()) {
      statusView.text = "Enter the setup details from the parent account."
      return
    }

    statusView.text = "Setting up protection..."
    Thread {
      val policyPreferences = getSharedPreferences("aguard.share.policy", MODE_PRIVATE)
      val manager = DeviceProtectionSyncManager(
        api = HttpDeviceProtectionApi(serverUrl),
        credentialStore = SecureDeviceCredentialStore(
          store = SharedPreferencesKeyValueStore(
            getSharedPreferences("aguard.share.credentials", MODE_PRIVATE),
          ),
          cipher = AndroidKeystoreCredentialCipher(),
        ),
        policyCache = SharedPreferencesVerifiedPolicyCache(policyPreferences),
      )
      val result = manager.redeemEnrollmentAndSync(
        RedeemEnrollmentInput(
          enrollmentId = enrollmentId,
          oneTimeCode = oneTimeCode,
          deviceName = deviceName,
        ),
      )
      if (result.synced) {
        getSharedPreferences("aguard.share.config", MODE_PRIVATE)
          .edit()
          .putString(KEY_BACKEND_URL, serverUrl)
          .apply()
      }
      runOnUiThread {
        statusView.text = messageFor(result.status)
      }
    }.start()
  }

  private fun input(hint: String): EditText {
    return EditText(this).apply {
      this.hint = hint
      setSingleLine(true)
      textSize = 16f
    }
  }

  private fun defaultDeviceName(): String {
    val androidId = Settings.Secure.getString(contentResolver, Settings.Secure.ANDROID_ID)
      ?.takeLast(4)
      ?: "device"
    return "Android $androidId"
  }

  private fun messageFor(status: DevicePolicySyncStatus): String {
    return when (status) {
      DevicePolicySyncStatus.SYNCED -> "Protection is set up on this device."
      DevicePolicySyncStatus.MISSING_CREDENTIAL,
      DevicePolicySyncStatus.EXPIRED_CREDENTIAL,
      DevicePolicySyncStatus.CORRUPTED_CREDENTIAL,
      DevicePolicySyncStatus.INVALID_CREDENTIAL,
      -> "Unable to verify protection state. Check the setup code and try again."
      DevicePolicySyncStatus.NETWORK_UNAVAILABLE -> "Unable to connect. Protection will work after setup completes."
      DevicePolicySyncStatus.POLICY_REJECTED -> "Unable to verify protection state."
    }
  }

  companion object {
    const val EXTRA_BACKEND_URL = "ai.aguard.extra.BACKEND_URL"
    const val EXTRA_ENROLLMENT_ID = "ai.aguard.extra.ENROLLMENT_ID"
    const val EXTRA_ONE_TIME_CODE = "ai.aguard.extra.ONE_TIME_CODE"
    const val EXTRA_DEVICE_NAME = "ai.aguard.extra.DEVICE_NAME"
    private const val KEY_BACKEND_URL = "backend_url"
  }
}
