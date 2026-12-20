// Names for the generated API schemas.
import type { components } from './schema';

type Schemas = components['schemas'];

/** A sentence or a name in both languages. Show it with `useText()`. */
export type Text = Schemas['Text'];
export type ApiErrorBody = Schemas['ErrorResponse'];

export type Role = Schemas['Role'];
export type AuthSession = Schemas['AuthSession'];
export type User = Schemas['UserOut'];
export type Me = Schemas['MeOut'];
export type Workspace = Schemas['WorkspaceOut'];
export type Member = Schemas['MemberOut'];

// Live page, clock of the demo company, attacks.
export type Live = Schemas['LiveOut'];
export type LiveNumbers = Schemas['Numbers'];
export type Commit = Schemas['CommitOut'];
export type DemoState = Schemas['ClockOut'];
export type Scenario = Schemas['ScenarioOut'];
export type ScenarioKey = Schemas['AttackIn']['scenario'];
export type Attack = Schemas['AttackOut'];

// Leaked secrets.
export type Reason = Schemas['ReasonOut'];
export type Fact = Schemas['FactOut'];
export type Finding = Schemas['ScanFinding'];
export type Scan = Schemas['ScanOut'];
export type Sample = Schemas['SampleOut'];
export type SecretList = Schemas['SecretsOut'];
export type SecretRow = Schemas['SecretRow'];
export type Secret = Schemas['SecretDetail'];
export type SecretStatus = SecretRow['status'];
export type Verdict = SecretRow['verdict'];

// What a key opens, who uses it, what to do.
export type CredentialRow = Schemas['CredentialRow'];
export type Credential = Schemas['CredentialDetail'];
export type Actor = Schemas['ActorOut'];
export type Standing = Actor['standing'];
export type Opens = Schemas['OpensOut'];
export type Plan = Schemas['PlanOut'];
export type Option = Schemas['OptionOut'];
export type OptionKind = Option['kind'];

// Cases.
export type CaseList = Schemas['CasesOut'];
export type CaseRow = Schemas['CaseRow'];
export type Case = Schemas['CaseDetail'];
export type CaseEvent = Schemas['EventOut'];
export type CaseAction = Schemas['ActionOut'];
export type ActionStatus = CaseAction['status'];
export type CaseSummary = Schemas['SummaryOut'];
export type CaseStatus = CaseRow['status'];
export type CaseKind = CaseRow['kind'];
export type SeverityLevel = CaseRow['severity'];

export type Decoy = Schemas['DecoyOut'];
export type DecoyHit = Schemas['HitOut'];
export type LeakPage = Schemas['LeakPageOut'];
export type DecoyUse = Schemas['UseOut'];

export type Accuracy = Schemas['AccuracyOut'];

// Settings.
export type Policy = Schemas['Policy-Output'];
export type ApiKey = Schemas['KeyOut'];
export type KeyCreated = Schemas['KeyCreated'];
export type Webhook = Schemas['WebhookOut'];
export type WebhookSaved = Schemas['WebhookSaved'];
export type WebhookTest = Schemas['WebhookTest'];
export type AuditPage = Schemas['AuditPage'];
export type AuditEntry = Schemas['AuditOut'];
export type AuditCheck = Schemas['AuditCheck'];

/** Not in the document: /api/health answers without a schema. */
export interface Health {
  status: string;
  seed: { state: string; step: string; percent: number };
  ai: { enabled: boolean };
}
