import React, { useState, useEffect } from 'react';
import { verifyOfflineCache } from './offlineStatus';
import {useEmbeddedModelStatus,prepareEmbeddedModel,setupError} from './embeddedModel';
import { NavTab, Language } from './types/sentinel';
import { Navbar } from './components/Navbar';
import { CommandCenter } from './components/CommandCenter';
import { LocalAssistant } from './components/LocalAssistant';
import { TacticalMap } from './components/TacticalMap';
import { DeployExporter } from './components/DeployExporter';
import { StockManager } from './components/StockManager';
import { BlackoutResilience } from './components/BlackoutResilience';
import { AboutSentinel } from './components/AboutSentinel';
import { SettingsPanel } from './components/SettingsPanel';

export default function App() {
  const [currentTab, setCurrentTab] = useState<NavTab>('command-center');
  const [language, setLanguage] = useState<Language>('fr');
  const [ecoMode, setEcoMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('sentinel_eco_mode_v2');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('sentinel_eco_mode_v2', JSON.stringify(ecoMode));
    } catch {}
  }, [ecoMode]);

  const [offlineReady, setOfflineReady] = useState(false);
  const model=useEmbeddedModelStatus();
  const fullOfflineReady=offlineReady&&model.phase==='cached';
  const prepareComplete=async()=>{
    const [ready]=await Promise.all([verifyOfflineCache(true),prepareEmbeddedModel()]);
    setOfflineReady(ready);
    window.dispatchEvent(new Event('qg-offline-checked'));
  };
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    let active = true;
    const sync = () => {
      setOnline(navigator.onLine);
      verifyOfflineCache().then(ready => { if (active) setOfflineReady(ready); });
    };
    sync();
    navigator.serviceWorker?.addEventListener('controllerchange', sync);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    window.addEventListener('pageshow', sync);
    window.addEventListener('qg-offline-checked', sync);
    return () => {
      active = false;
      navigator.serviceWorker?.removeEventListener('controllerchange', sync);
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
      window.removeEventListener('pageshow', sync);
      window.removeEventListener('qg-offline-checked', sync);
    };
  }, []);

  const toggleLanguage = () => {
    setLanguage(prev => (prev === 'fr' ? 'en' : 'fr'));
  };

  const toggleEcoMode = () => {
    setEcoMode(prev => !prev);
  };

  const isFr = language === 'fr';

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col antialiased bg-[#181c23] text-zinc-100 font-sans">
      {/* Top Bar Navigation */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        language={language}
        onToggleLanguage={toggleLanguage}
        ecoMode={ecoMode}
        onToggleEcoMode={toggleEcoMode}
      />

      {/* Main Viewport Container */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 pb-24 md:pb-8 min-w-0">
        <div role="status" className="mb-3 rounded-lg border border-[#3a4354] px-3 py-2 text-xs text-zinc-200">
          <strong>{fullOfflineReady
            ? (isFr ? 'Application et IA préparées hors connexion' : 'App and AI prepared offline')
            : offlineReady ? (isFr ? 'Noyau hors connexion prêt ; IA à préparer' : 'Offline core ready; AI setup pending')
            : (isFr ? 'Hors-ligne non vérifié' : 'Offline not verified')}</strong>
          {' · '}{online ? (isFr ? 'Réseau détecté' : 'Network detected') : (isFr ? 'Sans connexion' : 'Offline')}
          <p className="mt-1 text-zinc-300">{isFr
            ? 'Une seule préparation en Wi-Fi comprend le QG et son IA intégrée (~491 Mo). Le modèle se lancera automatiquement en ouvrant IA locale. Vérifiez le tout en mode avion.'
            : 'One Wi-Fi setup includes HQ and built-in AI (~491 MB). The model starts automatically when Local AI opens. Verify everything in airplane mode.'}</p>
          {model.phase==='downloading'&&<div className="mt-2"><p>{isFr?'Préparation complète':'Full setup'} : {model.progress}%</p><progress className="w-full" value={model.progress} max={100}/></div>}
          {!fullOfflineReady&&model.phase!=='downloading'&&model.phase!== 'checking'&&<button type="button" disabled={!online} onClick={()=>void prepareComplete()} className="mt-2 rounded-lg bg-amber-500 p-2 text-xs font-bold text-black disabled:opacity-50">{isFr?'Préparer le QG complet et son IA':'Prepare full HQ including AI'}</button>}
          {model.phase==='error'&&<p role="alert" className="text-amber-300">{setupError(model.error,isFr)}</p>}
        </div>

        {currentTab === 'command-center' && (
          <CommandCenter language={language} onNavigate={setCurrentTab} ecoMode={ecoMode} />
        )}

        {currentTab === 'tactical-map' && (
          <TacticalMap language={language} />
        )}

        {currentTab === 'emergency-docs' && (
          <DeployExporter language={language} />
        )}

        {currentTab === 'stocks' && (
          <StockManager language={language} />
        )}

        {currentTab === 'survival-llm' && (
          <LocalAssistant language={language} onNavigate={setCurrentTab} />
        )}

        {currentTab === 'blackout' && (
          <BlackoutResilience language={language} />
        )}

        {currentTab === 'settings' && (
          <SettingsPanel
            language={language}
            onToggleLanguage={toggleLanguage}
            ecoMode={ecoMode}
            onToggleEcoMode={toggleEcoMode}
          />
        )}

        {currentTab === 'about' && (
          <AboutSentinel language={language} />
        )}
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-[#2f3644] bg-[#14171d] py-3.5 mb-14 md:mb-0 text-xs text-zinc-400">
        <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-4 h-4 rounded-sm bg-[#242a34] border border-amber-500/60 p-0.5 flex items-center justify-center shrink-0">
              <img
                src="./assets/aistudio/noir_233aab2b.png"
                alt="Logo Sentinel"
                className="w-full h-full object-contain invert"
              />
            </div>
            <span className="font-bold tracking-wider text-zinc-200 truncate">
              LE QG DU SENTINEL
            </span>
            <span className="text-zinc-600 hidden sm:inline">·</span>
            <span className="hidden sm:inline text-[11px] truncate">
              {isFr ? 'Le Quartier Général autonome hors-ligne' : 'Autonomous offline headquarters'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <button
              onClick={() => setCurrentTab('about')}
              className="text-zinc-300 hover:text-amber-400 underline cursor-pointer"
            >
              {isFr ? 'À propos' : 'About'}
            </button>
            <span className="text-zinc-600">·</span>
            <span className="text-amber-400 font-semibold">
              {isFr ? 'Créé par LORN Digital Studio.' : 'Created by LORN Digital Studio.'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
