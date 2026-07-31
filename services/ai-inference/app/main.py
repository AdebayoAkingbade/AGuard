from datetime import datetime, timezone

from fastapi import FastAPI

from app.classifier import ContentClassifier, RulesOnlyClassifier
from app.schemas import BatchClassificationRequest, ClassificationRequest, ClassificationResult

classifier: ContentClassifier = RulesOnlyClassifier()

app = FastAPI(
    title="AGuard AI Inference",
    version="0.1.0",
    description="Provider-neutral classification boundary for privacy-first filtering.",
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {
        "service": "aguard-ai-inference",
        "status": "UP",
        "time": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/v1/classify")
async def classify(request: ClassificationRequest) -> ClassificationResult:
    return await classifier.classify(request)


@app.post("/api/v1/classify/batch")
async def classify_batch(request: BatchClassificationRequest) -> list[ClassificationResult]:
    return [await classifier.classify(item) for item in request.items]
