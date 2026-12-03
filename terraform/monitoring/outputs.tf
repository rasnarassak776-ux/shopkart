output "log_analytics_workspace_name" {
  value = azurerm_log_analytics_workspace.monitoring.name
}

output "log_analytics_workspace_id" {
  value = azurerm_log_analytics_workspace.monitoring.id
}

output "aks_cluster_id" {
  value = data.azurerm_kubernetes_cluster.shopkart.id
}

output "postgresql_server_id" {
  value = data.azurerm_postgresql_flexible_server.shopkart.id
}
