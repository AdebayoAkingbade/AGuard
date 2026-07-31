package ai.aguard.backend.filterrules;

import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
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
@RequestMapping("/api/v1/filter-rules")
public class FilterRuleController {

    private final FilterRuleService service;

    public FilterRuleController(FilterRuleService service) {
        this.service = service;
    }

    @GetMapping
    public List<FilterRuleResponse> listRules() {
        return service.listRules();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public FilterRuleResponse createRule(@Valid @RequestBody CreateFilterRuleRequest request) {
        return service.createRule(request);
    }

    @PatchMapping("/{ruleId}")
    public FilterRuleResponse updateRule(
        @PathVariable UUID ruleId,
        @Valid @RequestBody UpdateFilterRuleRequest request
    ) {
        return service.updateRule(ruleId, request);
    }

    @DeleteMapping("/{ruleId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRule(@PathVariable UUID ruleId) {
        service.deleteRule(ruleId);
    }
}
