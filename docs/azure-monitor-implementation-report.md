# ShopKart - Sprint 4 Azure Monitor Implementation Report

## Responsibility

Member 3 - Azure Monitor and Observability

## Implementation Status

Core monitoring implementation completed and operational.
GitHub integration pending at the time of verification.

## Objectives

- Monitor AKS infrastructure and application containers.
- Monitor PostgreSQL database performance.
- Centralize application and infrastructure logs.
- Configure metric alerts and email notifications.
- Maintain monitoring resources using Terraform.

## Completed Implementation

- Log Analytics Workspace with 30-day retention.
- Container Insights enabled on the existing AKS cluster.
- AKS diagnostic settings.
- PostgreSQL diagnostic settings.
- Azure Monitor Action Group.
- Five Terraform-managed metric alerts.
- Email notification configuration and delivery verification.
- Independent remote Terraform backend.
- Microsoft Entra ID backend authentication.
- Monitoring configuration recovered into the project repository.

## Verification Results

Verification date: December 3, 2026.

| Verification | Result |
|---|---|
| Terraform initialization | Passed |
| Terraform validation | Passed |
| Terraform plan | No changes |
| Terraform-managed monitoring resources | 9 |
| Existing infrastructure data sources | 3 |
| Monitoring agent pods | 3 running |
| PostgreSQL logs in 24 hours | 1518 |
| Container logs in 24 hours | 2714 |
| Enabled metric alerts | 7 |
| Terraform-managed metric alerts | 5 |
| Email notification delivery | Verified |
| Application pod readiness | 7 of 7 |

## Application Log Collection

| Component | Log Count |
|---|---:|
| Notification | 798 |
| Authentication | 523 |
| Catalog | 496 |
| Order | 401 |
| Cart | 315 |
| Web | 146 |
| Redis | 22 |
| Smoke testing curl pod | 13 |
| Total | 2714 |

## Infrastructure Safety

The existing infrastructure and monitoring Terraform states
remain independent.

The recovered monitoring configuration produced a zero-change
Terraform plan.

No Terraform apply, import or destroy was required during
repository integration.

## Known Limitations and Follow-up

- Container Insights enablement is not represented in the
  reviewed Terraform configuration.
- Two additional AKS metric alerts are outside Terraform
  management and have been retained without modification.
- Authentication, Cart, Catalog and Order pods showed seven
  previous restarts each but were ready during verification.
- Complete application functionality requires smoke testing.
- Email delivery was verified for a PostgreSQL memory alert;
  individual firing tests for every alert were not performed.

## Conclusion

Azure Monitor is operational for the ShopKart Terraform
environment. Application logs, PostgreSQL logs, monitoring
agents, metric alerts and email notifications have been
verified.

The remaining work is GitHub integration, team handover and
review of the documented configuration gaps.
