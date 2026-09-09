import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Flame,
  CheckCircle2,
  RefreshCw,
  Zap,
  ShieldAlert,
  ArrowRight,
  TrendingDown,
  Clock,
  Sparkles,
} from 'lucide-react';
import { MultiCloudStackConfig, ProviderAllocation, CloudProvider } from '../types';

interface LiveTelemetryChaosProps {
  config: MultiCloudStackConfig;
  onUpdateConfig: (updated: MultiCloudStackConfig) => void;
  onRunAiDiagnosis: (incident: string, metrics: any) => void;
  isDiagnosing: boolean;
}

export const LiveTelemetryChaos: React.FC<LiveTelemetryChaosProps> = ({
  config,
  onUpdateConfig,
  onRunAiDiagnosis,
  isDiagnosing,
}) => {
  const [activeChaos, setActiveChaos] = useState<string | null>(null);
  const [chaosLog, setChaosLog] = useState<string[]>([]);

  const handleInjectChaos = (chaosType: 'aws_outage' | 'gcp_latency' | 'azure_partition') => {
    setActiveChaos(chaosType);
    let logMsg = '';

    const updatedProviders = config.providers.map((p) => {
      if (chaosType === 'aws_outage' && p.provider === 'aws') {
        logMsg = 'SIMULATED OUTAGE: AWS us-east-1 power/network interruption. 5xx rate spiked to 92%.';
        return {
          ...p,
          status: 'degraded' as const,
          latencyMs: 980,
          cpuUsage: 99,
          weight: 0, // Drained!
        };
      }
      if (chaosType === 'gcp_latency' && p.provider === 'gcp') {
        logMsg = 'LATENCY SURGE: GCP us-central1 packet loss detected. P99 latency breached 640ms.';
        return {
          ...p,
          status: 'warning' as const,
          latencyMs: 640,
          weight: 10, // Throttled
        };
      }
      if (chaosType === 'azure_partition' && p.provider === 'azure') {
        logMsg = 'NETWORK PARTITION: Azure eastus2 API gateway intermittent timeouts.';
        return {
          ...p,
          status: 'degraded' as const,
          latencyMs: 420,
          weight: 0,
        };
      }
      return p;
    });

    // Compensate weights across healthy providers
    const healthy = updatedProviders.filter((p) => p.provider !== 'cloudflare' && p.weight > 0);
    const drained = updatedProviders.filter((p) => p.provider !== 'cloudflare' && p.weight === 0);
    if (drained.length > 0 && healthy.length > 0) {
      const perProviderBonus = Math.floor(45 / healthy.length);
      healthy.forEach((h) => {
        h.weight += perProviderBonus;
        h.currentReplicas += 6; // Autoscaled to absorb load!
      });
    }

    const timestamp = new Date().toLocaleTimeString();
    setChaosLog((prev) => [
      `[${timestamp}] ${logMsg}`,
      `[${timestamp}] Circuit Breaker Triggered: Cloudflare Anycast health probe marked endpoint DOWN.`,
      `[${timestamp}] Failover Engine: Re-routed traffic automatically to healthy providers without dropped requests.`,
      ...prev.slice(0, 10),
    ]);

    onUpdateConfig({
      ...config,
      providers: updatedProviders,
    });
  };

  const handleRestoreAll = () => {
    setActiveChaos(null);
    const restoredProviders = config.providers.map((p) => {
      if (p.provider === 'aws') return { ...p, status: 'healthy' as const, latencyMs: 38, cpuUsage: 54, weight: 45, currentReplicas: 12 };
      if (p.provider === 'gcp') return { ...p, status: 'healthy' as const, latencyMs: 42, cpuUsage: 48, weight: 35, currentReplicas: 9 };
      if (p.provider === 'azure') return { ...p, status: 'healthy' as const, latencyMs: 46, cpuUsage: 51, weight: 20, currentReplicas: 5 };
      return p;
    });

    const timestamp = new Date().toLocaleTimeString();
    setChaosLog((prev) => [
      `[${timestamp}] SYSTEM RESTORED: All cloud regions healthy. Restoring baseline 45/35/20 traffic distribution.`,
      ...prev.slice(0, 10),
    ]);

    onUpdateConfig({
      ...config,
      providers: restoredProviders,
    });
  };

  const computeProviders = config.providers.filter((p) => p.provider !== 'cloudflare');

  return (
    <div className="space-y-6">
      {/* Real-Time Multi-Cloud Provider Health Matrix */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-neutral-900">
                Multi-Provider Real-Time Health Matrix
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Active probes every 5,000ms evaluating latency, TLS handshakes, HTTP 5xx error ratios, and compute utilization.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            {activeChaos && (
              <button
                onClick={handleRestoreAll}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Recover All Clouds</span>
              </button>
            )}
          </div>
        </div>

        {/* Matrix Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {computeProviders.map((p) => {
            const isDegraded = p.status === 'degraded';
            const isWarning = p.status === 'warning';

            return (
              <div
                key={p.provider}
                className={`p-4 rounded-xl border transition-all ${
                  isDegraded
                    ? 'border-red-300 bg-red-50/40 ring-1 ring-red-400'
                    : isWarning
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-neutral-200 bg-white shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold font-mono uppercase px-2 py-0.5 rounded bg-neutral-100 text-neutral-800">
                      {p.provider}
                    </span>
                    <span className="text-xs font-semibold text-neutral-900">{p.name}</span>
                  </div>

                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase font-mono ${
                      isDegraded
                        ? 'bg-red-100 text-red-800 border border-red-300'
                        : isWarning
                        ? 'bg-amber-100 text-amber-800 border border-amber-300'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                        isDegraded ? 'bg-red-600 animate-ping' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                    ></span>
                    {p.status}
                  </span>
                </div>

                <div className="mt-3 text-xs text-neutral-500">{p.serviceType}</div>

                <div className="grid grid-cols-3 gap-2 pt-4 border-t border-neutral-100 mt-3 text-xs">
                  <div>
                    <span className="text-[10px] text-neutral-400 block uppercase font-mono">Weight</span>
                    <span className="font-bold text-neutral-900 font-mono text-sm">{p.weight}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 block uppercase font-mono">P99 Latency</span>
                    <span
                      className={`font-bold font-mono text-sm ${
                        p.latencyMs > 200 ? 'text-red-600' : 'text-neutral-900'
                      }`}
                    >
                      {p.latencyMs} ms
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-neutral-400 block uppercase font-mono">Tasks</span>
                    <span className="font-bold text-neutral-900 font-mono text-sm">
                      {p.currentReplicas} pods
                    </span>
                  </div>
                </div>

                {isDegraded && (
                  <div className="mt-3 p-2 bg-red-100/70 border border-red-200 rounded text-[11px] text-red-800 flex items-center justify-between">
                    <span>Traffic drained to 0%. Failing over.</span>
                    <button
                      onClick={() =>
                        onRunAiDiagnosis(
                          `${p.provider} outage simulation`,
                          { latency: p.latencyMs, cpu: p.cpuUsage, provider: p.provider }
                        )
                      }
                      className="px-2 py-0.5 bg-red-800 text-white rounded text-[10px] font-medium hover:bg-red-900 cursor-pointer"
                    >
                      Diagnose AI
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Chaos Engineering & Failover Drill Simulator */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Flame className="w-4 h-4 text-amber-600" />
              <h2 className="text-base font-semibold text-neutral-900">
                Chaos Engineering & Automated Failover Testing
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Verify resilience by injecting failure scenarios. Watch Cloudflare Anycast & Route53 instantly shed traffic and trigger auto-scaling across surviving clouds.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleRestoreAll}
              className="px-3 py-1 text-xs text-neutral-600 hover:text-neutral-900 border border-neutral-300 rounded-lg cursor-pointer"
            >
              Reset State
            </button>
          </div>
        </div>

        {/* Chaos Triggers */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-4">
          <button
            onClick={() => handleInjectChaos('aws_outage')}
            className="p-3.5 rounded-xl border border-neutral-200 hover:border-red-300 bg-neutral-50 hover:bg-red-50/30 text-left transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-neutral-900 mb-1">
              <span className="group-hover:text-red-700">Simulate AWS us-east-1 Outage</span>
              <AlertTriangle className="w-4 h-4 text-amber-500 group-hover:text-red-600" />
            </div>
            <p className="text-[11px] text-neutral-500">
              Spikes 5xx error rate to 92%. Ingress circuit breaker will drain AWS and scale GCP/Azure to absorb 100% of traffic.
            </p>
          </button>

          <button
            onClick={() => handleInjectChaos('gcp_latency')}
            className="p-3.5 rounded-xl border border-neutral-200 hover:border-amber-300 bg-neutral-50 hover:bg-amber-50/30 text-left transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-neutral-900 mb-1">
              <span className="group-hover:text-amber-700">Inject GCP Latency Surge</span>
              <Clock className="w-4 h-4 text-neutral-400 group-hover:text-amber-600" />
            </div>
            <p className="text-[11px] text-neutral-500">
              Degrades GCP response time to 640ms. Dynamic latency steering throttles GCP to 10% and prioritizes AWS & Azure.
            </p>
          </button>

          <button
            onClick={() => handleInjectChaos('azure_partition')}
            className="p-3.5 rounded-xl border border-neutral-200 hover:border-sky-300 bg-neutral-50 hover:bg-sky-50/30 text-left transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-neutral-900 mb-1">
              <span className="group-hover:text-sky-700">Simulate Azure Partition</span>
              <ShieldAlert className="w-4 h-4 text-neutral-400 group-hover:text-sky-600" />
            </div>
            <p className="text-[11px] text-neutral-500">
              Triggers simulated network partition on eastus2. Cross-cloud consensus reroutes active queries to GCP Spanner.
            </p>
          </button>
        </div>

        {/* Live Failover Event Log */}
        {chaosLog.length > 0 && (
          <div className="mt-5 rounded-xl bg-neutral-900 text-neutral-200 p-4 font-mono text-xs shadow-inner space-y-1.5 max-h-48 overflow-y-auto">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider mb-2 font-bold flex items-center justify-between">
              <span>Automated Failover & Routing Event Stream</span>
              <span className="text-emerald-400">Zero Lost Transactions</span>
            </div>
            {chaosLog.map((log, idx) => (
              <div key={idx} className="text-[11px] text-neutral-300">
                {log}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
