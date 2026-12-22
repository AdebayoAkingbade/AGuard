# Open-Core Licensing Architecture

This document converts the open-core licensing strategy into engineering boundaries for AGuard AI. It is not a final legal position. License choices, contributor terms, trademark language, commercial restrictions, model rights, and data rights require professional legal review before public release.

## Product Principle

AGuard AI should be open enough for trust, inspection, security review, community adapters, and self-hosting, while keeping recurring commercial value in separately licensed modules.

No license check may disable basic community functionality.

## Proposed License Allocation

| Area                      | Proposed License               | Examples                                                                                                                                        |
| ------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Community core            | MPL 2.0                        | browser extension core, local content extraction, local rule engine, block/blur/warn UI, undo/restore, community dashboard, self-hosted backend |
| Public SDKs and contracts | Apache 2.0                     | TypeScript SDK, adapter SDK, OpenAPI clients, event schemas, plugin interfaces, testing utilities                                               |
| Commercial modules        | Proprietary commercial license | cloud control plane, hosted multi-tenant backend, premium inference, learning, analytics, billing, team workspaces, enterprise identity         |
| Assets and datasets       | Separate asset/data terms      | trademarks, logos, curated datasets, taxonomies, model weights, premium filter packs, managed selector feeds                                    |

## Current Monorepo Mapping

| Path                     | Proposed Status                      | Notes                                                                                                 |
| ------------------------ | ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `apps/browser-extension` | Community core                       | Keep local filtering, platform adapters, filtered UI, and restore controls inspectable.               |
| `apps/web`               | Community core initially             | Can remain a community settings dashboard while commercial SaaS shells can depend on public APIs.     |
| `apps/admin`             | Commercial candidate                 | Administrative, enterprise, support, and governance features should not live in community modules.    |
| `packages/domain`        | Community core/public contract       | Must not import app, service, or commercial code.                                                     |
| `packages/api-client`    | Apache 2.0 candidate                 | Public SDK/client surface.                                                                            |
| `packages/types`         | Apache 2.0 candidate                 | Public shared types and schemas.                                                                      |
| `packages/testing`       | Apache 2.0 candidate                 | Adapter and SDK testing utilities.                                                                    |
| `packages/ui`            | Community or separate design package | Avoid embedding commercial feature logic here.                                                        |
| `services/backend`       | Community backend initially          | Hosted commercial deployment may wrap or extend through public contracts.                             |
| `services/ai-inference`  | Boundary service                     | Community can provide no-op/local providers; hosted premium orchestration should be proprietary.      |
| `infrastructure`         | Split required                       | Public self-hosting manifests can be community; production cloud/account manifests should be private. |

## Dependency Direction

Allowed direction:

```text
Commercial applications
  -> public contracts and SDKs
  -> community core
```

Forbidden direction:

```text
Community core
  -> commercial modules
```

The community edition must compile, test, run, and provide documented local filtering without private registries, private environment variables, license servers, paid APIs, private models, or hidden schemas.

## Extension Points

Community code should expose stable interfaces for:

- content classification;
- filter policy loading;
- learning and feedback;
- platform adapters;
- policy packs;
- privacy-safe telemetry.

Commercial code must integrate through those public interfaces, dependency injection, APIs, queues, plugin contracts, or separate services.

Do not integrate commercial behavior through private forks, reflection tricks, hidden patches, or conditional source replacement.

## Entitlements

Commercial features should check capabilities, not plan names.

Example capabilities:

```text
LOCAL_KEYWORD_FILTERING
LOCAL_RULE_EXPORT
CLOUD_SEMANTIC_CLASSIFICATION
ADVANCED_SENTIMENT_FILTERING
CROSS_DEVICE_SYNC
SMART_LEARNING
PREMIUM_POLICY_PACKS
CREATOR_WORKSPACE
TEAM_APPROVALS
ENTERPRISE_SSO
ENTERPRISE_AUDIT
DATA_RESIDENCY
```

Server-side entitlement checks are required for paid hosted resources. Frontend checks are only for user experience.

## Public Release Requirements

Before public release:

- add final `LICENSE` and `NOTICE` files for each published area;
- add `TRADEMARK_POLICY.md`;
- choose DCO or CLA contribution governance;
- add dependency license scanning;
- generate SBOM and third-party notices;
- document model and dataset rights;
- ensure commercial code is not bundled into community artifacts;
- ensure public CI does not require private secrets;
- document self-hosting and cloud deployment separately.

## Legal Review Checklist

Ask counsel to review:

- MPL 2.0 suitability for community source files;
- Apache 2.0 suitability for SDKs;
- proprietary commercial license language;
- trademark and brand restrictions;
- contributor terms;
- privacy policy and data disclosures;
- Chrome Web Store privacy representations;
- model and dataset commercial-use rights;
- customer terms for hosted API usage.
