package ai.aguard.backend.family;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/device")
public class DeviceProtectionController {

    private final DeviceEnrollmentService enrollmentService;
    private final FamilyProtectionService familyProtectionService;
    private final PolicySigningKeyProvider policySigningKeyProvider;

    public DeviceProtectionController(
        DeviceEnrollmentService enrollmentService,
        FamilyProtectionService familyProtectionService,
        PolicySigningKeyProvider policySigningKeyProvider
    ) {
        this.enrollmentService = enrollmentService;
        this.familyProtectionService = familyProtectionService;
        this.policySigningKeyProvider = policySigningKeyProvider;
    }

    @PostMapping("/enrollments/redeem")
    @ResponseStatus(HttpStatus.CREATED)
    public DeviceEnrollmentResponse redeemEnrollment(@Valid @RequestBody RedeemDeviceEnrollmentRequest request) {
        return enrollmentService.redeem(request);
    }

    @GetMapping("/policy")
    public DevicePolicySyncResponse policy(@RequestHeader("x-aguard-device-token") String credentialToken) {
        return familyProtectionService.devicePolicyForCredential(credentialToken);
    }

    @GetMapping("/policy-signing-keys")
    public PolicySigningKeysResponse policySigningKeys() {
        return policySigningKeyProvider.publicKeysResponse();
    }
}
