import {useEffect, useRef, useState} from 'react';
import type {Language, NavTab} from '../types/sentinel';

// Only the explicitly selected, known local models. No cloud endpoint or family-data access.
const localModels = ['smollm2:1.7b', 'llama3.2:3b', 'phi3:mini', 'granite3.1-dense:8b', 'qwen2.5:14b', 'qwen2.5:0.5b'];
function endpoint(): string {
  const saved = localStorage.getItem('sentinel_ollama_url_v1') || 'http://localhost:11434';
  const url = new URL(saved);
  if (url.protocol !== 'http:' || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw new Error('Loopback only');
  return url.origin;
}
const systemPrompt = 'Tu es un assistant d’organisation du foyer. Réponds uniquement aux questions ordinaires de planification, de rangement, d’inventaire et de préparation de listes. N’invente pas de faits ni de consignes. Pour les questions médicales, incendie, électricité, eau potable, matières dangereuses, armes, violence, ou situations mettant des personnes en danger, ne donne aucun mode opératoire : invite à consulter les consignes officielles et un professionnel, appeler le 15/112 si urgence. Ne demande pas de données personnelles. Réponds brièvement dans la langue du message.';

export function OllamaLocalChat({language,onNavigate}: {language: Language; onNavigate: (tab: NavTab) => void}) {
  const fr = language === 'fr';
  const [models,setModels] = useState<string[]>([]);
  const [model,setModel] = useState('');
  const [question,setQuestion] = useState('');
  const [answer,setAnswer] = useState('');
  const [status,setStatus] = useState<'idle'|'checking'|'connected'|'error'|'working'>('idle');
  const [error,setError] = useState('');
  const controller = useRef<AbortController|null>(null);
  useEffect(() => () => controller.current?.abort(),[]);
  const busy = status === 'checking' || status === 'working';
  const begin = () => {controller.current?.abort(); const c = new AbortController(); controller.current=c; return c;};
  const connect = async () => {
    const c=begin();setStatus('checking');setError('');setModels([]);setModel('');setAnswer('');
    const timer = window.setTimeout(() => c.abort(),6000);
    try {
      const response=await fetch(endpoint()+'/api/tags',{signal:c.signal,credentials:'omit',cache:'no-store',redirect:'error'});
      if(!response.ok)throw new Error('Ollama not responding');
      const body=await response.json();
      if(!Array.isArray(body.models))throw new Error('Invalid response');
      const available=localModels.filter(name => body.models.some((m: {name?:unknown})=>m?.name===name));
      setModels(available);setModel(available[0]||'');setStatus('connected');
    } catch {setStatus('error');setError(fr ? 'Ollama local inaccessible. Démarrez-le, vérifiez l’adresse locale et l’autorisation d’origine du navigateur.' : 'Local Ollama unavailable. Start it, check the loopback address and browser origin permission.');}
    finally {clearTimeout(timer);}
  };
  const ask = async () => {
    const value=question.trim(); if(!value || !models.includes(model) || busy)return;
    const c=begin();setStatus('working');setAnswer('');setError('');
    const timer=window.setTimeout(()=>c.abort(),120000);
    try {
      const response=await fetch(endpoint()+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:c.signal,credentials:'omit',cache:'no-store',redirect:'error',body:JSON.stringify({model,stream:false,messages:[{role:'system',content:systemPrompt},{role:'user',content:value}],options:{temperature:0.2,num_predict:256}})});
      if(!response.ok)throw new Error('Generation failed');
      const body=await response.json();
      if(typeof body.message?.content!=='string' || !body.message.content.trim())throw new Error('Empty response');
      setAnswer(body.message.content);setStatus('connected');
    } catch {setStatus('error');setModels([]);setModel('');setError(fr ? 'Le modèle local n’a pas répondu. Reconnectez Ollama et réessayez, ou utilisez la recherche intégrée.' : 'The local model did not respond. Reconnect Ollama and try again, or use built-in search.');}
    finally {clearTimeout(timer);}
  };
  return <section className="space-y-3 rounded-xl border border-[#3a4354] bg-[#161920] p-4" aria-labelledby="ollama-chat-title">
    <h2 id="ollama-chat-title" className="text-base font-black text-zinc-100">{fr ? 'Modèle plus performant · Ollama (facultatif)' : 'More powerful model · Ollama (optional)'}</h2>
    <p className="text-xs text-zinc-300">{fr ? 'Pour discuter avec un vrai modèle, installez Ollama et téléchargez un modèle sur cet ordinateur avant une coupure. Cette option est distincte du petit modèle intégré ci-dessus.' : 'To chat with a real model, install Ollama and download a model on this computer before an outage. This option is separate from the built-in small model above.'}</p>
    <p className="text-xs text-zinc-300">{fr ? 'Seul le texte saisi est envoyé au moteur sur cet ordinateur. Désactivez les fonctions cloud dans Ollama. Les réponses peuvent être erronées : ne les utilisez pas pour une urgence.' : 'Only the text you type is sent to the engine on this computer. Disable Ollama cloud features. Responses may be wrong: do not use them in an emergency.'}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className="rounded-lg bg-amber-500 p-2 text-sm font-bold text-black disabled:opacity-50" onClick={connect} disabled={busy}>{status==='checking'?(fr?'Connexion…':'Connecting…'):(fr?'Détecter Ollama local':'Detect local Ollama')}</button>
      <button type="button" className="rounded-lg border border-[#3a4354] p-2 text-sm font-bold" onClick={()=>onNavigate('settings')}>{fr?'Installer / télécharger':'Install / download'}</button>
    </div>
    <p role="status" className="text-xs text-zinc-300">{status==='connected'?(models.length?(fr?'Moteur local détecté.':'Local engine detected.'):(fr?'Aucun modèle local compatible détecté.':'No compatible local model detected.')):status==='working'?(fr?'Génération locale en cours…':'Generating locally…'):error}</p>
    {models.length>0 && <form className="space-y-2" onSubmit={e=>{e.preventDefault();void ask();}}>
      <label htmlFor="ollama-model" className="block text-xs font-bold">{fr?'Modèle local':'Local model'}</label>
      <select id="ollama-model" className="w-full rounded-lg bg-[#242a34] p-2 text-sm" value={model} disabled={busy} onChange={e=>setModel(e.target.value)}>{models.map(m=><option key={m}>{m}</option>)}</select>
      <label htmlFor="ollama-question" className="block text-xs font-bold">{fr?'Ta question (sans donnée personnelle)':'Your question (no personal data)'}</label>
      <textarea id="ollama-question" className="w-full rounded-lg bg-[#242a34] p-2 text-sm" rows={3} value={question} maxLength={1000} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder={fr?'Ex. : organise ma liste de courses.':'E.g. organise my shopping list.'}/>
      <button type="submit" disabled={busy || !question.trim()} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-black disabled:opacity-50">{fr?'Envoyer au modèle local':'Send to local model'}</button>
    </form>}
    {answer && <div role="status" className="whitespace-pre-wrap break-words rounded-lg border border-[#3a4354] p-3 text-sm text-zinc-200">{answer}</div>}
  </section>;
}
