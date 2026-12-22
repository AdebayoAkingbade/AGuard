# C4 Context

```mermaid
flowchart LR
  User[User] --> Extension[AGuard Browser Extension]
  User --> Web[AGuard Web Settings]
  Extension --> Browser[Supported Web Sites]
  Extension --> Backend[AGuard API]
  Web --> Backend
  Backend --> Postgres[(PostgreSQL)]
  Backend --> Redis[(Redis)]
  Backend --> AI[AI Inference Service]
```
