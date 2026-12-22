package ai.aguard.android.share.sync

import ai.aguard.android.share.core.SignedPolicySnapshot
import ai.aguard.android.share.storage.StoredDeviceCredential

interface VerifiedPolicyCache {
  fun lastTrustedVersionNumber(): Long
  fun saveVerifiedPolicy(
    credential: StoredDeviceCredential,
    verificationKeysJson: String,
    policySyncJson: String,
    snapshot: SignedPolicySnapshot,
  )
  fun markSyncError()
  fun clear()
}
