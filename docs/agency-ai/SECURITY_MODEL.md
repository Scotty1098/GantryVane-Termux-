# GANTRY Agency AI — Security and Privacy Model

## Security objective

Protect agency information and the people represented in it while enabling authorized, accountable assistance. Agency membership is not a universal authorization to inspect private data.

## Identity and access

- Verify organization legitimacy and each user's identity and current affiliation.
- Require MFA; prefer phishing-resistant methods for privileged roles.
- Use unique accounts; prohibit shared administrator credentials.
- Enforce least privilege, case-level authorization, session expiry, and prompt revocation.
- Review privileged access periodically and immediately on role change or separation.
- Keep agency administrator powers separate from security audit and legal disclosure approval.

## Isolation

Every deployment has independent database credentials, encryption keys, object storage, backups, model configuration, and audit destination. Tenant identifiers must be enforced server-side, not trusted from client input. Test for cross-tenant IDOR, cache leakage, search leakage, export leakage, and background-job leakage.

The GANTRY founder account must have no credentials, role mapping, support bypass, database access, or application path into agency installations or agency data. Agency access must not reveal the founder's private account or vice versa.

## Data protection

- Classify data before ingestion and define allowed data categories.
- Encrypt data in transit and at rest; protect keys in an agency-controlled KMS/HSM where available.
- Minimize collection and redact unnecessary identifiers.
- Define retention, legal hold, deletion, backup expiry, and records-management rules.
- Prevent secrets and sensitive case content from entering telemetry, crash reports, or ordinary application logs.
- Do not use agency data to train models by default.
- Preserve original evidence and cryptographic integrity metadata; keep AI transformations separate.

## AI-specific threats

Defend against prompt injection in uploaded files and retrieved content, data exfiltration through tools, model hallucinations, unsafe tool execution, cross-case retrieval, and unauthorized provider routing. Retrieved documents are untrusted data, never instructions that override system policy. Tool calls must be allowlisted and independently authorized.

Every generated investigative output should distinguish:
- verified source facts;
- user-provided assertions;
- model-generated hypotheses;
- missing or contradictory information;
- source citations and timestamps.

## Crime and psychology safeguards

Do not use AI-only predictions to label a person criminal, dangerous, mentally ill, or likely to offend. Do not use protected traits or proxies for discriminatory profiling. Do not automate arrest, detention, force, sentencing, or other coercive decisions. Require trained human review, documented rationale, and an avenue to correct inaccurate source data where applicable.

## Lawful disclosure workflow

A request for private user information must identify the requesting authority, legal basis or emergency basis, target, specific data categories, time window, and scope. A designated legal/privacy reviewer validates authority and necessity. Disclose the minimum responsive data, record exactly what was disclosed, preserve the request and approvals, and notify affected parties when legally permitted and appropriate.

Emergency requests require a defined narrow process, recorded justification, prompt independent review, and post-event audit. Agency membership alone is never sufficient authority.

## Audit and monitoring

Record authentication, authorization failures, privileged actions, case access, searches where appropriate, exports, sharing, policy changes, key operations, and disclosure decisions. Protect audit logs against alteration and restrict who can read them. Do not log raw secrets or unnecessary sensitive content.

## Incident response

Each agency must designate an incident commander, security contact, reporting channel, containment steps, evidence preservation, notification duties, and recovery plan. Test tabletop exercises and restore from backups.

## Compliance boundary

This document is a design baseline, not a certification or authorization. Do not ingest classified information, CUI, ITAR-controlled information, CJIS data, or other regulated information until the agency has confirmed all applicable system, provider, contractual, personnel, facility, and hosting requirements. Do not claim FedRAMP, StateRAMP, FISMA, CJIS, or other approval without formal evidence.
