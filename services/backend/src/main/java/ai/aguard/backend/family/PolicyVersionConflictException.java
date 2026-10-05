package ai.aguard.backend.family;

public class PolicyVersionConflictException extends RuntimeException {
    public PolicyVersionConflictException(String message) {
        super(message);
    }
}
