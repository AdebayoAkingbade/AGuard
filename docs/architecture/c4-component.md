# C4 Component

```mermaid
flowchart TB
  Controller[FilterRuleController] --> Service[FilterRuleService]
  Service --> RuleRepo[FilterRuleRepository]
  Service --> ProfileRepo[FilterProfileRepository]
  Service --> UserRepo[AppUserRepository]
  Service --> Mapper[FilterRuleMapper]
  Service --> Normalizer[TextNormalizer]
  Extension[Content Script] --> Adapter[GenericWebAdapter]
  Extension --> RuleEngine[Shared Rule Engine]
  Adapter --> DomActions[DOM Actions]
```
