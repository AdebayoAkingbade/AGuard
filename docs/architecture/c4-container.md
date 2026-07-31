# C4 Container

```mermaid
flowchart TB
  Web[Next.js Web App] --> ApiClient[Typed API Client]
  Extension[Manifest V3 Extension] --> Domain[Domain Rule Engine]
  Extension --> ApiClient
  ApiClient --> Backend[Spring Boot Modular Monolith]
  Backend --> Postgres[(PostgreSQL)]
  Backend --> Redis[(Redis)]
  Backend --> AI[FastAPI AI Inference]
```
