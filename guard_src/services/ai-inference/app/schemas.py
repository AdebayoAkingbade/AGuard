from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class FilterAction(str, Enum):
    BLOCK = "BLOCK"
    BLUR = "BLUR"
    WARN = "WARN"
    SHOW_LESS = "SHOW_LESS"
    ALLOW = "ALLOW"


class ClassificationTopic(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    confidence: float = Field(ge=0, le=1)


class ClassificationEntity(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    type: str = Field(min_length=1, max_length=64)
    confidence: float = Field(ge=0, le=1)


class ClassificationCategory(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    confidence: float = Field(ge=0, le=1)
    severity: float = Field(ge=0, le=1)


class ClassificationRequest(BaseModel):
    content_hash: str = Field(min_length=8, max_length=128)
    text: str = Field(min_length=1, max_length=8000)
    locale: str | None = Field(default=None, max_length=32)
    policy_version: str = Field(min_length=1, max_length=128)
    consent_scope: Literal["LOCAL_ONLY", "CLOUD_TEXT"] = "LOCAL_ONLY"


class ClassificationResult(BaseModel):
    topics: list[ClassificationTopic] = Field(default_factory=list)
    entities: list[ClassificationEntity] = Field(default_factory=list)
    categories: list[ClassificationCategory] = Field(default_factory=list)
    recommended_action: FilterAction = FilterAction.ALLOW
    explanation_code: str = "RULES_ONLY_MODE"
    model_version: str = "rules-only-v1"


class BatchClassificationRequest(BaseModel):
    items: list[ClassificationRequest] = Field(min_length=1, max_length=32)
