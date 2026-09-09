/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Layers,
  TrendingUp,
  Rocket,
  Activity,
  Code2,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Settings2,
} from 'lucide-react';
import { Header } from './components/Header';
import { StackCustomizer } from './components/StackCustomizer';
import { AutoScalingEngine } from './components/AutoScalingEngine';
import { DeploymentPipeline } from './components/DeploymentPipeline';
import { LiveTelemetryChaos } from './components/LiveTelemetryChaos';
import { AiArchitectModal } from './components/AiArchitectModal';
import { IacExporterModal } from './components/IacExporterModal';
import { AiDiagnosisModal } from './components/AiDiagnosisModal';
import { defaultStackConfig } from './data/defaultStacks';
import {
  MultiCloudStackConfig,
  DeploymentStrategy,
  ArchitectAIResponse,
} from './types';

export default function App() {
  const [config, setConfig] = useState<MultiCloudStackConfig>(defaultStackConfig);
  const [activeTab, setActiveTab] = useState<'stack' | 'scaling' | 'deployments' | 'telemetry' | 'iac'>('stack');

  // Interactive state
  const [simulatedQps, setSimulatedQps] = useState<number>(14500);
  const [isSurging, setIsSurging] = useState<boolean>(false);
  const [isDeploying, setIsDeploying] = useState<boolean>(false);

  // Modals
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [isIaCModalOpen, setIsIaCModalOpen] = useState<boolean>(false);
  const [isDiagnosisModalOpen, setIsDiagnosisModalOpen] = useState<boolean>(false);
  const [diagnosisData, setDiagnosisData] = useState<any>(null);
  const [diagnosisIncident, setDiagnosisIncident] = useState<string>('');

  // Subtle telemetry jitter loop to simulate live cloud monitoring
  useEffect(() => {
    const interval = setInterval(() => {
      setConfig((prev) => {
        const updatedProviders = prev.providers.map((p) => {
          if (p.status === 'degraded') return p;
          const jitterLatency = Math.max(15, Math.round(p.latencyMs + (Math.random() * 4 - 2)));
          const jitterCpu = Math.max(20, Math.min(95, Math.round(p.cpuUsage + (Math.random() * 3 - 1.5))));
          return {
            ...p,
            latencyMs: jitterLatency,
            cpuUsage: jitterCpu,
          };
        });
        return { ...prev, providers: updatedProviders };
      });
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Handle traffic surge simulation
  const handleSimulateSurge = () => {
    if (isSurging) {
      setIsSurging(false);
      setSimulatedQps(14500);
      return;
    }

    setIsSurging(true);
    setSimulatedQps(48000);

    // Auto-scale tasks across providers
    setConfig((prev) => {
      const updated = prev.providers.map((p) => {
        if (p.provider === 'cloudflare') return p;
        return {
          ...p,
          currentReplicas: Math.min(p.maxReplicas, p.currentReplicas + 10),
          cpuUsage: Math.min(88, p.cpuUsage + 25),
        };
      });
      return { ...prev, providers: updated };
    });

    setTimeout(() => {
      setIsSurging(false);
    }, 15000);
  };

  // Handle starting a multi-cloud deployment
  const handleStartDeployment = (strategy: DeploymentStrategy, targetVersion: string) => {
    setIsDeploying(true);
    setActiveTab('deployments');

    const newDeployment = {
      id: `deploy-${Date.now()}`,
      timestamp: new Date().toISOString(),
      version: targetVersion,
      strategy,
      status: 'in_progress' as const,
      providersInvolved: ['aws', 'gcp', 'azure'] as any,
      canaryWeight: strategy === 'canary' ? 10 : 50,
      errorRate: 0.01,
      p99Latency: 39,
      steps: [
        {
          title: 'Build Universal Multi-Arch OCI Image',
          status: 'in_progress' as const,
          durationMs: 5000,
          log: `Compiling release ${targetVersion} with amd64 / arm64 binaries...`,
        },
        {
          title: 'Deploy to AWS ECS Fargate us-east-1',
          provider: 'aws' as const,
          status: 'pending' as const,
          durationMs: 8000,
          log: 'Pending container warmup...',
        },
        {
          title: 'Deploy to GCP Cloud Run us-central1',
          provider: 'gcp' as const,
          status: 'pending' as const,
          durationMs: 6000,
          log: 'Pending revision promotion...',
        },
        {
          title: 'Run Automated SLA & Health Probes',
          status: 'pending' as const,
          durationMs: 5000,
          log: 'Waiting for canary traffic shift...',
        },
        {
          title: 'Promote 100% Traffic Across All Clouds',
          status: 'pending' as const,
          durationMs: 4000,
          log: 'Pending SLO verification...',
        },
      ],
    };

    setConfig((prev) => ({
      ...prev,
      currentDeployment: newDeployment,
    }));

    // Step-by-step progress simulation
    setTimeout(() => {
      setConfig((prev) => ({
        ...prev,
        currentDeployment: {
          ...prev.currentDeployment,
          steps: prev.currentDeployment.steps.map((s, idx) =>
            idx === 0 ? { ...s, status: 'completed' as const, log: 'Docker image pushed to ECR and Artifact Registry.' } :
            idx === 1 ? { ...s, status: 'in_progress' as const, log: 'Scaling 2 canary task replicas on AWS ECS...' } : s
          ),
        },
      }));
    }, 2000);

    setTimeout(() => {
      setConfig((prev) => ({
        ...prev,
        currentDeployment: {
          ...prev.currentDeployment,
          steps: prev.currentDeployment.steps.map((s, idx) =>
            idx <= 1 ? { ...s, status: 'completed' as const, log: 'AWS ECS Canary container healthy.' } :
            idx === 2 ? { ...s, status: 'in_progress' as const, log: 'Provisioning GCP Cloud Run zero-cold-start revision...' } : s
          ),
        },
      }));
    }, 4500);

    setTimeout(() => {
      setConfig((prev) => ({
        ...prev,
        currentDeployment: {
          ...prev.currentDeployment,
          canaryWeight: 25,
          steps: prev.currentDeployment.steps.map((s, idx) =>
            idx <= 2 ? { ...s, status: 'completed' as const, log: 'GCP Cloud Run active.' } :
            idx === 3 ? { ...s, status: 'in_progress' as const, log: 'Synthesizing 50,000 synthetic requests across regions...' } : s
          ),
        },
      }));
    }, 7000);

    setTimeout(() => {
      setConfig((prev) => ({
        ...prev,
        currentDeployment: {
          ...prev.currentDeployment,
          canaryWeight: 100,
          status: 'completed' as const,
          steps: prev.currentDeployment.steps.map((s) => ({
            ...s,
            status: 'completed' as const,
            log: s.log || 'Verified healthy with 0.00% error rate.',
          })),
        },
      }));
      setIsDeploying(false);
    }, 9500);
  };

  // Instant emergency rollback
  const handleRollback = () => {
    setConfig((prev) => ({
      ...prev,
      currentDeployment: {
        ...prev.currentDeployment,
        status: 'rolled_back',
        version: 'v2.4.0-stable (reverted)',
        canaryWeight: 0,
        errorRate: 0.0,
        p99Latency: 35,
        steps: prev.currentDeployment.steps.map((s) => ({
          ...s,
          status: 'completed',
          log: 'Traffic instantly rerouted to prior stable release snapshot.',
        })),
      },
    }));
  };

  // Run Gemini AI incident diagnosis
  const handleRunAiDiagnosis = async (incident: string, metrics: any) => {
    setDiagnosisIncident(incident);
    try {
      const res = await fetch('/api/ai/diagnose-deployment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentContext: incident,
          metrics,
          providerStatus: config.providers,
        }),
      });
      const data = await res.json();
      setDiagnosisData(data);
      setIsDiagnosisModalOpen(true);
    } catch (err) {
      console.error('Diagnosis failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100/60 text-neutral-900 flex flex-col font-sans selection:bg-neutral-900 selection:text-white">
      {/* Top Header */}
      <Header
        config={config}
        onOpenAiModal={() => setIsAiModalOpen(true)}
        onTriggerDeploy={() => handleStartDeployment('canary', 'v2.5.0-production')}
        onSimulateSurge={handleSimulateSurge}
        isSurging={isSurging}
        totalQps={simulatedQps}
      />

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Tabs Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-2">
          <div className="flex items-center space-x-1 sm:space-x-2">
            {[
              { id: 'stack', label: 'Stack Topology & Layers', icon: Layers },
              { id: 'scaling', label: 'Automated Scaling Engine', icon: TrendingUp },
              { id: 'deployments', label: 'Seamless Deployments', icon: Rocket },
              { id: 'telemetry', label: 'Telemetry & Failover Drill', icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 sm:px-4 py-2 text-xs font-semibold rounded-lg flex items-center space-x-2 transition-all cursor-pointer ${
                    isActive
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-2">
            <button
              id="btn-open-iac-bundle"
              onClick={() => setIsIaCModalOpen(true)}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 bg-white hover:bg-neutral-50 text-neutral-800 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-2xs"
            >
              <Code2 className="w-3.5 h-3.5 text-neutral-500" />
              <span>IaC & Terraform Code</span>
            </button>
          </div>
        </div>

        {/* Tab Views */}
        {activeTab === 'stack' && (
          <StackCustomizer
            config={config}
            onUpdateConfig={setConfig}
            onOpenIaCModal={() => setIsIaCModalOpen(true)}
          />
        )}

        {activeTab === 'scaling' && (
          <AutoScalingEngine
            config={config}
            onUpdateConfig={setConfig}
            simulatedQps={simulatedQps}
            onSimulatedQpsChange={setSimulatedQps}
          />
        )}

        {activeTab === 'deployments' && (
          <DeploymentPipeline
            config={config}
            onUpdateConfig={setConfig}
            isDeploying={isDeploying}
            onStartDeployment={handleStartDeployment}
            onRollback={handleRollback}
          />
        )}

        {activeTab === 'telemetry' && (
          <LiveTelemetryChaos
            config={config}
            onUpdateConfig={setConfig}
            onRunAiDiagnosis={handleRunAiDiagnosis}
            isDiagnosing={false}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white py-4 mt-12 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Multi-Cloud Orchestration: AWS, GCP, Azure, and Cloudflare Active-Active Mesh</span>
          </div>
          <div className="flex items-center space-x-4 font-mono text-[11px]">
            <span>Zero Single-Point-of-Failure</span>
            <span>•</span>
            <span>Instant Dynamic DNS Failover</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <AiArchitectModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onApplyStackToApp={() => {
          setIsAiModalOpen(false);
        }}
      />

      <IacExporterModal
        isOpen={isIaCModalOpen}
        onClose={() => setIsIaCModalOpen(false)}
        config={config}
      />

      <AiDiagnosisModal
        isOpen={isDiagnosisModalOpen}
        onClose={() => setIsDiagnosisModalOpen(false)}
        diagnosisData={diagnosisData}
        incidentTitle={diagnosisIncident}
      />
    </div>
  );
}
