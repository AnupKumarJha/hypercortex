---
id: semantic-facts
title: Semantic Fact Graph
icon: 🔮
tab: Tri-Memory
section: L1 · Bi-Temporal Databases
tier: L1
kind: database
status: Bi-Temporal · SOX Audited
last_edited: 2026-12-13
---
# 🔮 Semantic Fact Graph

| Fact_ID | Entity | Fact | Status | Valid_From | Invalid_At | Superseded_By | Confidence | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | EU Battery Tariff | 11.5% customs duty applies to HS-8507 battery assemblies entering Rotterdam | ACTIVE | 2026-12-01 | NULL | — | [VERIFIED] | EU TARIC Directive 2026/418 |
| F-01a | EU Battery Tariff | 4.2% customs duty applies to HS-8507 battery assemblies | SUPERSEDED | 2025-01-01 | 2026-12-01 | F-01 | [VERIFIED] | Q2 Customs Schedule |
| F-02 | PO Approval Matrix | Buyer <=$50k; VP dual-sign $50k-$250k; CFO >$250k; 30-day split-PO aggregation enforced | ACTIVE | 2026-10-01 | NULL | — | [VERIFIED] | SOX Policy C-14 v5 |
| F-02a | PO Approval Matrix | Regional managers may single-sign POs up to $150k | SUPERSEDED | 2024-03-01 | 2026-10-01 | F-02 | [VERIFIED] | Legacy Delegation Matrix v3 |
| F-03 | Vanguard Freight Brokers | Vanguard Freight Brokers Ltd SUSPENDED pending OFAC/EU sanctions review; zero new POs permitted | ACTIVE | 2026-12-04 | NULL | — | [VERIFIED] | Legal Compliance Hold #88 |
| F-03a | Vanguard Freight Brokers | Vanguard Freight Brokers Ltd approved Tier-2 EMEA spot carrier | SUPERSEDED | 2025-05-01 | 2026-12-04 | F-03 | [VERIFIED] | Q2 Approved Vendor List |
| F-04 | Ocean Fuel Surcharge | Master Freight MSA v4.2 caps BAF fuel surcharge at 6.0% with mandatory 14-day written notice | ACTIVE | 2026-11-01 | NULL | — | [VERIFIED] | Signed MSA v4.2 §6.4 |
| F-04a | Ocean Fuel Surcharge | MSA v3.0 allowed uncapped spot fuel pass-through | SUPERSEDED | 2024-01-01 | 2026-11-01 | F-04 | [VERIFIED] | Expired MSA v3.0 |
| F-05 | Kestrel Semiconductor | Lead time slipped from 6 wks to 11 wks on power controllers; buffer stock covers 7.5 wks | ACTIVE | 2026-12-10 | NULL | — | [VERIFIED] | Supplier ASN notice #310 |
| F-06 | NordicChip Dual-Source | NordicChip passed electrical bench QA; final thermal qualification completes 2026-12-20 | ACTIVE | 2026-12-11 | NULL | — | [UNVERIFIED] | Awaiting Lab Sign-Off #17 |
| F-07 | ERP Agent Policy | AI procurement agents operate strictly read/draft-only; SAP Ariba PO execution requires human SSO + MFA | ACTIVE | 2026-11-15 | NULL | — | [VERIFIED] | InfoSec Governance Charter |
