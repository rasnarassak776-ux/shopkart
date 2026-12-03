variable "resource_group_name" {
  type    = string
  default = "shopkart-terraform"
}

variable "aks_cluster_name" {
  type    = string
  default = "shopkart-aks-terraform"
}

variable "postgres_server_name" {
  type    = string
  default = "shopkart-tf-postgres-2026"
}

variable "workspace_name" {
  type    = string
  default = "shopkart-monitoring-law"
}

variable "location" {
  type    = string
  default = "eastasia"
}

variable "retention_in_days" {
  type    = number
  default = 30
}

variable "alert_email" {
  description = "Email address for Azure Monitor notifications"
  type        = string
}
