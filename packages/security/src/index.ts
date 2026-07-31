const SECRET_KEY_PATTERN = /(token|secret|password|authorization|cookie|api[-_]?key)/i;

export function redactSensitiveFields(input: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(input).map(([key, value]) => [
      key,
      SECRET_KEY_PATTERN.test(key) ? "[REDACTED]" : value,
    ]),
  );
}

export function assertExtensionMessageOrigin(
  senderOrigin: string,
  allowedOrigins: readonly string[],
): void {
  if (!allowedOrigins.includes(senderOrigin)) {
    throw new Error("Extension message origin is not allowed.");
  }
}
