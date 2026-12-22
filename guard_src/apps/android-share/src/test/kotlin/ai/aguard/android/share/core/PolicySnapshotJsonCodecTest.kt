package ai.aguard.android.share.core

import org.junit.Assert.assertEquals
import org.junit.Test

class PolicySnapshotJsonCodecTest {
  @Test
  fun parsesPolicySigningKeysResponse() {
    val keys = PolicySnapshotJsonCodec.parseVerificationKeys(
      """
        {
          "activeKeyId": "prod-2026-q4",
          "verificationKeys": [
            {
              "keyId": "prod-2026-q4",
              "algorithm": "SHA256withECDSA",
              "publicKey": "base64-public-key"
            }
          ]
        }
      """.trimIndent(),
    )

    assertEquals(1, keys.size)
    assertEquals("prod-2026-q4", keys.first().keyId)
  }

  @Test
  fun parsesDevicePolicySyncResponseSnapshot() {
    val snapshot = PolicySnapshotJsonCodec.parseSignedPolicySnapshot(
      """
        {
          "signedSnapshot": {
            "keyId": "prod-2026-q4",
            "algorithm": "SHA256withECDSA",
            "payload": {
              "policyId": "policy-1",
              "familyId": "family-1",
              "childProfileId": "child-1",
              "deviceId": "device-1",
              "assignmentId": "assignment-1",
              "policyVersion": "family-policy-v12",
              "versionNumber": 12,
              "issuedAt": "2026-10-01T00:00:00Z",
              "effectiveAt": "2026-10-01T00:00:00Z",
              "expiresAt": "2026-10-08T00:00:00Z",
              "policyStatus": "ACTIVE",
              "assignmentStatus": "ACTIVE",
              "revoked": false,
              "controlLevel": "PARENT_CONTROLLED",
              "locked": true,
              "categories": ["ADULT_CONTENT"],
              "rules": [
                {
                  "id": "category-adult-content",
                  "type": "CATEGORY",
                  "value": "Adult content",
                  "normalizedValue": "adult content",
                  "action": "BLOCK",
                  "threshold": 0.8,
                  "priority": 500,
                  "enabled": true,
                  "platformScope": []
                }
              ]
            },
            "signature": "base64-signature"
          }
        }
      """.trimIndent(),
    )

    assertEquals("prod-2026-q4", snapshot.keyId)
    assertEquals(12L, snapshot.payload.versionNumber)
    assertEquals(0.8, snapshot.payload.rules.first().threshold ?: 0.0, 0.0)
  }
}
