import React from 'react';
import { Sparkles, X, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';

interface AiDiagnosisModalProps {
  isOpen: boolean;
  onClose: () => void;
  diagnosisData: {
    diagnosis?: string;
    immediateAction?: string;
    mitigationSteps?: string[];
  } | null;
  incidentTitle: string;
}

export const AiDiagnosisModal: React.FC<AiDiagnosisModalProps> = ({
  isOpen,
  onClose,
  diagnosisData,
  incidentTitle,
}) => {
  if (!isOpen || !diagnosisData) return null;

  return (
    <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-neutral-200 max-w-xl w-full p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-neutral-900">
                Gemini AI Cloud Incident Diagnostics
              </h3>
              <p className="text-xs text-neutral-500">{incidentTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-700 rounded cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5 text-xs text-neutral-800">
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
            <span className="font-semibold text-amber-900 block mb-1">Automated Root Cause Diagnosis:</span>
            <p className="text-amber-950 leading-relaxed">{diagnosisData.diagnosis}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200">
            <span className="font-semibold text-blue-900 block mb-1">Immediate Corrective Action:</span>
            <p className="text-blue-950 leading-relaxed font-mono text-[11px]">
              {diagnosisData.immediateAction}
            </p>
          </div>

          {diagnosisData.mitigationSteps && diagnosisData.mitigationSteps.length > 0 && (
            <div>
              <span className="font-semibold text-neutral-900 block mb-2">Automated Multi-Cloud Runbook:</span>
              <ul className="space-y-1.5">
                {diagnosisData.mitigationSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200 flex items-center space-x-2 text-neutral-800"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-neutral-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-neutral-900 text-white hover:bg-neutral-800 cursor-pointer"
          >
            Dismiss Diagnostics
          </button>
        </div>
      </div>
    </div>
  );
};
