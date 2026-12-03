# Azure Monitor Action Group
resource "azurerm_monitor_action_group" "monitoring" {
  name                = "shopkart-monitoring-action-group"
  resource_group_name = var.resource_group_name
  short_name          = "shopkart"

  email_receiver {
    name                    = "admin-email"
    email_address           = var.alert_email
    use_common_alert_schema = true
  }

  tags = {
    Project   = "ShopKart"
    ManagedBy = "Terraform"
  }
}

# AKS Alert Definitions
locals {
  aks_alerts = {
    high-cpu = {
      metric    = "node_cpu_usage_percentage"
      threshold = 80
    }
    high-memory = {
      metric    = "node_memory_working_set_percentage"
      threshold = 85
    }
  }

  postgres_alerts = {
    high-cpu = {
      metric    = "cpu_percent"
      threshold = 80
    }
    high-memory = {
      metric    = "memory_percent"
      threshold = 85
    }
    high-storage = {
      metric    = "storage_percent"
      threshold = 80
    }
  }
}

# AKS Metric Alerts
resource "azurerm_monitor_metric_alert" "aks" {
  for_each = local.aks_alerts

  name                = "shopkart-aks-${each.key}"
  resource_group_name = var.resource_group_name
  scopes              = [data.azurerm_kubernetes_cluster.shopkart.id]
  description         = "AKS ${each.key} monitoring alert"
  severity            = 2
  frequency           = "PT1M"
  window_size         = "PT5M"
  enabled             = true
  auto_mitigate       = true

  criteria {
    metric_namespace = "Microsoft.ContainerService/managedClusters"
    metric_name      = each.value.metric
    aggregation      = "Maximum"
    operator         = "GreaterThan"
    threshold        = each.value.threshold
  }

  action {
    action_group_id = azurerm_monitor_action_group.monitoring.id
  }
}

# PostgreSQL Metric Alerts
resource "azurerm_monitor_metric_alert" "postgresql" {
  for_each = local.postgres_alerts

  name                = "shopkart-postgres-${each.key}"
  resource_group_name = var.resource_group_name
  scopes              = [data.azurerm_postgresql_flexible_server.shopkart.id]
  description         = "PostgreSQL ${each.key} monitoring alert"
  severity            = 2
  frequency           = "PT1M"
  window_size         = "PT5M"
  enabled             = true
  auto_mitigate       = true

  criteria {
    metric_namespace = "Microsoft.DBforPostgreSQL/flexibleServers"
    metric_name      = each.value.metric
    aggregation      = "Average"
    operator         = "GreaterThan"
    threshold        = each.value.threshold
  }

  action {
    action_group_id = azurerm_monitor_action_group.monitoring.id
  }
}
