import React from 'react';
import { Language, NavTab } from '../types/sentinel';
import {
  ArrowRight,
  MapPin,
  ZapOff,
  Settings,
  Package,
  HeartPulse,
  Sparkles,
  ShieldAlert
} from 'lucide-react';

interface CommandCenterProps {
  language: Language;
  onNavigate: (tab: NavTab) => void;
  ecoMode?: boolean;
}

export const CommandCenter: React.FC<CommandCenterProps> = ({
  language,
  onNavigate
}) => {
  const isFr = language === 'fr';
  const handleOpenUrgencyDirect = (urgencyId: string) => {
    try {
      sessionStorage.setItem('sentinel_open_urgency_id', urgencyId);
    } catch {}
    onNavigate('emergency-docs');
  };

  const quickEmergencies = [
    { id: 'fa-cardiac', icon: '🫀', labelFr: 'Malaise / Cœur', labelEn: 'Heart / Chest Pain' },
    { id: 'fa-bleeding', icon: '🩸', labelFr: 'Saignement grave', labelEn: 'Severe Bleeding' },
    { id: 'fa-choking', icon: '🫁', labelFr: 'Étouffement', labelEn: 'Choking' },
    { id: 'fa-unconscious', icon: '🛌', labelFr: 'Inconscient (PLS)', labelEn: 'Unconscious' },
    { id: 'fa-burns', icon: '🔥', labelFr: 'Brûlure', labelEn: 'Burns' },
    { id: 'fa-drowning', icon: '🌊', labelFr: 'Noyade', labelEn: 'Drowning' },
    { id: 'fa-heatstroke', icon: '☀️', labelFr: 'Coup de chaud', labelEn: 'Heatstroke' },
    { id: 'fa-bites-stings', icon: '🐍', labelFr: 'Piqûre / Morsure', labelEn: 'Bite / Sting' }
  ];

  const mainModules: {
    id: NavTab;
    title: string;
    description: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'blackout',
      title: isFr ? 'Coupure de courant' : 'Power outage',
      description: isFr ? 'Retrouver les étapes de la liste de contrôle.' : 'Find the outage checklist.',
      icon: <ZapOff className="w-5 h-5" />
    },
    {
      id: 'emergency-docs',
      title: isFr ? 'Secours et guides' : 'First aid and guides',
      description: isFr ? 'Ouvrir les fiches et les documents.' : 'Open the reference sheets and documents.',
      icon: <HeartPulse className="w-5 h-5" />
    },
    {
      id: 'stocks',
      title: isFr ? 'Mes réserves' : 'My supplies',
      description: isFr ? 'Suivre les quantités et les dates.' : 'Track quantities and expiry dates.',
      icon: <Package className="w-5 h-5" />
    },
    {
      id: 'tactical-map',
      title: isFr ? 'Carte' : 'Map',
      description: isFr ? 'Consulter les points d’eau et les lieux de soins.' : 'Browse water points and healthcare locations.',
      icon: <MapPin className="w-5 h-5" />
    }
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-4 sm:space-y-5 min-w-0">
      {/* 1. EN-TÊTE SOBRE ET CLAIR */}
      <div className="border border-[#3a4354] bg-[#242a34] rounded-2xl p-4 sm:p-6 shadow-lg shadow-black/30 relative overflow-hidden">
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1.5 bg-amber-500" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-15 sm:h-15 rounded-xl bg-[#161920] border border-amber-500/80 p-2 shrink-0 flex items-center justify-center">
              <img
                src="./assets/aistudio/noir_233aab2b.png"
                alt="Logo Sentinel"
                className="w-full h-full object-contain invert"
              />
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#161920] border border-[#3a4354] text-amber-300 text-[11px] font-semibold">
                {isFr ? 'Préparation et ressources' : 'Preparedness and resources'}
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-white uppercase tracking-wider mt-1 leading-tight">
                {isFr ? 'LE QG DU SENTINEL' : 'THE SENTINEL HQ'}
              </h1>

            </div>
          </div>

        </div>
      </div>

      <section aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="mb-2 text-sm font-bold text-zinc-100">
          {isFr ? 'Accès rapide' : 'Quick access'}
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {mainModules.map(mod => (
            <button
              type="button"
              key={mod.id}
              onClick={() => onNavigate(mod.id)}
              className="group min-w-0 text-left border border-[#3a4354] bg-[#242a34] hover:border-amber-500 rounded-xl p-3 sm:p-4 flex flex-col gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
            >
              <span className="flex items-center justify-between gap-2 text-amber-400" aria-hidden="true">
                {mod.icon}<ArrowRight className="w-4 h-4 shrink-0" />
              </span>
              <span className="text-sm sm:text-base font-extrabold text-white leading-tight">{mod.title}</span>
              <span className="text-xs text-zinc-300 leading-snug">{mod.description}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. ACCÈS DIRECT AUX 8 URGENCES MÉDICALES EN 1 CLIC */}
      <div className="border border-[#3a4354] bg-[#242a34] rounded-2xl p-4 sm:p-5 space-y-3 shadow-lg shadow-black/25">
        <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs sm:text-sm uppercase">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            {isFr
              ? 'Premiers Secours Immédiats (Cliquez sur l’urgence)'
              : 'Immediate First Aid (Tap the emergency)'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {quickEmergencies.map(item => (
            <button
              key={item.id}
              onClick={() => handleOpenUrgencyDirect(item.id)}
              className="p-3 rounded-xl bg-[#161920] hover:bg-[#1d222b] border border-[#343c4b] hover:border-amber-500/80 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
            >
              <span className="text-lg shrink-0">{item.icon}</span>
              <span className="text-xs font-bold text-zinc-100 leading-tight">
                {isFr ? item.labelFr : item.labelEn}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Outils secondaires */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          onClick={() => onNavigate('survival-llm')}
          className="p-4 rounded-xl border border-[#3a4354] hover:border-amber-500 bg-[#242a34] flex items-center gap-3 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
        >
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold text-white">{isFr ? 'Assistant IA' : 'AI assistant'}</span>
            <span className="block text-xs text-zinc-300">{isFr ? 'Outil complémentaire, pas un service d’urgence.' : 'An optional tool, not an emergency service.'}</span>
          </span>
          <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          onClick={() => onNavigate('settings')}
          className="p-4 rounded-xl border border-[#3a4354] hover:border-amber-500 bg-[#242a34] shadow-md flex items-center justify-between gap-3 cursor-pointer text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#161920] border border-[#343c4b] flex items-center justify-center text-amber-400 shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-bold text-white">
                {isFr ? 'Réglages, Fiche Famille & Téléphone' : 'Settings, Family Sheet & Phone'}
              </div>
              <div className="text-xs text-zinc-400 truncate">
                {isFr ? 'Infos médicales du foyer, clé USB et QR Code mobile' : 'Family medical sheet, USB backup & QR Code'}
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
        </button>
      </div>
    </div>
  );
};
