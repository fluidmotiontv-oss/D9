export type CloudProvider = 'aws' | 'gcp' | 'azure' | 'cloudflare' | 'digitalocean';

export type DeploymentStrategy = 'canary' | 'blue_green' | 'rolling' | 'shadow';

export type WorkloadType =
  | 'microservices'
  | 'high_traffic_api'
  | 'ai_inference'
  | 'event_driven_streaming'
  | 'fullstack_monolith'
  | 'edge_distributed';

export interface ProviderAllocation {
  provider: CloudProvider;
  name: string;
  region: string;
  serviceType: string; // e.g. "AWS ECS Fargate", "GCP Cloud Run", "Azure Container Apps"
  weight: number; // percentage 0-100
  minReplicas: number;
  maxReplicas: number;
  currentReplicas: number;
  cpuUsage: number;
  memoryUsage: number;
  latencyMs: number;
  costPerHour: number;
  status: 'healthy' | 'warning' | 'degraded' | 'scaling_up' | 'drained';
}

export interface StackLayer {
  id: string;
  name: string;
  category: 'ingress' | 'compute' | 'database' | 'cache' | 'storage' | 'queue';
  description: string;
  providers: {
    provider: CloudProvider;
    serviceName: string;
    region: string;
    tier: string;
    active: boolean;
  }[];
  activeStrategy: string;
}

export interface AutoScalingRule {
  id: string;
  name: string;
  metricType: 'cpu' | 'memory' | 'requests_per_sec' | 'latency_p99' | 'queue_depth';
  targetValue: number;
  unit: string;
  evaluationWindowSeconds: number;
  scaleUpStep: number;
  scaleDownStep: number;
  cooldownPeriodSeconds: number;
  crossCloudBursting: boolean;
  burstProvider?: CloudProvider;
  enabled: boolean;
}

export interface DeploymentEvent {
  id: string;
  timestamp: string;
  version: string;
  strategy: DeploymentStrategy;
  status: 'pending' | 'in_progress' | 'promoting' | 'completed' | 'rolled_back';
  providersInvolved: CloudProvider[];
  steps: {
    title: string;
    provider?: CloudProvider;
    status: 'completed' | 'in_progress' | 'pending' | 'failed';
    durationMs?: number;
    log?: string;
  }[];
  canaryWeight?: number;
  errorRate?: number;
  p99Latency?: number;
}

export interface MultiCloudStackConfig {
  id: string;
  name: string;
  workloadType: WorkloadType;
  environment: 'production' | 'staging' | 'disaster_recovery';
  globalDnsProvider: 'cloudflare' | 'route53_multiprovider' | 'ns1';
  failoverThresholdErrorRate: number; // e.g. 2%
  failoverLatencyToleranceMs: number; // e.g. 250ms
  providers: ProviderAllocation[];
  layers: StackLayer[];
  scalingRules: AutoScalingRule[];
  currentDeployment: DeploymentEvent;
}

export interface ArchitectAIResponse {
  source: string;
  architectureSummary: string;
  recommendations: string[];
  terraformSnippet: string;
  k8sSnippet: string;
  pipelineWorkflow: string;
}
