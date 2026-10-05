package ai.aguard.android.share.core

import org.json.JSONArray
import org.json.JSONObject

object PolicySnapshotJsonCodec {
  fun parseVerificationKeys(json: String): List<PolicyVerificationKey> {
    val trimmed = json.trim()
    val array = if (trimmed.startsWith("{")) {
      JSONObject(trimmed).optJSONArray("verificationKeys") ?: JSONArray()
    } else {
      JSONArray(trimmed)
    }

    return (0 until array.length()).map { index ->
      val key = array.getJSONObject(index)
      PolicyVerificationKey(
        keyId = key.getString("keyId"),
        algorithm = key.getString("algorithm"),
        publicKey = key.getString("publicKey"),
      )
    }
  }

  fun parseSignedPolicySnapshot(json: String): SignedPolicySnapshot {
    val root = JSONObject(json)
    val snapshot = root.optJSONObject("signedSnapshot") ?: root
    val payload = snapshot.getJSONObject("payload")

    return SignedPolicySnapshot(
      keyId = snapshot.getString("keyId"),
      algorithm = snapshot.getString("algorithm"),
      payload = PolicySnapshotPayload(
        policyId = payload.getString("policyId"),
        familyId = payload.getString("familyId"),
        childProfileId = payload.getString("childProfileId"),
        deviceId = payload.getString("deviceId"),
        assignmentId = payload.getString("assignmentId"),
        policyVersion = payload.getString("policyVersion"),
        versionNumber = payload.getLong("versionNumber"),
        issuedAt = payload.getString("issuedAt"),
        effectiveAt = payload.getString("effectiveAt"),
        expiresAt = payload.optionalString("expiresAt"),
        policyStatus = payload.getString("policyStatus"),
        assignmentStatus = payload.getString("assignmentStatus"),
        revoked = payload.getBoolean("revoked"),
        controlLevel = payload.getString("controlLevel"),
        locked = payload.getBoolean("locked"),
        categories = payload.optJSONArray("categories").strings(),
        rules = payload.optJSONArray("rules").rules(),
      ),
      signature = snapshot.getString("signature"),
    )
  }

  private fun JSONArray?.strings(): List<String> {
    if (this == null) {
      return emptyList()
    }
    return (0 until length()).map { index -> getString(index) }
  }

  private fun JSONArray?.rules(): List<PolicySnapshotRule> {
    if (this == null) {
      return emptyList()
    }
    return (0 until length()).map { index ->
      val rule = getJSONObject(index)
      PolicySnapshotRule(
        id = rule.getString("id"),
        type = rule.getString("type"),
        value = rule.getString("value"),
        normalizedValue = rule.getString("normalizedValue"),
        action = rule.getString("action"),
        threshold = rule.optionalDouble("threshold"),
        priority = rule.optionalInt("priority"),
        enabled = rule.optBoolean("enabled", true),
        platformScope = rule.optJSONArray("platformScope").strings(),
      )
    }
  }

  private fun JSONObject.optionalString(key: String): String? {
    return if (has(key) && !isNull(key)) getString(key) else null
  }

  private fun JSONObject.optionalDouble(key: String): Double? {
    return if (has(key) && !isNull(key)) getDouble(key) else null
  }

  private fun JSONObject.optionalInt(key: String): Int? {
    return if (has(key) && !isNull(key)) getInt(key) else null
  }
}
