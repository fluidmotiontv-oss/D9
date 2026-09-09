import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Check,
  Copy,
  Download,
  Server,
  Cloud,
  Layers,
  Code2,
  Terminal,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { ArchitectAIResponse, CloudProvider, WorkloadType } from '../types';

interface AiArchitectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyStackToApp: (aiData: ArchitectAIResponse) => void;
}

export const AiArchitectModal: React.FC<AiArchitectModalProps> = ({
  isOpen,
  onClose,
  onApplyStackToApp,
}) => {
  const [appName, setAppName] = useState('OmniScale API');
  const [workloadType, setWorkloadType] = useState<WorkloadType>('high_traffic_api');
  const [selectedProviders, setSelectedProviders] = useState<CloudProvider[]>(['aws', 'gcp', 'cloudflare']);
  const [trafficEstimate, setTrafficEstimate] = useState('50,000 QPS with sudden 10x spikes');
  const [scalingStrategy, setScalingStrategy] = useState('Active-Active Weighted Routing with KEDA Latency Bursting');
  const [budgetSensitivity, setBudgetSensitivity] = useState('Balanced Performance & Cost');
  const [customPrompt, setCustomPrompt] = useState('');

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ArchitectAIResponse | null>(null);
  const [activeTab, setActiveTab] = useState<'summary' | 'terraform' | 'k8s' | 'pipeline'>('summary');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleProvider = (provider: CloudProvider) => {
    if (selectedProviders.includes(provider)) {
      if (selectedProviders.length <= 2) return; // Keep at least 2 for multi-cloud
      setSelectedProviders(selectedProviders.filter((p) => p !== provider));
    } else {
      setSelectedProviders([...selectedProviders, provider]);
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/ai/architect-stack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appName,
          workloadType,
          primaryProviders: selectedProviders,
          regions: ['us-east-1', 'us-central1', 'europe-west1'],
          trafficEstimate,
          scalingStrategy,
          budgetSensitivity,
          customRequirements: customPrompt,
        }),
      });
      const data = await res.json();
      setResult(data);
      setActiveTab('summary');
    } catch (err) {
      console.error('Failed to generate architecture:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDownload = (text: string, filename: string) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const applyPreset = (
    title: string,
    type: WorkloadType,
    providers: CloudProvider[],
    scale: string,
    strategy: string
  ) => {
    setAppName(title);
    setWorkloadType(type);
    setSelectedProviders(providers);
    setTrafficEstimate(scale);
    setScalingStrategy(strategy);
  };

  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl border border-neutral-200 max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between bg-neutral-50/70">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-neutral-900">
                Gemini AI Multi-Cloud Stack Architect
              </h2>
              <p className="text-xs text-neutral-500">
                Specify workload parameters to generate custom multi-cloud infrastructure and zero-downtime automation code.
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick Presets */}
          <div>
            <span className="text-[11px] uppercase tracking-wider font-semibold font-mono text-neutral-500 block mb-2">
              Workload Archetype Presets
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() =>
                  applyPreset(
                    'Global SaaS API',
                    'high_traffic_api',
                    ['aws', 'gcp', 'cloudflare'],
                    '25,000 QPS global user traffic',
                    'Cloudflare Anycast + AWS Fargate & GCP Cloud Run with KEDA Autoscaler'
                  )
                }
                className="p-2.5 rounded-lg border border-neutral-200 hover:border-blue-300 hover:bg-blue-50/30 text-left text-xs transition-colors cursor-pointer"
              >
                <div className="font-semibold text-neutral-900">High-Availability SaaS</div>
                <div className="text-[11px] text-neutral-500">AWS + GCP + Cloudflare</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset(
                    'AI Inference Engine',
                    'ai_inference',
                    ['gcp', 'aws', 'azure'],
                    'Batch bursts to 100,000 concurrent tokens/s',
                    'Dynamic GPU/TPU bursting across GCP GKE and AWS Graviton'
                  )
                }
                className="p-2.5 rounded-lg border border-neutral-200 hover:border-blue-300 hover:bg-blue-50/30 text-left text-xs transition-colors cursor-pointer"
              >
                <div className="font-semibold text-neutral-900">AI Model Inference</div>
                <div className="text-[11px] text-neutral-500">GCP + AWS Graviton + Azure</div>
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset(
                    'Global FinTech Core',
                    'microservices',
                    ['aws', 'azure', 'cloudflare'],
                    '10,000 TPS with strict zero-loss consistency',
                    'Active-Active CockroachDB across AWS & Azure with <5ms edge routing'
                  )
                }
                className="p-2.5 rounded-lg border border-neutral-200 hover:border-blue-300 hover:bg-blue-50/30 text-left text-xs transition-colors cursor-pointer"
              >
                <div className="font-semibold text-neutral-900">FinTech Strong Resilience</div>
                <div className="text-[11px] text-neutral-500">AWS + Azure + CockroachDB</div>
              </button>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">Application Name</label>
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">Workload Profile</label>
              <select
                value={workloadType}
                onChange={(e) => setWorkloadType(e.target.value as WorkloadType)}
                className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="high_traffic_api">High-Throughput Web API (REST/GraphQL)</option>
                <option value="microservices">Distributed Container Microservices</option>
                <option value="ai_inference">AI/LLM Model Inference & Acceleration</option>
                <option value="event_driven_streaming">Event-Driven Streaming & Queues</option>
                <option value="edge_distributed">Edge-First Low Latency Workload</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">Traffic & Concurrency Scale</label>
              <input
                type="text"
                value={trafficEstimate}
                onChange={(e) => setTrafficEstimate(e.target.value)}
                className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-neutral-700 block mb-1">Cost & Budget Strategy</label>
              <select
                value={budgetSensitivity}
                onChange={(e) => setBudgetSensitivity(e.target.value)}
                className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Maximum Performance & Redundancy">Max Resilience & 99.999% SLA</option>
                <option value="Balanced Performance & Cost">Balanced Auto-Scaling & Cost</option>
                <option value="Aggressive Cost Optimization">Aggressive Cost-Optimized Bursting</option>
              </select>
            </div>
          </div>

          {/* Cloud Provider Selectors */}
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-2">Target Cloud Service Providers</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(['aws', 'gcp', 'azure', 'cloudflare'] as CloudProvider[]).map((prov) => {
                const isSelected = selectedProviders.includes(prov);
                return (
                  <button
                    key={prov}
                    type="button"
                    onClick={() => toggleProvider(prov)}
                    className={`p-2.5 rounded-xl border text-xs font-semibold uppercase font-mono flex items-center justify-between transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/50 text-blue-950 ring-1 ring-blue-500 shadow-2xs'
                        : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    <span>{prov}</span>
                    {isSelected ? <Check className="w-4 h-4 text-blue-600" /> : <div className="w-4 h-4"></div>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Additional Custom Requirements */}
          <div>
            <label className="text-xs font-medium text-neutral-700 block mb-1">Custom Architectural Instructions</label>
            <textarea
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. Include CockroachDB multi-region cluster, Redis write-through cache on AWS ElastiCache, and KEDA autoscaling based on SQS queue depth."
              rows={2}
              className="w-full text-xs border border-neutral-300 rounded-lg p-2.5 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
            ></textarea>
          </div>

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="w-full py-3 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition-colors flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Architecting Custom Multi-Cloud Stack with Gemini AI...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Custom Multi-Cloud Stack & IaC</span>
              </>
            )}
          </button>

          {/* AI Result View */}
          {result && (
            <div className="mt-6 border border-neutral-200 rounded-xl overflow-hidden bg-neutral-50/50">
              {/* Output Sub-Tabs */}
              <div className="flex border-b border-neutral-200 bg-white px-4 text-xs font-medium">
                {[
                  { id: 'summary', label: 'Architecture & Strategy' },
                  { id: 'terraform', label: 'Terraform / OpenTofu HCL' },
                  { id: 'k8s', label: 'Kubernetes KEDA Scaler' },
                  { id: 'pipeline', label: 'GitHub Actions CI/CD' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`py-3 px-3.5 border-b-2 font-medium transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'border-blue-600 text-blue-700 font-semibold'
                        : 'border-transparent text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Tab Contents */}
              <div className="p-5">
                {activeTab === 'summary' && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 text-xs text-blue-950 leading-relaxed">
                      <div className="font-semibold text-blue-900 mb-1 flex items-center space-x-1.5">
                        <ShieldCheck className="w-4 h-4 text-blue-700" />
                        <span>Architectural Topology Blueprint</span>
                      </div>
                      {result.architectureSummary}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider font-mono text-neutral-700">
                        Engineering Recommendations
                      </h4>
                      <ul className="space-y-2">
                        {result.recommendations?.map((rec, idx) => (
                          <li
                            key={idx}
                            className="p-3 rounded-lg bg-white border border-neutral-200 text-xs text-neutral-800 flex items-start space-x-2.5"
                          >
                            <span className="w-5 h-5 rounded-full bg-neutral-100 text-neutral-700 flex items-center justify-center font-mono text-[10px] shrink-0">
                              {idx + 1}
                            </span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === 'terraform' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-neutral-500">main.tf (AWS + GCP + Cloudflare)</span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleCopy(result.terraformSnippet, 'tf')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          {copiedKey === 'tf' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'tf' ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          onClick={() => handleDownload(result.terraformSnippet, 'main.tf')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-200 font-mono text-xs overflow-x-auto max-h-80 leading-relaxed">
                      {result.terraformSnippet}
                    </pre>
                  </div>
                )}

                {activeTab === 'k8s' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-neutral-500">keda-scaledobject.yaml</span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleCopy(result.k8sSnippet, 'k8s')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          {copiedKey === 'k8s' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'k8s' ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          onClick={() => handleDownload(result.k8sSnippet, 'keda-scaler.yaml')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-200 font-mono text-xs overflow-x-auto max-h-80 leading-relaxed">
                      {result.k8sSnippet}
                    </pre>
                  </div>
                )}

                {activeTab === 'pipeline' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-neutral-500">.github/workflows/deploy-multicloud.yml</span>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleCopy(result.pipelineWorkflow, 'gh')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          {copiedKey === 'gh' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedKey === 'gh' ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          onClick={() => handleDownload(result.pipelineWorkflow, 'deploy-multicloud.yml')}
                          className="px-2.5 py-1 text-xs border border-neutral-300 rounded bg-white hover:bg-neutral-50 flex items-center space-x-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                    <pre className="p-4 rounded-xl bg-neutral-950 text-neutral-200 font-mono text-xs overflow-x-auto max-h-80 leading-relaxed">
                      {result.pipelineWorkflow}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
