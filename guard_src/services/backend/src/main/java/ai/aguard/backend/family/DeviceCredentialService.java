package ai.aguard.backend.family;

import java.time.Duration;
import java.time.Instant;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class DeviceCredentialService {

    static final Duration DEVICE_CREDENTIAL_TTL = Duration.ofDays(90);

    private static final String DEVICE_TOKEN_PREFIX = "agd_";

    private final ProtectedDeviceRepository deviceRepository;
    private final SecureTokenService tokenService;

    DeviceCredentialService(ProtectedDeviceRepository deviceRepository, SecureTokenService tokenService) {
        this.deviceRepository = deviceRepository;
        this.tokenService = tokenService;
    }

    DeviceCredential issueCredential(ProtectedDeviceEntity device, Instant issuedAt) {
        String token = tokenService.randomToken(DEVICE_TOKEN_PREFIX, 32);
        Instant expiresAt = issuedAt.plus(DEVICE_CREDENTIAL_TTL);
        device.rotateCredential(tokenService.hashToken(token), issuedAt, expiresAt);
        return new DeviceCredential(token, expiresAt);
    }

    @Transactional
    public ProtectedDeviceEntity requireActiveDevice(String credentialToken) {
        String token = parseDeviceToken(credentialToken);
        ProtectedDeviceEntity device = deviceRepository.findByCredentialHash(tokenService.hashToken(token))
            .orElseThrow(() -> new AccessDeniedException("Device credential is invalid."));
        FamilyProtectionSecurity.requireDeviceCredentialActive(device, Instant.now());
        return device;
    }

    private static String parseDeviceToken(String credentialToken) {
        if (credentialToken == null || credentialToken.isBlank()) {
            throw new AccessDeniedException("Device credential is required.");
        }
        String token = credentialToken.trim();
        if (!token.startsWith(DEVICE_TOKEN_PREFIX)) {
            throw new AccessDeniedException("Device credential is invalid.");
        }
        return token;
    }

    record DeviceCredential(String token, Instant expiresAt) {
    }
}
