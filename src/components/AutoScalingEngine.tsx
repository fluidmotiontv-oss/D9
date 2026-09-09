import React, { useState } from 'react';
import {
  TrendingUp,
  Cpu,
  Activity,
  Clock,
  Zap,
  Sliders,
  CheckCircle,
  AlertTriangle,
  Plus,
  Trash2,
  HelpCircle,
  ArrowRight,
} from 'lucide-react';
import { MultiCloudStackConfig, AutoScalingRule, CloudProvider } from '../types';

interface AutoScalingEngineProps {
  config: MultiCloudStackConfig;
  onUpdateConfig: (updated: MultiCloudStackConfig) => void;
  simulatedQps: number;
  onSimulatedQpsChange: (qps: number) => void;
}

export const AutoScalingEngine: React.FC<AutoScalingEngineProps> = ({
  config,
  onUpdateConfig,
  simulatedQps,
  onSimulatedQpsChange,
}) => {
  const [showAddRuleModal, setShowAddRuleModal] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newMetricType, setNewMetricType] = useState<AutoScalingRule['metricType']>('cpu');
  const [newTargetValue, setNewTargetValue] = useState(70);
  const [newBurstProvider, setNewBurstProvider] = useState<CloudProvider>('gcp');

  const computeProviders = config.providers.filter((p) => p.provider !== 'cloudflare');

  // Interactive calculation of required replicas based on simulated QPS
  // Baseline: 1 replica handles ~300 QPS comfortably.
  const baselineCapacityPerReplica = 300;
  const totalRequiredReplicas = Math.max(
    computeProviders.reduce((sum, p) => sum + p.minReplicas, 0),
    Math.ceil(simulatedQps / baselineCapacityPerReplica)
  );

  // Distribute replicas according to weights
  const simulatedProviderStats = computeProviders.map((p) => {
    const allocatedReplicas = Math.min(
      p.maxReplicas,
      Math.max(p.minReplicas, Math.round(totalRequiredReplicas * (p.weight / 100)))
    );
    const capacity = allocatedReplicas * baselineCapacityPerReplica;
    const providerQps = simulatedQps * (p.weight / 100);
    const simulatedCpu = Math.min(98, Math.max(15, Math.round((providerQps / capacity) * 75)));
    const simulatedLatency = Math.round(25 + (simulatedCpu > 80 ? (simulatedCpu - 80) * 3.5 : 0) + (100 - p.weight) * 0.1);
    const simulatedCost = allocatedReplicas * 0.14; // $0.14 per replica hour average

    return {
      ...p,
      simulatedReplicas: allocatedReplicas,
      simulatedCpu,
      simulatedLatency,
      simulatedCost,
      isBursting: simulatedCpu > 80,
    };
  });

  const totalSimulatedCost = simulatedProviderStats.reduce((acc, p) => acc + p.simulatedCost, 0);

  const handleToggleRule = (ruleId: string) => {
    const updated = config.scalingRules.map((r) =>
      r.id === ruleId ? { ...r, enabled: !r.enabled } : r
    );
    onUpdateConfig({ ...config, scalingRules: updated });
  };

  const handleDeleteRule = (ruleId: string) => {
    const updated = config.scalingRules.filter((r) => r.id !== ruleId);
    onUpdateConfig({ ...config, scalingRules: updated });
  };

  const handleAddRule = () => {
    if (!newRuleName.trim()) return;
    const units: Record<AutoScalingRule['metricType'], string> = {
      cpu: '%',
      memory: '%',
      requests_per_sec: 'req/s',
      latency_p99: 'ms',
      queue_depth: 'msgs',
    };

    const newRule: AutoScalingRule = {
      id: `rule-${Date.now()}`,
      name: newRuleName.trim(),
      metricType: newMetricType,
      targetValue: newTargetValue,
      unit: units[newMetricType] || '%',
      evaluationWindowSeconds: 60,
      scaleUpStep: 4,
      scaleDownStep: 2,
      cooldownPeriodSeconds: 180,
      crossCloudBursting: true,
      burstProvider: newBurstProvider,
      enabled: true,
    };

    onUpdateConfig({
      ...config,
      scalingRules: [...config.scalingRules, newRule],
    });
    setNewRuleName('');
    setShowAddRuleModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Live Interactive Scaling Simulator */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-neutral-900">
                Multi-Cloud Automated Scaling Simulator
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Adjust simulated global traffic load to inspect how cross-cloud HPA automatically scales containers and bursts across providers.
            </p>
          </div>

          <div className="flex items-center space-x-2 text-xs font-mono bg-neutral-100 px-3 py-1.5 rounded-lg border border-neutral-200">
            <span className="text-neutral-500">Total Autoscaled Tasks:</span>
            <span className="font-bold text-neutral-900">
              {simulatedProviderStats.reduce((sum, p) => sum + p.simulatedReplicas, 0)} replicas
            </span>
          </div>
        </div>

        {/* Slider Controls */}
        <div className="pt-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-neutral-700 flex items-center space-x-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-600" />
              <span>Simulated Ingress Load:</span>
              <span className="font-bold font-mono text-blue-700 text-sm ml-1">
                {simulatedQps.toLocaleString()} QPS
              </span>
            </span>
            <div className="flex space-x-1.5">
              {[2500, 10000, 25000, 50000].map((preset) => (
                <button
                  key={preset}
                  onClick={() => onSimulatedQpsChange(preset)}
                  className={`px-2 py-1 text-[11px] rounded border cursor-pointer ${
                    simulatedQps === preset
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  {(preset / 1000).toFixed(preset % 1000 === 0 ? 0 : 1)}k
                </button>
              ))}
            </div>
          </div>

          <input
            type="range"
            min="1000"
            max="60000"
            step="1000"
            value={simulatedQps}
            onChange={(e) => onSimulatedQpsChange(Number(e.target.value))}
            className="w-full h-2 bg-neutral-200 rounded-lg cursor-pointer accent-blue-600"
          />

          <div className="flex justify-between text-[11px] text-neutral-400 font-mono">
            <span>1,000 QPS (Baseline)</span>
            <span>25,000 QPS (Moderate Peak)</span>
            <span>60,000 QPS (High Burst)</span>
          </div>
        </div>

        {/* Live Multi-Cloud Allocation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
          {simulatedProviderStats.map((p) => {
            const providerColors: Record<CloudProvider, { badge: string; border: string; bar: string }> = {
              aws: { badge: 'bg-amber-50 text-amber-800 border-amber-200', border: 'border-amber-200', bar: 'bg-amber-500' },
              gcp: { badge: 'bg-blue-50 text-blue-800 border-blue-200', border: 'border-blue-200', bar: 'bg-blue-500' },
              azure: { badge: 'bg-sky-50 text-sky-800 border-sky-200', border: 'border-sky-200', bar: 'bg-sky-500' },
              cloudflare: { badge: 'bg-orange-50 text-orange-800 border-orange-200', border: 'border-orange-200', bar: 'bg-orange-500' },
              digitalocean: { badge: 'bg-indigo-50 text-indigo-800 border-indigo-200', border: 'border-indigo-200', bar: 'bg-indigo-500' },
            };
            const col = providerColors[p.provider] || providerColors.aws;

            return (
              <div
                key={p.provider}
                className={`p-4 rounded-xl border ${col.border} bg-white shadow-2xs space-y-3.5`}
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase font-mono border ${col.badge}`}>
                    {p.provider}
                  </span>
                  <span className="text-xs font-mono text-neutral-500">
                    Target: {p.weight}% traffic
                  </span>
                </div>

                <div>
                  <div className="text-xs font-medium text-neutral-900">{p.name}</div>
                  <div className="text-[11px] text-neutral-500">{p.serviceType}</div>
                </div>

                {/* Metrics Breakdown */}
                <div className="space-y-2 text-xs pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] text-neutral-600 mb-1">
                      <span>Simulated CPU Load</span>
                      <span className={`font-mono font-semibold ${p.simulatedCpu > 80 ? 'text-amber-600' : 'text-neutral-900'}`}>
                        {p.simulatedCpu}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          p.simulatedCpu > 80 ? 'bg-amber-500' : col.bar
                        }`}
                        style={{ width: `${p.simulatedCpu}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-100 text-[11px]">
                    <div>
                      <span className="text-neutral-400 block text-[10px]">Autoscaled Tasks</span>
                      <span className="font-bold text-neutral-900 text-xs font-mono">
                        {p.simulatedReplicas} / {p.maxReplicas}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 block text-[10px]">P99 Latency</span>
                      <span className="font-bold text-neutral-900 text-xs font-mono">
                        {p.simulatedLatency} ms
                      </span>
                    </div>
                  </div>

                  {p.isBursting && (
                    <div className="p-2 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-800 flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>CPU threshold reached. Cross-cloud overflow policy active.</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Auto-Scaling Policies & Rules Manager */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-neutral-700" />
              <h2 className="text-base font-semibold text-neutral-900">
                Cross-Cloud Auto-Scaling Policies
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Thresholds and triggers evaluated continuously by KEDA and multi-provider autoscalers.
            </p>
          </div>

          <button
            onClick={() => setShowAddRuleModal(true)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Scaling Rule</span>
          </button>
        </div>

        <div className="divide-y divide-neutral-100 pt-2">
          {config.scalingRules.map((rule) => (
            <div
              key={rule.id}
              className={`py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                rule.enabled ? 'opacity-100' : 'opacity-50'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2.5">
                  <button
                    onClick={() => handleToggleRule(rule.id)}
                    className={`w-4 h-4 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                      rule.enabled
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-white border-neutral-300'
                    }`}
                  >
                    {rule.enabled && <CheckCircle className="w-3.5 h-3.5" />}
                  </button>
                  <span className="text-xs font-semibold text-neutral-900">{rule.name}</span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-neutral-100 text-neutral-700 border border-neutral-200 uppercase">
                    {rule.metricType}
                  </span>
                </div>

                <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-x-4 gap-y-1 pl-6">
                  <span>
                    Trigger: <span className="font-semibold text-neutral-900 font-mono">&gt; {rule.targetValue} {rule.unit}</span>
                  </span>
                  <span>
                    Evaluation: <span className="font-mono text-neutral-800">{rule.evaluationWindowSeconds}s</span>
                  </span>
                  <span>
                    Scale Steps: <span className="font-mono text-emerald-600">+{rule.scaleUpStep}</span> /{' '}
                    <span className="font-mono text-amber-600">-{rule.scaleDownStep}</span>
                  </span>
                  <span>
                    Cooldown: <span className="font-mono text-neutral-800">{rule.cooldownPeriodSeconds}s</span>
                  </span>
                </div>
              </div>

              <div className="flex items-center space-x-3 pl-6 lg:pl-0">
                {rule.crossCloudBursting && rule.burstProvider && (
                  <div className="px-2.5 py-1 rounded bg-blue-50 text-blue-800 border border-blue-200 text-xs flex items-center space-x-1.5">
                    <Zap className="w-3 h-3 text-blue-600" />
                    <span>Cross-Cloud Bursting to</span>
                    <span className="font-bold uppercase font-mono">{rule.burstProvider}</span>
                  </div>
                )}

                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                  title="Delete scaling rule"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Rule Modal */}
      {showAddRuleModal && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-neutral-900">Add Scaling Policy</h3>
            <p className="text-xs text-neutral-500">
              Define metric targets and cross-cloud bursting behavior to safeguard service level agreements.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-neutral-700 block mb-1">Rule Name</label>
                <input
                  type="text"
                  placeholder="e.g. Memory Saturation Protector, Webhook Bursting"
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-neutral-700 block mb-1">Metric Type</label>
                  <select
                    value={newMetricType}
                    onChange={(e) => setNewMetricType(e.target.value as AutoScalingRule['metricType'])}
                    className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="cpu">CPU Utilization (%)</option>
                    <option value="memory">Memory Saturation (%)</option>
                    <option value="requests_per_sec">Requests per Sec (QPS)</option>
                    <option value="latency_p99">P99 Latency (ms)</option>
                    <option value="queue_depth">Message Queue Depth</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-neutral-700 block mb-1">Target Threshold</label>
                  <input
                    type="number"
                    value={newTargetValue}
                    onChange={(e) => setNewTargetValue(Number(e.target.value))}
                    className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-neutral-700 block mb-1">Secondary Cloud Burst Target</label>
                <select
                  value={newBurstProvider}
                  onChange={(e) => setNewBurstProvider(e.target.value as CloudProvider)}
                  className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="gcp">Google Cloud (Cloud Run Serverless)</option>
                  <option value="aws">Amazon Web Services (Fargate ECS)</option>
                  <option value="azure">Microsoft Azure (Container Apps)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-200">
              <button
                onClick={() => setShowAddRuleModal(false)}
                className="px-3 py-1.5 text-xs text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAddRule}
                disabled={!newRuleName.trim()}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                Create Policy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
