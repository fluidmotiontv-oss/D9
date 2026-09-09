import React, { useState } from 'react';
import {
  Rocket,
  GitCommit,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Play,
  Check,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Terminal,
} from 'lucide-react';
import { MultiCloudStackConfig, DeploymentEvent, DeploymentStrategy, CloudProvider } from '../types';

interface DeploymentPipelineProps {
  config: MultiCloudStackConfig;
  onUpdateConfig: (updated: MultiCloudStackConfig) => void;
  isDeploying: boolean;
  onStartDeployment: (strategy: DeploymentStrategy, targetVersion: string) => void;
  onRollback: () => void;
}

export const DeploymentPipeline: React.FC<DeploymentPipelineProps> = ({
  config,
  onUpdateConfig,
  isDeploying,
  onStartDeployment,
  onRollback,
}) => {
  const [selectedStrategy, setSelectedStrategy] = useState<DeploymentStrategy>('canary');
  const [newVersionTag, setNewVersionTag] = useState('v2.5.0-rc1');
  const [activeLogStep, setActiveLogStep] = useState<number>(0);

  const deployment = config.currentDeployment;

  const handleTrigger = () => {
    if (isDeploying) return;
    onStartDeployment(selectedStrategy, newVersionTag);
  };

  return (
    <div className="space-y-6">
      {/* Current Active Release & Strategy Selector */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Rocket className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-semibold text-neutral-900">
                Multi-Cloud Seamless Deployment Pipeline
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Automated zero-downtime rollouts across AWS Fargate, GCP Cloud Run, and Azure Container Apps with automated health verification.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onRollback}
              disabled={isDeploying}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-200 text-red-700 bg-red-50 hover:bg-red-100 transition-colors flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Instant Rollback</span>
            </button>
          </div>
        </div>

        {/* Deployment Form */}
        <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-4 space-y-1.5">
            <label className="text-xs font-medium text-neutral-700 block">Release Version Tag</label>
            <div className="relative">
              <GitCommit className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={newVersionTag}
                onChange={(e) => setNewVersionTag(e.target.value)}
                disabled={isDeploying}
                className="w-full text-xs font-mono pl-9 pr-3 py-2 border border-neutral-300 rounded-lg text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="e.g. v2.5.0"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <label className="text-xs font-medium text-neutral-700 block">Cross-Cloud Rollout Strategy</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'canary', label: 'Canary (10% → 100%)' },
                { id: 'blue_green', label: 'Blue / Green' },
                { id: 'rolling', label: 'Rolling Update' },
              ].map((strat) => (
                <button
                  key={strat.id}
                  type="button"
                  onClick={() => setSelectedStrategy(strat.id as DeploymentStrategy)}
                  disabled={isDeploying}
                  className={`px-2.5 py-2 text-xs font-medium rounded-lg border text-center transition-colors cursor-pointer ${
                    selectedStrategy === strat.id
                      ? 'bg-neutral-900 text-white border-neutral-900'
                      : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  {strat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <button
              onClick={handleTrigger}
              disabled={isDeploying || !newVersionTag.trim()}
              className="w-full py-2.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isDeploying ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Deploying Across Clouds...</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Execute Deployment</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Deployment Status & Stage Pipeline Visualizer */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div className="flex items-center space-x-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                deployment.status === 'completed'
                  ? 'bg-emerald-500'
                  : deployment.status === 'in_progress' || deployment.status === 'promoting'
                  ? 'bg-blue-500 animate-ping'
                  : deployment.status === 'rolled_back'
                  ? 'bg-red-500'
                  : 'bg-amber-500'
              }`}
            ></span>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Release {deployment.version}
                </h3>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-neutral-100 text-neutral-700 border border-neutral-200">
                  {deployment.strategy}
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-medium capitalize ${
                    deployment.status === 'completed'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : deployment.status === 'rolled_back'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {deployment.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-neutral-500">
                Targeting providers: AWS us-east-1, GCP us-central1, Azure eastus2
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-xs font-mono">
            <div className="flex items-center space-x-1.5 text-neutral-600">
              <span className="text-neutral-400">Canary Weight:</span>
              <span className="font-bold text-neutral-900">{deployment.canaryWeight}%</span>
            </div>
            <div className="flex items-center space-x-1.5 text-neutral-600">
              <span className="text-neutral-400">Error Rate:</span>
              <span
                className={`font-bold ${
                  (deployment.errorRate || 0) > 1 ? 'text-red-600' : 'text-emerald-600'
                }`}
              >
                {deployment.errorRate}%
              </span>
            </div>
            <div className="flex items-center space-x-1.5 text-neutral-600">
              <span className="text-neutral-400">P99:</span>
              <span className="font-bold text-neutral-900">{deployment.p99Latency} ms</span>
            </div>
          </div>
        </div>

        {/* Step Progression */}
        <div className="pt-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {deployment.steps.map((step, idx) => {
              const isCompleted = step.status === 'completed';
              const isInProgress = step.status === 'in_progress';
              const isFailed = step.status === 'failed';
              const isSelected = activeLogStep === idx;

              return (
                <button
                  key={idx}
                  onClick={() => setActiveLogStep(idx)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/40 shadow-xs ring-1 ring-blue-500'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-neutral-400">Step 0{idx + 1}</span>
                    <div>
                      {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                      {isInProgress && (
                        <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      )}
                      {isFailed && <AlertCircle className="w-4 h-4 text-red-600" />}
                      {step.status === 'pending' && <span className="w-2 h-2 rounded-full bg-neutral-300 inline-block"></span>}
                    </div>
                  </div>

                  <div className="text-xs font-semibold text-neutral-900 line-clamp-2">
                    {step.title}
                  </div>

                  {step.provider && (
                    <span className="inline-block mt-1.5 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-neutral-100 text-neutral-700">
                      {step.provider}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Interactive Step Log Terminal */}
          <div className="rounded-xl bg-neutral-950 text-neutral-100 p-4 font-mono text-xs shadow-inner space-y-2">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-2 text-[11px] text-neutral-400">
              <div className="flex items-center space-x-2">
                <Terminal className="w-3.5 h-3.5 text-blue-400" />
                <span>Multi-Cloud Deployment Log Stream</span>
                <span className="text-neutral-600">•</span>
                <span className="text-neutral-300">
                  {deployment.steps[activeLogStep]?.title || 'System Execution Log'}
                </span>
              </div>
              <span className="text-[10px] bg-neutral-800 px-2 py-0.5 rounded text-neutral-300">
                Duration: {((deployment.steps[activeLogStep]?.durationMs || 15000) / 1000).toFixed(1)}s
              </span>
            </div>

            <div className="pt-2 text-neutral-300 space-y-1">
              <p className="text-emerald-400 font-semibold">
                &gt; cloudstack-deploy --target-release={deployment.version} --clouds=aws,gcp,azure
              </p>
              <p className="text-neutral-400">
                [info] Orchestrator authenticated against Cloudflare Anycast, AWS ECS, GCP Cloud Run, and Azure Container Apps.
              </p>
              <p className="text-neutral-300">
                [step-{activeLogStep + 1}] {deployment.steps[activeLogStep]?.log || 'Process completed with zero container restart exceptions.'}
              </p>
              <p className="text-neutral-400">
                [telemetry] Health check probes 200 OK from 12 global vantage points. Zero packet drop reported.
              </p>
              {isDeploying && (
                <p className="text-blue-400 flex items-center space-x-1.5 animate-pulse">
                  <span>Executing live multi-region container sync...</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
