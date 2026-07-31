from typing import Protocol

from app.schemas import ClassificationRequest, ClassificationResult


class ContentClassifier(Protocol):
    async def classify(self, request: ClassificationRequest) -> ClassificationResult:
        """Classify untrusted content into a strict structured result."""


class RulesOnlyClassifier:
    async def classify(self, request: ClassificationRequest) -> ClassificationResult:
        # Phase 1 keeps remote AI disabled. The boundary exists so providers can be added safely.
        return ClassificationResult()
