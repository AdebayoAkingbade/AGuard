package ai.aguard.backend.filterrules;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/extension")
public class ExtensionSyncController {

    private final FilterRuleService service;

    public ExtensionSyncController(FilterRuleService service) {
        this.service = service;
    }

    @GetMapping("/rules")
    public ExtensionRuleSyncResponse rules() {
        return service.extensionRules();
    }
}
