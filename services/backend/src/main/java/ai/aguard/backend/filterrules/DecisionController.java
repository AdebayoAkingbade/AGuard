package ai.aguard.backend.filterrules;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/content")
public class DecisionController {

    private final FilterRuleService service;

    public DecisionController(FilterRuleService service) {
        this.service = service;
    }

    @PostMapping("/decisions")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void recordDecision(@Valid @RequestBody DecisionReceiptRequest request) {
        service.recordDecision(request);
    }
}
