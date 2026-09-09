import React from 'react';
import { Cloud, Server, Activity, DollarSign, Zap, Rocket, Cpu, Sparkles } from 'lucide-react';
import { MultiCloudStackConfig } from '../types';

interface HeaderProps {
  config: MultiCloudStackConfig;
  onOpenAiModal: () => void;
  onTriggerDeploy: () => void;
  onSimulateSurge: () => void;
  isSurging: boolean;
  totalQps: number;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  onOpenAiModal,
  onTriggerDeploy,
  onSimulateSurge,
  isSurging,
  totalQps,
}) => {
  const computeProviders = config.providers.filter((p) => p.provider !== 'cloudflare');
  const totalReplicas = computeProviders.reduce((acc, p) => acc + p.currentReplicas, 0);
  const totalCost = config.providers.reduce((acc, p) => acc + p.costPerHour, 0);
  const avgLatency = Math.round(
    computeProviders.reduce((acc, p) => acc + p.latencyMs, 0) / (computeProviders.length || 1)
  );

  return (
    <header className="border-b border-neutral-200 bg-white sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center shadow-xs">
              <Cloud className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center space-x-2.5">
                <h1 className="text-lg font-semibold text-neutral-900 tracking-tight">
                  CloudStack Orchestrator
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 animate-pulse"></span>
                  Active-Active Multi-Cloud
                </span>
                <span className="text-xs font-mono text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded border border-neutral-200">
                  {config.environment}
                </span>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                Automated scaling & zero-downtime multi-provider deployments
              </p>
            </div>
          </div>

          {/* Aggregated Real-Time Cloud Telemetry */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs text-neutral-600 bg-neutral-50 px-3.5 py-2 rounded-xl border border-neutral-200">
            <div className="flex items-center space-x-2">
              <Server className="w-4 h-4 text-blue-600" />
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-mono">Total Replicas</span>
                <span className="font-semibold text-neutral-900 text-sm">{totalReplicas} tasks</span>
              </div>
            </div>

            <div className="h-6 w-px bg-neutral-200 hidden sm:block"></div>

            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-mono">Ingress Rate</span>
                <span className="font-semibold text-neutral-900 text-sm font-mono">{totalQps.toLocaleString()} QPS</span>
              </div>
            </div>

            <div className="h-6 w-px bg-neutral-200 hidden sm:block"></div>

            <div className="flex items-center space-x-2">
              <Cpu className="w-4 h-4 text-amber-600" />
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-mono">P99 Latency</span>
                <span className="font-semibold text-neutral-900 text-sm font-mono">{avgLatency} ms</span>
              </div>
            </div>

            <div className="h-6 w-px bg-neutral-200 hidden sm:block"></div>

            <div className="flex items-center space-x-2">
              <DollarSign className="w-4 h-4 text-indigo-600" />
              <div>
                <span className="text-neutral-400 block text-[10px] uppercase font-mono">Run Rate</span>
                <span className="font-semibold text-neutral-900 text-sm font-mono">${totalCost.toFixed(2)}/hr</span>
              </div>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex items-center space-x-2.5">
            <button
              id="btn-simulate-surge"
              onClick={onSimulateSurge}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors flex items-center space-x-1.5 cursor-pointer ${
                isSurging
                  ? 'bg-amber-50 text-amber-800 border-amber-300 animate-pulse'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900'
              }`}
              title="Simulate high traffic surge to trigger auto-scaling across providers"
            >
              <Zap className={`w-3.5 h-3.5 ${isSurging ? 'text-amber-600' : 'text-neutral-500'}`} />
              <span>{isSurging ? 'Cooling Surge...' : 'Simulate Surge'}</span>
            </button>

            <button
              id="btn-trigger-canary"
              onClick={onTriggerDeploy}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Rocket className="w-3.5 h-3.5 text-blue-400" />
              <span>Deploy Canary</span>
            </button>

            <button
              id="btn-ai-architect"
              onClick={onOpenAiModal}
              className="px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-200" />
              <span>AI Architect</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
