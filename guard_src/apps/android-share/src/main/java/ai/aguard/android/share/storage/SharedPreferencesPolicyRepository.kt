package ai.aguard.android.share.storage

import ai.aguard.android.share.auth.AuthSessionProvider
import ai.aguard.android.share.core.PolicyLoadResult
import ai.aguard.android.share.core.PolicyAssignmentStatus
import ai.aguard.android.share.core.PolicyRepository
import ai.aguard.android.share.core.PolicyState
import ai.aguard.android.share.core.ProtectionPolicy
import android.content.SharedPreferences

class SharedPreferencesPolicyRepository(
  private val preferences: SharedPreferences,
  private val defaultPolicy: ProtectionPolicy,
  private val authSessionProvider: AuthSessionProvider,
) : PolicyRepository {
  override fun loadActivePolicy(): PolicyLoadResult {
    val state = preferences.getString(KEY_POLICY_STATE, PolicyState.ACTIVE.name)
      ?.let { runCatching { PolicyState.valueOf(it) }.getOrNull() }
      ?: PolicyState.ACTIVE
    val signedIn = authSessionProvider.currentSession().signedIn ||
      preferences.getBoolean(KEY_SIGNED_IN, false)
    val syncError = preferences.getBoolean(KEY_SYNC_ERROR, false)
    val assignmentStatus = preferences.getString(KEY_ASSIGNMENT_STATUS, PolicyAssignmentStatus.ACTIVE.name)
      ?.let { runCatching { PolicyAssignmentStatus.valueOf(it) }.getOrNull() }
      ?: PolicyAssignmentStatus.ACTIVE
    val revoked = preferences.getBoolean(KEY_DEVICE_REVOKED, false)
    val lastSynchronizedAt = preferences.getLong(KEY_LAST_SYNCHRONIZED_AT, 0).takeIf { it > 0 }
    val locked = preferences.getBoolean(KEY_LOCKED_POLICY, false)

    val policy = when (state) {
      PolicyState.NO_POLICY -> null
      else -> defaultPolicy.copy(
        state = state,
        assignmentStatus = assignmentStatus,
        revoked = revoked,
        lastSynchronizedAtEpochMillis = lastSynchronizedAt,
        locked = locked,
      )
    }

    return PolicyLoadResult(
      policy = policy,
      state = state,
      signedIn = signedIn,
      syncError = syncError,
    )
  }

  companion object {
    const val KEY_POLICY_STATE = "policy_state"
    const val KEY_SIGNED_IN = "signed_in"
    const val KEY_SYNC_ERROR = "sync_error"
    const val KEY_ASSIGNMENT_STATUS = "assignment_status"
    const val KEY_DEVICE_REVOKED = "device_revoked"
    const val KEY_LAST_SYNCHRONIZED_AT = "last_synchronized_at"
    const val KEY_LOCKED_POLICY = "locked_policy"
  }
}
