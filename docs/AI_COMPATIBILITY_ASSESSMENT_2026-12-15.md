# OXENN Components — AI Compatibility Assessment

**Assessment date:** 2026-12-15  
**Branch:** `docs/ai-evolution-architecture-assessment`  
**Repository:** `DiabloNova/oxenn_components`  
**Baseline:** `main` at `8290e2bd1826c336a7a6dbd5164a92fd9f6eb15b`  
**Related assessment:** `oxenn/docs/architecture/TECHNOLOGY_EVOLUTION_ASSESSMENT_2026-12-15.md`

> This is a documentation-only assessment. No component source, dependency, build configuration, test, or CI file was changed.

## 1. Purpose and conclusion

`oxenn_components` is a reusable UI component/showcase repository, not an AI execution environment. It should not gain direct model-provider SDKs, agent frameworks, MCP clients, or application authorization logic merely to make OXENN “AI-native”.

Its future contribution is to make the product interface **accessible, semantically stable, reusable, and safely operable by both people and approved agents**. The application layer should own reasoning, tool execution, tenant authorization, approval policy, and auditability.

## 2. Verified repository shape

The inspected README and package manifest describe:

- A Next.js App Router, React, TypeScript, CSS Modules, and Lucide-based component showcase.
- Automatic route discovery from `app/components/<slug>/page.tsx`.
- A committed generated component registry with checks for registry drift.
- Optional per-component `component.json` metadata fields: `title`, `icon`, `order`, and `navigation`.
- A standalone package manifest marked `private: true`, with no public package export contract or publish script in the inspected `package.json`.
- CI checks for dependency audit, generated registry consistency, tests, lint, typecheck, and build.

The component repository has no model or agent runtime dependency in its inspected package manifest. This is a healthy separation of concerns.

## 3. Compatibility considerations

### 3.1 Runtime version skew

At the inspected baselines:

| Dependency | Main OXENN application | Components repository |
|---|---|---|
| Next.js | `16.5.1` | `^15.2.0` |
| React | `19.3.1` | `^19.0.0` |
| Lucide React | `^1.87.0` | `^0.468.0` |

This is not necessarily a defect while the repositories build and run independently. It becomes a compatibility risk if components are copied, linked, or consumed in the same runtime without an explicit peer-dependency and version policy.

**Recommended direction:** define the supported integration mode (source copy, internal package, registry install, or workspace dependency), then test that mode against the actual OXENN Next/React baseline. Do not resolve the versions by blind upgrades.

### 3.2 Component metadata is navigation metadata, not an agent contract

The current registry metadata supports navigation display. It does not define a machine-readable contract for component props, semantic purpose, supported events, data requirements, permission sensitivity, or confirmation behavior.

**Recommended direction:** if OXENN later renders agent-proposed interfaces or lets approved agents interact with UI components, add a separate, versioned component contract that can describe:

- component identity and contract version;
- typed props and bounded input schemas;
- accessible role/name/description;
- deterministic events and their payload schemas;
- whether an event is read-only, reversible, or consequential;
- permission and confirmation requirements;
- loading, error, empty, and disabled states;
- design-system compatibility and automated contract tests.

Do not expose arbitrary component props or event handlers as unrestricted agent tools.

### 3.3 Accessibility is part of agent compatibility

Approved automation should rely on stable semantic controls and explicit accessible labels, not fragile CSS selectors or visual layout assumptions. Component contracts should preserve keyboard interaction, focus behavior, clear labels, predictable state changes, and reduced-motion behavior.

## 4. Recommended boundaries

**Keep in `oxenn_components`:**
- visual primitives, layout, charts, forms, navigation, and interaction patterns;
- accessible semantics and deterministic UI events;
- design tokens, component documentation, compatibility tests, and versioned component metadata.

**Keep in the `oxenn` application/backend:**
- provider/model selection and AI SDKs;
- agent runtime, MCP transport, and tool broker;
- tenant identity, authorization, approvals, secrets, and quotas;
- business workflows, durable execution, audit logs, and model evaluation.

## 5. Follow-up work (not performed in this phase)

1. Decide and document the intended consumption/publishing contract for this repository.
2. Establish supported Next.js/React peer ranges based on the chosen integration mode.
3. Design a versioned semantic component manifest independently from the existing route-navigation registry.
4. Add component contract tests for accessible names, keyboard behavior, deterministic event payloads, and consequential-action confirmation.
5. Keep the component repository free of provider-specific AI dependencies.

## 6. Phase 1 record

- Main baseline inspected: `8290e2bd1826c336a7a6dbd5164a92fd9f6eb15b`.
- Assessment branch created: `docs/ai-evolution-architecture-assessment`.
- Application/component source changes: none.
- Dependency/build/test/CI changes: none.
- Test execution: not run; this was a read-only documentation assessment.
- Status: **companion UI-library assessment completed; implementation unchanged.**
