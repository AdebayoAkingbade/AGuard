package ai.aguard.android.share.auth

data class AuthSession(
  val signedIn: Boolean,
  val accountId: String? = null,
  val displayName: String? = null,
  val accessToken: String? = null,
)

interface AuthSessionProvider {
  fun currentSession(): AuthSession
}

object LocalOnlyAuthSessionProvider : AuthSessionProvider {
  override fun currentSession(): AuthSession {
    return AuthSession(signedIn = false)
  }
}

