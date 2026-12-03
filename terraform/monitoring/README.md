# ShopKart - Azure Monitor

## Overview

Azure Monitor provides centralized monitoring for the ShopKart
Terraform environment, including AKS, PostgreSQL, application
container logs, metric alerts and email notifications.

## Infrastructure

- Resource group: shopkart-terraform
- AKS cluster: shopkart-aks-terraform
- PostgreSQL server: shopkart-tf-postgres-2026
- Log Analytics workspace: shopkart-monitoring-law
- Region: East Asia
- Log retention: 30 days

## Terraform Architecture

Monitoring uses an independent Terraform configuration and
remote state.

- Infrastructure state: shopkart-terraform.tfstate
- Monitoring state: shopkart-monitoring.tfstate

The monitoring configuration references existing infrastructure
through Terraform data sources.

## Prerequisites

- Azure CLI
- Terraform >= 1.6.0
- AzureRM provider 4.x
- Authorized Azure subscription access
- Storage Blob Data Contributor access to the state container

## Configuration and Validation

Run from the repository root using PowerShell:

    az login
    $env:ARM_SUBSCRIPTION_ID = az account show --query id -o tsv
    $env:TF_VAR_alert_email = Read-Host "Enter existing alert email"

    terraform -chdir=terraform/monitoring init -lockfile=readonly
    terraform -chdir=terraform/monitoring fmt -check
    terraform -chdir=terraform/monitoring validate
    terraform -chdir=terraform/monitoring state list
    terraform -chdir=terraform/monitoring plan -input=false -lock-timeout=60s

Verify that the selected subscription matches the ShopKart
Terraform environment before running Terraform commands.

Use the existing Action Group email to avoid unintended changes.

## Metric Alerts

| Resource | Metric | Threshold | Aggregation |
|---|---|---|---|
| AKS | CPU usage | >80% | Maximum |
| AKS | Memory usage | >85% | Maximum |
| PostgreSQL | CPU usage | >80% | Average |
| PostgreSQL | Memory usage | >85% | Average |
| PostgreSQL | Storage usage | >80% | Average |

All five managed alerts use severity 2, a five-minute evaluation
window, one-minute evaluation frequency and email notifications.

## Log Queries

Application container logs:

    ContainerLogV2
    | where TimeGenerated > ago(24h)
    | where PodNamespace == "shopkart"
    | summarize LogCount=count() by PodName

PostgreSQL logs:

    PGSQLServerLogs
    | where TimeGenerated > ago(24h)
    | summarize LogCount=count()

## Security

- Remote backend uses Microsoft Entra ID authentication.
- Subscription ID is supplied through an environment variable.
- Notification email is supplied through a Terraform variable.
- State files, actual tfvars files and saved plans must not
  be committed to Git.

## Known Limitations

- Container Insights is enabled and operational, but its
  enablement is not represented in the reviewed Terraform code.
- Two additional AKS alerts exist outside the monitoring state.
- These resources must be reviewed before further modification.

## Maintenance

Do not apply, import, destroy or migrate Terraform resources
without reviewing the plan and coordinating with the team.

The existing monitoring configuration was validated on
December 3, 2026, with zero proposed infrastructure changes.
