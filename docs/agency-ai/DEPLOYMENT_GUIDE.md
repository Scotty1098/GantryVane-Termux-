# GANTRY Agency AI — Deployment Guide

## Deployment model

Each agency deploys and operates a separate instance in infrastructure selected and controlled by that agency. This repository document is a blueprint, not a ready-to-run production package. Do not connect real agency data until the agency has completed security, legal, privacy, and procurement reviews.

## Prerequisites

- named agency system owner and security owner;
- approved hosting account and network boundary;
- approved identity provider and MFA;
- agency-controlled secrets and key-management service;
- database and encrypted object storage;
- logging/SIEM destination and retention policy;
- approved AI provider or approved self-hosted model;
- documented data classification and permitted-use policy;
- incident-response and backup/restore procedures.

## Environment separation

Maintain separate development, test, staging, and production environments. Use synthetic or properly de-identified data outside approved production. Do not copy production databases or secrets into developer laptops, CI logs, issue trackers, or public repositories.

## Configuration checklist

1. Provision a dedicated agency project/account and isolated network.
2. Create unique service identities and least-privilege database roles.
3. Configure agency-owned KMS/HSM keys and secret rotation.
4. Integrate the approved identity provider and enforce MFA.
5. Configure role and case-level policy enforcement.
6. Configure approved model providers, data handling, and tool allowlists.
7. Configure retention, legal hold, deletion, and backup expiry.
8. Export security events to the agency's protected audit destination.
9. Apply network egress restrictions and vulnerability monitoring.
10. Run isolation, authorization, recovery, and penetration tests.
11. Obtain written security, privacy, legal, and operational approval.
12. Conduct a limited pilot using approved test data before broader use.

## Release and change management

Pin dependencies and model versions where feasible. Generate a software bill of materials, scan dependencies and images, sign release artifacts, review changes, and maintain rollback procedures. Changes to prompts, retrieval rules, models, tools, and access policies are security-relevant changes and require review.

## Go-live gate

A production launch requires documented agency authorization, a completed risk assessment, successful security testing, verified backup restoration, trained administrators, a support plan, and a tested incident-response process. This repository change does not deploy or provision an agency environment.
