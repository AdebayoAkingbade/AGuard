package ai.aguard.backend.filterrules;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class TextNormalizerTest {

    @Test
    void normalizesPunctuationCaseAndHashtags() {
        assertThat(TextNormalizer.normalizeRuleValue("#AndrewTate! ANDREW TATE")).isEqualTo("andrewtate andrew tate");
    }
}
