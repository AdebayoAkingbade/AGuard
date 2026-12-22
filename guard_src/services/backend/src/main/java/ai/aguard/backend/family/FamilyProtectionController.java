package ai.aguard.backend.family;

import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/family")
public class FamilyProtectionController {

    private final FamilyProtectionService service;
    private final DeviceEnrollmentService deviceEnrollmentService;
    private final ParentStepUpAuthorizationService stepUpAuthorizationService;
    private final PolicySigningKeyProvider policySigningKeyProvider;

    public FamilyProtectionController(
        FamilyProtectionService service,
        DeviceEnrollmentService deviceEnrollmentService,
        ParentStepUpAuthorizationService stepUpAuthorizationService,
        PolicySigningKeyProvider policySigningKeyProvider
    ) {
        this.service = service;
        this.deviceEnrollmentService = deviceEnrollmentService;
        this.stepUpAuthorizationService = stepUpAuthorizationService;
        this.policySigningKeyProvider = policySigningKeyProvider;
    }

    @GetMapping("/protection")
    public FamilyProtectionDashboardResponse dashboard() {
        return service.dashboard();
    }

    @PostMapping("/children")
    @ResponseStatus(HttpStatus.CREATED)
    public ChildProfileResponse createChild(@Valid @RequestBody CreateChildProfileRequest request) {
        return service.createChild(request);
    }

    @PostMapping("/devices")
    @ResponseStatus(HttpStatus.CREATED)
    public ProtectedDeviceResponse registerDevice(@Valid @RequestBody RegisterDeviceRequest request) {
        return service.registerDevice(request);
    }

    @PostMapping("/policy-assignments")
    @ResponseStatus(HttpStatus.CREATED)
    public PolicyAssignmentResponse assignPolicy(@Valid @RequestBody AssignPolicyRequest request) {
        return service.assignPolicy(request);
    }

    @PatchMapping("/policy-assignments/{assignmentId}")
    public PolicyAssignmentResponse updateAssignment(
        @PathVariable UUID assignmentId,
        @Valid @RequestBody UpdatePolicyAssignmentRequest request
    ) {
        return service.updateAssignment(assignmentId, request);
    }

    @GetMapping("/devices/{deviceId}/policy")
    public DevicePolicySyncResponse devicePolicy(@PathVariable UUID deviceId) {
        return service.devicePolicy(deviceId);
    }

    @DeleteMapping("/devices/{deviceId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revokeDevice(
        @PathVariable UUID deviceId,
        @RequestHeader(value = "x-aguard-step-up-token", required = false) String stepUpToken
    ) {
        service.revokeDevice(deviceId, stepUpToken);
    }

    @PostMapping("/device-enrollments")
    @ResponseStatus(HttpStatus.CREATED)
    public DeviceEnrollmentChallengeResponse createDeviceEnrollment(
        @Valid @RequestBody CreateDeviceEnrollmentRequest request
    ) {
        return deviceEnrollmentService.createChallenge(request);
    }

    @PostMapping("/step-up-authorizations")
    @ResponseStatus(HttpStatus.CREATED)
    public ParentStepUpAuthorizationResponse createStepUpAuthorization(
        @Valid @RequestBody CreateParentStepUpAuthorizationRequest request
    ) {
        return stepUpAuthorizationService.authorize(request);
    }

    @GetMapping("/policy-signing-keys")
    public PolicySigningKeysResponse policySigningKeys() {
        return policySigningKeyProvider.publicKeysResponse();
    }

    @PostMapping("/protection-requests")
    @ResponseStatus(HttpStatus.CREATED)
    public ProtectionRequestResponse createProtectionRequest(
        @Valid @RequestBody CreateProtectionRequestRequest request
    ) {
        return service.createProtectionRequest(request);
    }

    @PostMapping("/feedback")
    @ResponseStatus(HttpStatus.CREATED)
    public ProtectionFeedbackResponse submitFeedback(@Valid @RequestBody SubmitProtectionFeedbackRequest request) {
        return service.submitFeedback(request);
    }
}
