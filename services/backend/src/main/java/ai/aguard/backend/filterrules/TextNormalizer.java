package ai.aguard.backend.filterrules;

import java.text.Normalizer;
import java.util.Locale;

final class TextNormalizer {

    private TextNormalizer() {
    }

    static String normalizeRuleValue(String input) {
        return normalizeText(input);
    }

    static String normalizeText(String input) {
        return Normalizer.normalize(input, Normalizer.Form.NFKD)
            .replaceAll("\\p{M}+", "")
            .replace('#', ' ')
            .replaceAll("[\\p{Punct}\\p{S}]+", " ")
            .toLowerCase(Locale.ROOT)
            .replaceAll("\\s+", " ")
            .trim();
    }
}
