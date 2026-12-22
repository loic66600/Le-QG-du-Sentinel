import {useState} from 'react';
import {OllamaLocalChat} from './OllamaLocalChat';
import {EmbeddedLocalAI} from './EmbeddedLocalAI';
import {ArrowRight, MapPin, Package, Search, Shield, ZapOff} from 'lucide-react';
import type {Language, NavTab} from '../types/sentinel';

const destinations = [
  {
    tab: 'blackout', label: {fr: 'Coupure de courant', en: 'Power outage'}, Icon: ZapOff,
    phrases: ['coupure de courant', 'panne de courant', 'pas de courant', 'plus de courant', 'sans electricite', 'power outage', 'no power', 'power cut'],
    words: ['coupure', 'courant', 'panne', 'electricite', 'eclairage', 'blackout', 'outage', 'electricity', 'lighting']
  },
  {
    tab: 'tactical-map', label: {fr: 'Carte', en: 'Map'}, Icon: MapPin,
    phrases: ['fond de carte', 'points d eau', 'point d eau', 'pyrenees orientales', 'carte hors ligne', 'water points', 'offline map'],
    words: ['carte', 'departement', 'region', 'localiser', 'hopital', 'hopitaux', 'map', 'location', 'hospital', 'department']
  },
  {
    tab: 'stocks', label: {fr: 'Mes réserves', en: 'My supplies'}, Icon: Package,
    phrases: ['date de peremption', 'dates de peremption', 'mes reserves', 'mon stock', 'stock alimentaire', 'my supplies', 'expiry date'],
    words: ['stock', 'stocks', 'reserve', 'reserves', 'inventaire', 'peremption', 'expiration', 'quantite', 'supplies', 'inventory', 'expiry']
  },
  {
    tab: 'emergency-docs', label: {fr: 'Secours et guides', en: 'First aid and guides'}, Icon: Shield,
    phrases: ['premiers secours', 'premier secours', 'fiche de secours', 'first aid', 'numero d urgence', 'emergency number'],
    words: ['secours', 'fiches', 'guides', 'guide', 'urgence', 'emergency', 'blessure', 'malaise', 'medicament', 'dosage', 'injury', 'medicine', 'dose']
  }
] as const;

type Destination = (typeof destinations)[number];

function findSections(query: string): Destination[] {
  const clean = query.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
  if (!clean) return [];
  const tokens = new Set(clean.split(' '));
  const spaced = ' ' + clean + ' ';
  return destinations.map(item => ({
    item,
    score: item.phrases.reduce((count, phrase) => count + (spaced.includes(' ' + phrase + ' ') ? 4 : 0), 0)
      + item.words.reduce((count, word) => count + (tokens.has(word) ? 1 : 0), 0)
  })).filter(result => result.score > 0).sort((a, b) => b.score - a.score)
    .slice(0, 2).map(result => result.item);
}

export function LocalAssistant({language, onNavigate}: {language: Language; onNavigate: (tab: NavTab) => void}) {
  const isFr = language === 'fr';
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Destination[] | null>(null);
  const links = results?.length ? results : destinations;
  return <section aria-labelledby="local-assistant-title" className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-[#3a4354] bg-[#242a34] p-4 sm:p-6">
    <div>
      <h1 id="local-assistant-title" className="text-xl font-black text-white">{isFr ? 'Assistant & IA locale' : 'Local assistant & AI'}</h1>
      <p className="mt-1 text-sm text-zinc-300">{isFr
        ? 'Choisissez le modèle IA embarqué, la recherche intégrée ou un modèle Ollama plus performant sur ordinateur.'
        : 'Choose the built-in AI model, built-in search, or a more powerful Ollama model on your computer.'}</p>
    </div>
    <EmbeddedLocalAI language={language} onNavigate={onNavigate}/>
    <h2 className="text-sm font-bold text-zinc-200">{isFr ? 'Rechercher dans le QG (sans modèle)' : 'Search the HQ (without model)'}</h2>
    <form className="space-y-2" onSubmit={event => {
      event.preventDefault();
      const value = query.trim();
      setResults(value ? findSections(value) : null);
    }}>
      <label htmlFor="offline-assistant-query" className="block text-sm font-bold text-white">{isFr ? 'Que cherchez-vous ?' : 'What are you looking for?'}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="offline-assistant-query" type="search" value={query} maxLength={160} autoComplete="off"
          placeholder={isFr ? 'Ex. : plus de courant, inventaire, carte' : 'E.g. no power, supplies, map'}
          onChange={event => { setQuery(event.target.value); setResults(null); }}
          className="min-w-0 flex-1 rounded-xl border border-[#3a4354] bg-[#161920] px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-amber-400"/>
        <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-black">
          <Search size={16} aria-hidden="true"/>{isFr ? 'Rechercher' : 'Search'}
        </button>
      </div>
    </form>
    <p role="status" className="text-sm font-bold text-zinc-200">{results === null
      ? (isFr ? 'Accès direct' : 'Direct access')
      : results.length ? (isFr ? 'Rubriques suggérées' : 'Suggested sections')
      : (isFr ? 'Pas de correspondance. Choisissez une rubrique ci-dessous.' : 'No match. Choose a section below.')}</p>
    <div className="grid gap-2 sm:grid-cols-2" aria-label={isFr ? 'Rubriques du QG' : 'HQ sections'}>
      {links.map(({tab, label, Icon}) => <button key={tab} type="button" onClick={() => onNavigate(tab)}
        className="flex items-center gap-2 rounded-xl border border-[#3a4354] bg-[#161920] px-3 py-3 text-left text-sm font-bold text-zinc-100 hover:border-amber-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400">
        <Icon size={17} className="shrink-0 text-amber-400" aria-hidden="true"/>
        <span className="flex-1">{label[language]}</span><ArrowRight size={16} className="shrink-0" aria-hidden="true"/>
      </button>)}
    </div>
    <OllamaLocalChat language={language} onNavigate={onNavigate}/>
    <p className="text-xs text-zinc-300">{isFr ? 'Ce n’est pas un service d’urgence. En France, en cas d’urgence médicale : 15 ou 112.' : 'This is not an emergency service. For a medical emergency in France, call 15 or 112.'}</p>
  </section>;
}
