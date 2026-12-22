export interface EnvRule {
  key: string;
  required?: boolean;
  defaultValue?: string;
  redact?: boolean;
}

export type ValidatedEnv = Record<string, string>;

export function validateEnv(
  env: Record<string, string | undefined>,
  rules: readonly EnvRule[],
): ValidatedEnv {
  return rules.reduce<ValidatedEnv>((validated, rule) => {
    const value = env[rule.key] ?? rule.defaultValue;

    if (rule.required === true && (value === undefined || value.length === 0)) {
      throw new Error(`Missing required environment variable: ${rule.key}`);
    }

    if (value !== undefined) {
      validated[rule.key] = value;
    }

    return validated;
  }, {});
}

export function redactEnv(env: ValidatedEnv, rules: readonly EnvRule[]): ValidatedEnv {
  const redacted = { ...env };

  for (const rule of rules) {
    if (rule.redact === true && redacted[rule.key] !== undefined) {
      redacted[rule.key] = "[REDACTED]";
    }
  }

  return redacted;
}
