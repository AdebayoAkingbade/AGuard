package ai.aguard.android.share.core

class AccessibilityContentExtractor(
  protectedApps: List<ProtectedApp> = ProtectedAppCatalog.defaultApps,
  private val maxNodes: Int = 80,
  private val maxChars: Int = 4_000,
) {
  private val appsByPackage = protectedApps.associateBy { it.packageName }

  fun supportsPackage(packageName: String?): Boolean {
    return packageName != null && appsByPackage.containsKey(packageName)
  }

  fun extract(snapshot: AccessibilityWindowSnapshot): ExtractedVisibleContent? {
    val packageName = snapshot.packageName ?: return null
    val app = appsByPackage[packageName] ?: return null
    val root = snapshot.root ?: return null
    val builder = StringBuilder()
    var visited = 0
    var truncated = false

    fun visit(node: AccessibilityNodeSnapshot) {
      if (visited >= maxNodes || builder.length >= maxChars) {
        truncated = true
        return
      }
      visited += 1
      if (!node.visibleToUser) {
        return
      }
      val text = node.text?.replace(Regex("\\s+"), " ")?.trim()
      if (!text.isNullOrBlank()) {
        if (builder.isNotEmpty()) {
          builder.append(' ')
        }
        val remaining = maxChars - builder.length
        if (text.length > remaining) {
          builder.append(text.take(remaining))
          truncated = true
          return
        }
        builder.append(text)
      }
      for (child in node.children) {
        visit(child)
        if (truncated) {
          return
        }
      }
    }

    visit(root)
    val extractedText = builder.toString().trim()
    if (extractedText.isEmpty()) {
      return null
    }

    val normalized = TextNormalizer.normalize(extractedText)
    return ExtractedVisibleContent(
      packageName = packageName,
      platform = app.platform,
      text = extractedText,
      contentHash = TextNormalizer.stableContentFingerprint(normalized),
      truncated = truncated,
    )
  }
}
