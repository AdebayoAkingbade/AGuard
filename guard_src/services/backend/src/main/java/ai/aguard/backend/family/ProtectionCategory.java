package ai.aguard.backend.family;

public enum ProtectionCategory {
    ADULT_CONTENT("Adult content"),
    SEXUAL_CONTENT("Sexual content"),
    GAMBLING("Gambling"),
    DRUGS("Drugs"),
    VIOLENCE("Violence"),
    HARASSMENT("Harassment"),
    DANGEROUS_CHALLENGES("Dangerous challenges"),
    OTHER_AGE_INAPPROPRIATE_CONTENT("Other age-inappropriate content");

    private final String label;

    ProtectionCategory(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
