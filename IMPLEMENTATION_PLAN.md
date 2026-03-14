# SmartRCM Implementation Plan

## Current State

Completed:
- Next.js app scaffolded and running
- Supabase auth/session wiring completed
- SmartRCM project skills installed:
  - `smart-rcm-schema`
  - `smart-rcm-workflows`
  - `smart-rcm-ui-patterns`
- Repo-tracked Supabase setup added:
  - `supabase/config.toml`
  - `supabase/migrations/20260314130000_initial_foundation.sql`
  - `supabase/migrations/20260314131000_revenue_ops_ai.sql`
  - `supabase/seed.sql`
- Staff shell and portal shell added
- Route skeletons added for staff and portal areas
- Production build verified successfully

Not completed:
- Migrations are not yet applied to the real Supabase project
- Live Supabase queries are not wired into the app pages yet
- No business CRUD/server actions are implemented yet
- No OpenAI integration is implemented yet

## Product Direction

SmartRCM is a single-practice, multi-provider revenue cycle management platform with:
- staff operations dashboard
- patient portal
- simulated payer/clearinghouse/remittance flows
- human-in-the-loop AI for coding suggestions and denial prediction

Tech stack:
- Next.js App Router
- Supabase Auth/Postgres/Storage/RLS
- Vercel deployment
- OpenAI API for AI features

## User Roles

- `platform_admin`
- `practice_admin`
- `billing_manager`
- `staff`
- `patient`

## Route Structure

Staff routes:
- `/dashboard`
- `/patients`
- `/appointments`
- `/encounters`
- `/claims`
- `/denials`
- `/payments`
- `/reports`
- `/settings`

Portal routes:
- `/portal`
- `/portal/statements`
- `/portal/payments`
- `/portal/payment-plans`
- `/portal/documents`

## Build Order

### 1. Apply and validate Supabase foundation
- Apply repo migrations to the real Supabase project
- Verify all tables, enums, triggers, policies, and seed data
- Confirm RLS works for staff and patient contexts

### 2. Wire live data into the shells
- Replace static module placeholder content with Supabase-backed queries
- Start with dashboard summary counts and seeded queue data
- Keep route structure and UX patterns already in place

### 3. Implement core RCM workflow
- patient registration and demographics
- patient contacts and guarantor details
- insurance capture
- internal appointment scheduling
- encounter creation
- diagnosis/procedure assignment
- coding validation
- claim creation and claim lines
- eligibility simulation
- clearinghouse submission simulation
- claim status timeline
- denial workflow

First true end-to-end milestone:
- patient created
- insurance attached
- appointment scheduled
- encounter created
- claim generated
- claim reviewed
- claim submitted
- claim accepted or denied

### 4. Implement revenue operations
- ERA/EOB simulation
- payment posting
- payment allocations
- adjustments
- patient ledger
- statements
- payment plans
- collections
- accounting export runs

### 5. Implement patient portal
- balances
- statements
- payments activity
- payment plans
- portal-safe documents

No live payment gateway in v1.

### 6. Implement AI layer
- coding suggestions from encounter context
- denial prediction before claim submission
- AI run logging
- prompt version tracking
- feedback tracking
- embeddings for basic same-practice retrieval

AI rules:
- no auto-submission
- no silent overwrites
- accept/reject/edit must be explicit and auditable

### 7. Final operations modules
- prior authorizations
- document management
- payer contracts
- workflow rules
- batch jobs
- reporting/KPIs
- responsive polish

## Core Server Actions to Build

- `createPatient`
- `createInsurancePolicy`
- `runEligibilityCheck`
- `createAppointment`
- `createEncounter`
- `validateCoding`
- `requestCodingSuggestions`
- `createClaim`
- `requestDenialPrediction`
- `submitClaim`
- `advanceClaimStatus`
- `createDenial`
- `resolveDenial`
- `postPayment`
- `importOrCreateEra`
- `generateStatement`
- `openCollectionCase`
- `createPriorAuthorization`
- `runBatchJob`
- `exportAccountingRun`

## Data Model Summary

Core entities already planned in migrations:
- practices, profiles, practice_memberships
- providers, provider_identifiers
- patients, patient_contacts, patient_portal_accounts
- payers, payer_plans, patient_insurances
- appointments, appointment_status_events, encounters
- diagnosis_codes, procedure_codes
- encounter_diagnoses, encounter_procedures, coding_validations
- claims, claim_lines, claim_edits, claim_status_events
- eligibility_checks, clearinghouse_batches, clearinghouse_events
- denials, denial_actions
- eras, era_lines, payments, payment_allocations, adjustments
- patient_ledgers, statements, statement_lines, payment_plans
- collection_cases, collection_actions
- prior_authorizations, prior_authorization_events
- documents, document_links
- payer_contracts, payer_fee_schedules
- workflow_rules, batch_jobs
- accounting_exports, accounting_export_lines
- audit_logs
- ai_prompt_versions, ai_runs, ai_denial_predictions, ai_coding_suggestions, ai_feedback, ai_embeddings

## Rules for Future Work

- Every schema change must be a repo-tracked Supabase migration
- Do not make dashboard-only schema changes without mirroring them into migrations
- Reuse canonical enums and workflow states
- Keep `practice_id` on staff-facing business tables
- Use queue-first UX for staff workflows
- Use the installed SmartRCM skills as the build contract

## Recommended Immediate Next Step

1. Apply the migrations to Supabase
2. Verify seeded practice data
3. Replace dashboard placeholder data with real Supabase queries
4. Start implementing `patients` and `appointments` as the first live module
