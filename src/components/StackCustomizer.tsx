import React, { useState } from 'react';
import {
  Layers,
  Sliders,
  Plus,
  Trash2,
  CheckCircle2,
  ExternalLink,
  Shield,
  Shuffle,
  RefreshCw,
  Globe,
  Database,
  Cpu,
  HardDrive,
  MessageSquare,
} from 'lucide-react';
import { MultiCloudStackConfig, ProviderAllocation, StackLayer, CloudProvider } from '../types';

interface StackCustomizerProps {
  config: MultiCloudStackConfig;
  onUpdateConfig: (updated: MultiCloudStackConfig) => void;
  onOpenIaCModal: () => void;
}

export const StackCustomizer: React.FC<StackCustomizerProps> = ({
  config,
  onUpdateConfig,
  onOpenIaCModal,
}) => {
  const [selectedLayerId, setSelectedLayerId] = useState<string>(config.layers[0]?.id || 'layer-compute');
  const [showAddLayerModal, setShowAddLayerModal] = useState(false);
  const [newLayerName, setNewLayerName] = useState('');
  const [newLayerCategory, setNewLayerCategory] = useState<StackLayer['category']>('compute');

  // Compute providers (AWS, GCP, Azure) excluding Cloudflare which is edge
  const computeProviders = config.providers.filter((p) => p.provider !== 'cloudflare');

  const handleWeightChange = (providerKey: CloudProvider, newWeight: number) => {
    const clamped = Math.max(5, Math.min(90, newWeight));
    const target = computeProviders.find((p) => p.provider === providerKey);
    if (!target) return;

    const others = computeProviders.filter((p) => p.provider !== providerKey);
    const totalRemaining = 100 - clamped;
    const currentOthersSum = others.reduce((acc, p) => acc + p.weight, 0) || 1;

    const updatedProviders = config.providers.map((p) => {
      if (p.provider === providerKey) {
        return { ...p, weight: clamped };
      }
      if (p.provider === 'cloudflare') {
        return p;
      }
      const proportional = Math.round((p.weight / currentOthersSum) * totalRemaining);
      return { ...p, weight: proportional };
    });

    // Clean up rounding errors on the last non-target provider
    const nonCloudflare = updatedProviders.filter((p) => p.provider !== 'cloudflare');
    const totalCalc = nonCloudflare.reduce((sum, p) => sum + p.weight, 0);
    if (totalCalc !== 100 && nonCloudflare.length > 0) {
      const diff = 100 - totalCalc;
      const lastOther = nonCloudflare.find((p) => p.provider !== providerKey);
      if (lastOther) {
        lastOther.weight += diff;
      }
    }

    onUpdateConfig({ ...config, providers: updatedProviders });
  };

  const handleProviderServiceChange = (
    providerKey: CloudProvider,
    newServiceType: string,
    newRegion: string
  ) => {
    const updatedProviders = config.providers.map((p) => {
      if (p.provider === providerKey) {
        return {
          ...p,
          serviceType: newServiceType,
          region: newRegion,
        };
      }
      return p;
    });
    onUpdateConfig({ ...config, providers: updatedProviders });
  };

  const handleToggleLayerProvider = (layerId: string, providerIdx: number) => {
    const updatedLayers = config.layers.map((layer) => {
      if (layer.id === layerId) {
        const updatedProviders = [...layer.providers];
        updatedProviders[providerIdx] = {
          ...updatedProviders[providerIdx],
          active: !updatedProviders[providerIdx].active,
        };
        return { ...layer, providers: updatedProviders };
      }
      return layer;
    });
    onUpdateConfig({ ...config, layers: updatedLayers });
  };

  const handleAddLayer = () => {
    if (!newLayerName.trim()) return;
    const newLayer: StackLayer = {
      id: `layer-${Date.now()}`,
      name: newLayerName.trim(),
      category: newLayerCategory,
      description: `Custom ${newLayerCategory} layer running across multiple clouds with synchronized state.`,
      providers: [
        {
          provider: 'aws',
          serviceName: 'AWS Managed Service',
          region: 'us-east-1',
          tier: 'Production Standard',
          active: true,
        },
        {
          provider: 'gcp',
          serviceName: 'GCP Serverless Engine',
          region: 'us-central1',
          tier: 'Autoscaling Tier',
          active: true,
        },
      ],
      activeStrategy: 'Cross-Cloud Active-Active Synchronization with Health Checking',
    };
    onUpdateConfig({
      ...config,
      layers: [...config.layers, newLayer],
    });
    setSelectedLayerId(newLayer.id);
    setNewLayerName('');
    setShowAddLayerModal(false);
  };

  const handleDeleteLayer = (layerId: string) => {
    if (config.layers.length <= 1) return;
    const updatedLayers = config.layers.filter((l) => l.id !== layerId);
    onUpdateConfig({ ...config, layers: updatedLayers });
    if (selectedLayerId === layerId) {
      setSelectedLayerId(updatedLayers[0]?.id || '');
    }
  };

  const getCategoryIcon = (category: StackLayer['category']) => {
    switch (category) {
      case 'ingress':
        return <Globe className="w-4 h-4 text-blue-500" />;
      case 'compute':
        return <Cpu className="w-4 h-4 text-emerald-500" />;
      case 'database':
        return <Database className="w-4 h-4 text-purple-500" />;
      case 'cache':
        return <Layers className="w-4 h-4 text-amber-500" />;
      case 'queue':
        return <MessageSquare className="w-4 h-4 text-indigo-500" />;
      default:
        return <HardDrive className="w-4 h-4 text-neutral-500" />;
    }
  };

  const activeLayer = config.layers.find((l) => l.id === selectedLayerId) || config.layers[0];

  return (
    <div className="space-y-6">
      {/* Overview & Multi-Cloud Ingress Traffic Routing Control */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-neutral-700" />
              <h2 className="text-base font-semibold text-neutral-900">
                Multi-Cloud Traffic Steering & Weight Allocation
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Cloudflare Anycast dynamically load-balances incoming user traffic across your target cloud providers.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={onOpenIaCModal}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 transition-colors flex items-center space-x-1.5 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-neutral-500" />
              <span>Export Terraform / IaC</span>
            </button>
          </div>
        </div>

        {/* Sliders for each compute provider */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          {computeProviders.map((p) => {
            const providerColors: Record<CloudProvider, { badge: string; border: string; accent: string }> = {
              aws: { badge: 'bg-amber-50 text-amber-800 border-amber-200', border: 'border-amber-200', accent: 'accent-amber-600' },
              gcp: { badge: 'bg-blue-50 text-blue-800 border-blue-200', border: 'border-blue-200', accent: 'accent-blue-600' },
              azure: { badge: 'bg-sky-50 text-sky-800 border-sky-200', border: 'border-sky-200', accent: 'accent-sky-600' },
              cloudflare: { badge: 'bg-orange-50 text-orange-800 border-orange-200', border: 'border-orange-200', accent: 'accent-orange-600' },
              digitalocean: { badge: 'bg-indigo-50 text-indigo-800 border-indigo-200', border: 'border-indigo-200', accent: 'accent-indigo-600' },
            };
            const col = providerColors[p.provider] || providerColors.aws;

            return (
              <div
                key={p.provider}
                className={`p-4 rounded-xl border ${col.border} bg-neutral-50/50 flex flex-col justify-between`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold uppercase font-mono border ${col.badge}`}>
                      {p.provider}
                    </span>
                    <span className="text-base font-bold font-mono text-neutral-900">
                      {p.weight}%
                    </span>
                  </div>

                  <div className="mt-2 text-xs">
                    <div className="font-medium text-neutral-900">{p.name}</div>
                    <div className="text-neutral-500 text-[11px] truncate">{p.region}</div>
                  </div>

                  {/* Runtime selector */}
                  <div className="mt-3 space-y-1.5">
                    <label className="text-[11px] font-medium text-neutral-600 block">Compute Runtime</label>
                    <select
                      value={p.serviceType}
                      onChange={(e) => handleProviderServiceChange(p.provider, e.target.value, p.region)}
                      className="w-full text-xs bg-white border border-neutral-300 rounded-md px-2 py-1.5 text-neutral-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {p.provider === 'aws' && (
                        <>
                          <option value="ECS Fargate (ARM64)">AWS ECS Fargate (Serverless Containers)</option>
                          <option value="EKS Kubernetes (Managed)">AWS EKS (Managed Kubernetes)</option>
                          <option value="Lambda Container (Serverless)">AWS Lambda Serverless Function</option>
                          <option value="App Runner">AWS App Runner</option>
                        </>
                      )}
                      {p.provider === 'gcp' && (
                        <>
                          <option value="Cloud Run 2nd Gen">GCP Cloud Run (Instant Concurrency)</option>
                          <option value="GKE Autopilot">GCP GKE Autopilot (Zero-ops K8s)</option>
                          <option value="Cloud Functions v2">GCP Cloud Functions (Event-Driven)</option>
                          <option value="Compute Engine MIG">GCP Managed Instance Group</option>
                        </>
                      )}
                      {p.provider === 'azure' && (
                        <>
                          <option value="Azure Container Apps">Azure Container Apps (Microservices)</option>
                          <option value="AKS Kubernetes">Azure AKS (Enterprise Kubernetes)</option>
                          <option value="Azure Functions Premium">Azure Functions Serverless</option>
                          <option value="Azure App Service">Azure App Service (Linux Web)</option>
                        </>
                      )}
                    </select>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-200">
                  <div className="flex justify-between text-[11px] text-neutral-500 mb-1.5">
                    <span>Traffic Split</span>
                    <span className="font-mono">{p.weight}% of users</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="80"
                    step="5"
                    value={p.weight}
                    onChange={(e) => handleWeightChange(p.provider, Number(e.target.value))}
                    className={`w-full h-1.5 bg-neutral-200 rounded-lg cursor-pointer ${col.accent}`}
                  />
                  <div className="flex justify-between text-[10px] text-neutral-400 mt-1 font-mono">
                    <span>Min {p.minReplicas} tasks</span>
                    <span>Max {p.maxReplicas} tasks</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Global Edge / Cloudflare Ingress Row */}
        <div className="mt-4 p-3.5 rounded-xl border border-orange-200 bg-orange-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center space-x-2.5">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold uppercase font-mono bg-orange-100 text-orange-900 border border-orange-300">
              Cloudflare Edge
            </span>
            <span className="text-neutral-700 font-medium">
              Global Anycast Routing (310+ edge POPs)
            </span>
            <span className="text-neutral-400 hidden md:inline">|</span>
            <span className="text-neutral-500 text-[11px] hidden md:inline">
              100% of ingress protected by WAF, DDoS mitigation, and SSL termination before multi-cloud fanout.
            </span>
          </div>
          <div className="flex items-center space-x-2 text-[11px] font-mono text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-md">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Health Probing: Active (Every 5s)</span>
          </div>
        </div>
      </div>

      {/* Interactive Architectural Layers Inspector */}
      <div className="bg-white rounded-xl border border-neutral-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-neutral-700" />
              <h2 className="text-base font-semibold text-neutral-900">
                Customized Stack Architecture Layers
              </h2>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Configure cross-provider redundancy, state synchronization, and failover mechanics for every tier of your application.
            </p>
          </div>

          <button
            onClick={() => setShowAddLayerModal(true)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Stack Layer</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5">
          {/* Layer List Tabs */}
          <div className="lg:col-span-4 space-y-2">
            {config.layers.map((layer) => {
              const isSelected = layer.id === selectedLayerId;
              return (
                <button
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50/50 shadow-xs'
                      : 'border-neutral-200 bg-white hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-neutral-100 border border-neutral-200">
                      {getCategoryIcon(layer.category)}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-neutral-900">{layer.name}</div>
                      <div className="text-[11px] text-neutral-500 capitalize">
                        {layer.category} • {layer.providers.filter((p) => p.active).length} clouds active
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono text-neutral-400">
                    {isSelected ? '→' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Layer Details & Cross-Cloud Redundancy */}
          <div className="lg:col-span-8 bg-neutral-50/60 rounded-xl border border-neutral-200 p-5">
            {activeLayer && (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
                  <div className="flex items-center space-x-2.5">
                    <div className="p-2 rounded-lg bg-white border border-neutral-200 shadow-2xs">
                      {getCategoryIcon(activeLayer.category)}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900">{activeLayer.name}</h3>
                      <p className="text-xs text-neutral-500">{activeLayer.description}</p>
                    </div>
                  </div>

                  {config.layers.length > 1 && (
                    <button
                      onClick={() => handleDeleteLayer(activeLayer.id)}
                      className="text-xs text-red-600 hover:text-red-700 flex items-center space-x-1 p-1 hover:bg-red-50 rounded cursor-pointer self-start sm:self-auto"
                      title="Remove this layer from stack"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove Layer</span>
                    </button>
                  )}
                </div>

                {/* Active Multi-Cloud Strategy */}
                <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
                  <div className="flex items-center space-x-2 text-xs font-medium text-neutral-700 mb-1">
                    <Shield className="w-3.5 h-3.5 text-blue-600" />
                    <span>Cross-Cloud Orchestration Strategy</span>
                  </div>
                  <input
                    type="text"
                    value={activeLayer.activeStrategy}
                    onChange={(e) => {
                      const updatedLayers = config.layers.map((l) =>
                        l.id === activeLayer.id ? { ...l, activeStrategy: e.target.value } : l
                      );
                      onUpdateConfig({ ...config, layers: updatedLayers });
                    }}
                    className="w-full text-xs font-mono bg-neutral-50 border border-neutral-300 rounded px-2.5 py-1.5 text-neutral-800"
                  />
                </div>

                {/* Services in this layer across providers */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-neutral-800 uppercase tracking-wider font-mono">
                    Service Providers & Regions in this Layer
                  </div>

                  <div className="space-y-2.5">
                    {activeLayer.providers.map((p, idx) => (
                      <div
                        key={idx}
                        className={`p-3.5 rounded-xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          p.active ? 'bg-white border-neutral-300 shadow-2xs' : 'bg-neutral-100 border-neutral-200 opacity-60'
                        }`}
                      >
                        <div className="flex items-start sm:items-center space-x-3">
                          <button
                            onClick={() => handleToggleLayerProvider(activeLayer.id, idx)}
                            className={`mt-0.5 sm:mt-0 w-5 h-5 rounded flex items-center justify-center border transition-colors cursor-pointer ${
                              p.active ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-neutral-300 text-transparent'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>

                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-xs font-bold uppercase font-mono px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700">
                                {p.provider}
                              </span>
                              <span className="text-xs font-semibold text-neutral-900">{p.serviceName}</span>
                            </div>
                            <div className="text-[11px] text-neutral-500 mt-0.5">
                              Region: <span className="font-mono text-neutral-700">{p.region}</span> • Tier:{' '}
                              <span className="text-neutral-700">{p.tier}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-2 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              p.active
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-neutral-200 text-neutral-600'
                            }`}
                          >
                            {p.active ? 'Sync Active' : 'Standby / Disabled'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal to add custom stack layer */}
      {showAddLayerModal && (
        <div className="fixed inset-0 z-50 bg-neutral-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-base font-semibold text-neutral-900">Add Custom Stack Layer</h3>
            <p className="text-xs text-neutral-500">
              Integrate another multi-cloud tier into your application stack for dedicated workloads.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-neutral-700 block mb-1">Layer Name</label>
                <input
                  type="text"
                  placeholder="e.g. AI Model Inference Cluster, Vector Database, Search Index"
                  value={newLayerName}
                  onChange={(e) => setNewLayerName(e.target.value)}
                  className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-neutral-700 block mb-1">Category</label>
                <select
                  value={newLayerCategory}
                  onChange={(e) => setNewLayerCategory(e.target.value as StackLayer['category'])}
                  className="w-full text-xs border border-neutral-300 rounded-lg px-3 py-2 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="compute">Compute / Workload Processing</option>
                  <option value="database">Database & Persistent State</option>
                  <option value="cache">In-Memory Cache & Session Sync</option>
                  <option value="queue">Event Queue & Pub/Sub Message Bus</option>
                  <option value="storage">Object Storage & Assets</option>
                  <option value="ingress">Ingress & API Gateway</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-neutral-200">
              <button
                onClick={() => setShowAddLayerModal(false)}
                className="px-3 py-1.5 text-xs text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAddLayer}
                disabled={!newLayerName.trim()}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
              >
                Add Layer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
