// src/components/admin/ops-console/SettingsTab.tsx
//
// Extracted from OpsConsole.tsx -- see OverviewTab.tsx for context on
// this split. These env vars are a local-only, in-browser-session
// sandbox (see the parent's handleUpdateEnvVar comment) -- not a real
// secret store. Import/export/update handlers stay in the parent.
import React from 'react';

interface SettingsTabProps {
  envVars: Record<string, string>;
  setEnvVars: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onUpdateEnvVar: (key: string, val: string) => void;
  onExportConfig: () => void;
  onImportConfigFile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  configImportInputRef: React.RefObject<HTMLInputElement | null>;
}

export function SettingsTab({
  envVars,
  setEnvVars,
  onUpdateEnvVar,
  onExportConfig,
  onImportConfigFile,
  configImportInputRef
}: SettingsTabProps) {
  return (
    <div className="bg-slate-950 border border-slate-800 p-6 rounded-3xl space-y-6 animate-fade-in" id="cmd-settings-tab">

      <div className="border-b border-slate-800 pb-4 flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-slate-100 uppercase tracking-wider font-mono">Environment Configuration [SIMULATED]</h2>
          <p className="text-xxs text-slate-400">Local, in-browser-session sandbox only -- not a real secret store. Values here are never read by, or written back to, the actual running app.</p>
        </div>

        <div className="flex gap-2 font-mono text-[9px]">
          <button
            onClick={onExportConfig}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 py-1.5 px-3 rounded-lg border border-slate-800"
          >
            Export Config
          </button>
          <input
            ref={configImportInputRef}
            type="file"
            accept="application/json"
            onChange={onImportConfigFile}
            className="hidden"
          />
          <button
            onClick={() => configImportInputRef.current?.click()}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 py-1.5 px-3 rounded-lg border border-slate-800"
          >
            Import Config
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xxs">
        {Object.entries(envVars).map(([key, val]) => (
          <div key={key} className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2.5">
            <label className="block text-[9px] uppercase tracking-wider text-slate-400 font-black">{key}</label>
            <div className="flex gap-2">
              <input
                type={key.includes('KEY') || key.includes('SECRET') ? 'password' : 'text'}
                value={val}
                onChange={(e) => {
                  const temp = e.target.value;
                  setEnvVars(prev => ({ ...prev, [key]: temp }));
                }}
                className="bg-slate-950 border border-slate-800 rounded-xl text-xxs text-slate-100 p-2.5 grow focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => onUpdateEnvVar(key, val)}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold uppercase px-4 rounded-xl text-[9px]"
              >
                SAVE
              </button>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
