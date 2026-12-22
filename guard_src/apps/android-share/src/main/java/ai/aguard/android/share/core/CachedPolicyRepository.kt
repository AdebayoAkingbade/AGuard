package ai.aguard.android.share.core

class CachedPolicyRepository(
  private val delegate: PolicyRepository,
  private val clock: () -> Long = { System.currentTimeMillis() },
  private val ttlMillis: Long = 30_000,
) : PolicyRepository {
  private var cachedAtEpochMillis: Long = Long.MIN_VALUE
  private var cachedResult: PolicyLoadResult? = null

  override fun loadActivePolicy(): PolicyLoadResult {
    val now = clock()
    val current = cachedResult
    if (current != null && now - cachedAtEpochMillis <= ttlMillis) {
      return current
    }

    val loaded = delegate.loadActivePolicy()
    cachedResult = loaded
    cachedAtEpochMillis = now
    return loaded
  }

  fun invalidate() {
    cachedResult = null
    cachedAtEpochMillis = Long.MIN_VALUE
  }
}
