# AKS Diagnostic Settings
resource "azurerm_monitor_diagnostic_setting" "aks" {
  name                       = "shopkart-aks-diagnostics"
  target_resource_id         = data.azurerm_kubernetes_cluster.shopkart.id
  log_analytics_workspace_id = azurerm_log_analytics_workspace.monitoring.id

  log_analytics_destination_type = "Dedicated"

  enabled_log {
    category = "kube-apiserver"
  }

  enabled_log {
    category = "kube-audit-admin"
  }

  enabled_log {
    category = "kube-controller-manager"
  }

  enabled_log {
    category = "kube-scheduler"
  }

  enabled_log {
    category = "cluster-autoscaler"
  }

  enabled_metric {
    category = "AllMetrics"
  }
}

# PostgreSQL Diagnostic Settings
resource "azurerm_monitor_diagnostic_setting" "postgresql" {
  name                       = "shopkart-postgres-diagnostics"
  target_resource_id         = data.azurerm_postgresql_flexible_server.shopkart.id
  log_analytics_workspace_id = azurerm_log_analytics_workspace.monitoring.id

  log_analytics_destination_type = "Dedicated"

  enabled_log {
    category = "PostgreSQLLogs"
  }

  enabled_log {
    category = "PostgreSQLFlexSessions"
  }

  enabled_log {
    category = "PostgreSQLFlexQueryStoreRuntime"
  }

  enabled_log {
    category = "PostgreSQLFlexQueryStoreWaitStats"
  }

  enabled_metric {
    category = "AllMetrics"
  }
}
