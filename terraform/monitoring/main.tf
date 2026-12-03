# Existing Azure Resource Group
data "azurerm_resource_group" "shopkart" {
  name = var.resource_group_name
}

# Existing AKS Cluster
data "azurerm_kubernetes_cluster" "shopkart" {
  name                = var.aks_cluster_name
  resource_group_name = var.resource_group_name
}

# Existing PostgreSQL Flexible Server
data "azurerm_postgresql_flexible_server" "shopkart" {
  name                = var.postgres_server_name
  resource_group_name = var.resource_group_name
}

# Log Analytics Workspace
resource "azurerm_log_analytics_workspace" "monitoring" {
  name                = var.workspace_name
  location            = var.location
  resource_group_name = data.azurerm_resource_group.shopkart.name
  sku                 = "PerGB2018"
  retention_in_days   = var.retention_in_days

  tags = {
    Project   = "ShopKart"
    Component = "Monitoring"
    ManagedBy = "Terraform"
  }
}
