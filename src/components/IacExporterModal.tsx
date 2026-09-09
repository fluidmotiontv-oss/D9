import React, { useState } from 'react';
import { X, Copy, Check, Download, FileText, Code2, Terminal } from 'lucide-react';
import { MultiCloudStackConfig } from '../types';

interface IacExporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: MultiCloudStackConfig;
}

export const IacExporterModal: React.FC<IacExporterModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  const [activeFile, setActiveFile] = useState<'terraform' | 'k8s' | 'github' | 'cloudflare'>('terraform');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const computeProviders = config.providers.filter((p) => p.provider !== 'cloudflare');
  const aws = computeProviders.find((p) => p.provider === 'aws');
  const gcp = computeProviders.find((p) => p.provider === 'gcp');
  const azure = computeProviders.find((p) => p.provider === 'azure');

  const terraformCode = `#################################################################
# Multi-Cloud Stack Infrastructure as Code (OpenTofu / Terraform)
# Stack: ${config.name}
# Environment: ${config.environment}
#################################################################

terraform {
  required_version = ">= 1.6.0"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.40"
    }
    google = {
      source  = "hashicorp/google"
      version = "~> 5.20"
    }
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.90"
    }
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 4.25"
    }
  }
}

# 1. Cloudflare Anycast Global Load Balancer
resource "cloudflare_load_balancer" "multi_cloud_ingress" {
  zone_id          = var.cloudflare_zone_id
  name             = "api.\${var.domain_name}"
  fallback_pool_id = cloudflare_load_balancer_pool.aws_primary.id
  default_pool_ids = [
    cloudflare_load_balancer_pool.aws_primary.id,
    cloudflare_load_balancer_pool.gcp_secondary.id,
    cloudflare_load_balancer_pool.azure_tertiary.id,
  ]
  steering_policy  = "dynamic_latency"
  proxied          = true
  session_affinity = "cookie"
}

# 2. AWS ${aws?.serviceType || 'ECS Fargate'} Cluster & Autoscaling
resource "aws_ecs_cluster" "main" {
  name = "${config.id}-aws-cluster"
  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

resource "aws_appautoscaling_target" "ecs_target" {
  max_capacity       = ${aws?.maxReplicas || 60}
  min_capacity       = ${aws?.minReplicas || 4}
  resource_id        = "service/\${aws_ecs_cluster.main.name}/\${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

# 3. GCP ${gcp?.serviceType || 'Cloud Run'} Serverless Ingress
resource "google_cloud_run_v2_service" "gcp_service" {
  name     = "${config.id}-gcp-run"
  location = "${gcp?.region.split(' ')[0] || 'us-central1'}"

  template {
    scaling {
      min_instance_count = ${gcp?.minReplicas || 3}
      max_instance_count = ${gcp?.maxReplicas || 50}
    }
    containers {
      image = "gcr.io/\${var.gcp_project_id}/api:latest"
      resources {
        limits = {
          cpu    = "4000m"
          memory = "8Gi"
        }
      }
    }
  }
}

# 4. Azure ${azure?.serviceType || 'Container Apps'} Microservice
resource "azurerm_container_app" "azure_app" {
  name                         = "${config.id}-azure-app"
  container_app_environment_id = azurerm_container_app_environment.env.id
  resource_group_name          = azurerm_resource_group.rg.name
  revision_mode                = "Single"

  template {
    min_replicas = ${azure?.minReplicas || 2}
    max_replicas = ${azure?.maxReplicas || 40}
    container {
      name   = "api"
      image  = "\${azurerm_container_registry.acr.login_server}/api:latest"
      cpu    = 2.0
      memory = "4Gi"
    }
  }
}`;

  const k8sCode = `apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: multi-cloud-keda-scaler
  namespace: production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: ${config.id}-api
  minReplicaCount: ${computeProviders.reduce((sum, p) => sum + p.minReplicas, 0)}
  maxReplicaCount: ${computeProviders.reduce((sum, p) => sum + p.maxReplicas, 0)}
  cooldownPeriod: 180
  pollingInterval: 15
  advanced:
    horizontalPodAutoscalerConfig:
      behavior:
        scaleUp:
          stabilizationWindowSeconds: 0
          policies:
          - type: Percent
            value: 100
            periodSeconds: 15
        scaleDown:
          stabilizationWindowSeconds: 300
          policies:
          - type: Percent
            value: 20
            periodSeconds: 60
  triggers:
  - type: prometheus
    metadata:
      serverAddress: http://prometheus-k8s.monitoring.svc:9090
      metricName: http_requests_per_second
      threshold: '2500'
      query: sum(rate(http_requests_total{job="api"}[1m]))
  - type: cpu
    metricType: Utilization
    metadata:
      value: '70'`;

  const githubWorkflow = `name: Cross-Cloud Seamless Canary Deployment
on:
  push:
    branches: [main]

env:
  AWS_REGION: us-east-1
  GCP_REGION: us-central1
  AZURE_REGION: eastus2

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Set up QEMU
        uses: docker/setup-qemu-action@v3
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3
      - name: Build and Push Multi-Arch Image (amd64, arm64)
        run: |
          docker buildx build --platform linux/amd64,linux/arm64 \\
            -t ghcr.io/\${{ github.repository }}:\${{ github.sha }} \\
            --push .

  canary-rollout:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy Canary 10% on AWS Fargate
        run: |
          aws ecs update-service --cluster ${config.id}-aws-cluster \\
            --service api-canary --desired-count 2

      - name: Deploy Canary 10% on GCP Cloud Run
        run: |
          gcloud run deploy ${config.id}-gcp-run-canary \\
            --image ghcr.io/\${{ github.repository }}:\${{ github.sha }} \\
            --region us-central1 --no-traffic

      - name: Route 10% Canary Ingress via Cloudflare
        run: |
          curl -X PATCH "https://api.cloudflare.com/client/v4/zones/\${{ secrets.CF_ZONE }}/load_balancers" \\
            -H "Authorization: Bearer \${{ secrets.CF_TOKEN }}" \\
            -d '{"default_pools":["pool_canary_10","pool_stable_90"]}'

      - name: Automated Telemetry Verification (180s probe)
        run: |
          ./scripts/verify-sla.sh --max-latency-ms 120 --max-error-rate 0.01

      - name: Promote 100% Rollout Across All Clouds
        run: |
          echo "Promoting canary to 100% on AWS, GCP, and Azure..."`;

  const cloudflareWorker = `// Cloudflare Anycast Dynamic Routing & Failover Worker
export default {
  async fetch(request, env, ctx) {
    const primaryEndpoints = [
      { name: "aws", url: "https://aws-east.internal.cloudapp.net", weight: ${aws?.weight || 45} },
      { name: "gcp", url: "https://gcp-central.internal.cloudapp.net", weight: ${gcp?.weight || 35} },
      { name: "azure", url: "https://azure-east.internal.cloudapp.net", weight: ${azure?.weight || 20} },
    ];

    // Evaluate dynamic health state with fallback
    let target = pickWeightedEndpoint(primaryEndpoints);

    try {
      const response = await fetch(target.url + new URL(request.url).pathname, {
        headers: request.headers,
        method: request.method,
        body: request.body,
        cf: { cacheTtl: 60 }
      });

      if (response.status >= 500) {
        // Automatic cross-cloud circuit breaker failover!
        const fallback = primaryEndpoints.find(e => e.name !== target.name);
        return await fetch(fallback.url + new URL(request.url).pathname, request);
      }
      return response;
    } catch (err) {
      // Immediate failover to secondary cloud
      const fallback = primaryEndpoints.find(e => e.name !== target.name);
      return await fetch(fallback.url + new URL(request.url).pathname, request);
    }
  }
};

function pickWeightedEndpoint(endpoints) {
  const rand = Math.random() * 100;
  let accumulated = 0;
  for (const ep of endpoints) {
    accumulated += ep.weight;
    if (rand <= accumulated) return ep;
  }
  return endpoints[0];
}`;

  const currentCode =
    activeFile === 'terraform'
      ? terraformCode
      : activeFile === 'k8s'
      ? k8sCode
      : activeFile === 'github'
      ? githubWorkflow
      : cloudflareWorker;

  const currentFilename =
    activeFile === 'terraform'
      ? 'main.tf'
      : activeFile === 'k8s'
      ? 'keda-scaledobject.yaml'
      : activeFile === 'github'
      ? 'deploy-multicloud.yml'
      : 'worker-router.js';

  const handleCopy = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([currentCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = currentFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-neutral-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
              <Code2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">
                Multi-Cloud Infrastructure as Code (IaC) Bundle
              </h3>
              <p className="text-xs text-neutral-500">
                Customized for your configured weights ({aws?.weight || 45}% AWS, {gcp?.weight || 35}% GCP, {azure?.weight || 20}% Azure)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-neutral-200 bg-white px-6 text-xs font-medium">
          {[
            { id: 'terraform', label: 'Terraform / OpenTofu (main.tf)' },
            { id: 'k8s', label: 'Kubernetes KEDA (keda.yaml)' },
            { id: 'github', label: 'CI/CD Pipeline (GitHub Actions)' },
            { id: 'cloudflare', label: 'Failover Router (Cloudflare Worker)' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveFile(tab.id as any)}
              className={`py-3 px-3.5 border-b-2 font-medium transition-colors cursor-pointer ${
                activeFile === tab.id
                  ? 'border-neutral-900 text-neutral-900 font-semibold'
                  : 'border-transparent text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Action Bar */}
        <div className="px-6 py-2.5 bg-neutral-50 border-b border-neutral-200 flex items-center justify-between text-xs">
          <span className="font-mono text-neutral-600">{currentFilename}</span>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-700 flex items-center space-x-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download File</span>
            </button>
          </div>
        </div>

        {/* Code Content */}
        <div className="flex-1 overflow-auto p-6 bg-neutral-950">
          <pre className="text-xs font-mono text-neutral-200 leading-relaxed">
            {currentCode}
          </pre>
        </div>
      </div>
    </div>
  );
};
