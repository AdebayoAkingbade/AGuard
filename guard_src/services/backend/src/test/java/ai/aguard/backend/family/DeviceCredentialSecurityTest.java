package ai.aguard.backend.family;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ai.aguard.backend.filterrules.AppUserEntity;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

class DeviceCredentialSecurityTest {

    @Test
    void rejectsUnenrolledDeviceCredentialState() {
        ProtectedDeviceEntity device = device();

        assertThatThrownBy(() -> FamilyProtectionSecurity.requireDeviceCredentialActive(device, Instant.now()))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void rejectsRevokedCredentialState() {
        ProtectedDeviceEntity device = device();
        device.rotateCredential("hash", Instant.now(), Instant.now().plusSeconds(60));
        device.revokeCredential(Instant.now());

        assertThatThrownBy(() -> FamilyProtectionSecurity.requireDeviceCredentialActive(device, Instant.now()))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void rejectsExpiredCredentialState() {
        ProtectedDeviceEntity device = device();
        device.rotateCredential("hash", Instant.now().minusSeconds(120), Instant.now().minusSeconds(60));

        assertThatThrownBy(() -> FamilyProtectionSecurity.requireDeviceCredentialActive(device, Instant.now()))
            .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void acceptsActiveCredentialStateWithoutTrustingClientSuppliedIds() {
        ProtectedDeviceEntity device = device();
        device.rotateCredential("hash", Instant.now(), Instant.now().plusSeconds(60));

        assertThatCode(() -> FamilyProtectionSecurity.requireDeviceCredentialActive(device, Instant.now()))
            .doesNotThrowAnyException();
    }

    private static ProtectedDeviceEntity device() {
        AppUserEntity parent = new AppUserEntity(UUID.randomUUID(), "parent@aguard.local", "Parent");
        FamilyEntity family = new FamilyEntity(UUID.randomUUID(), parent, "Family");
        ChildProfileEntity child = new ChildProfileEntity(UUID.randomUUID(), family, "Child", ProtectionPreset.CHILD);
        return new ProtectedDeviceEntity(UUID.randomUUID(), family, child, "Phone", "ANDROID", "ANDROID_SHARE");
    }
}
