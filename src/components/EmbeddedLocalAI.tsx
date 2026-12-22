import {useEffect,useRef,useState} from 'react';
import type {Language} from '../types/sentinel';
import type {Wllama} from '@wllama/wllama';
import singleWasm from '@wllama/wllama/esm/single-thread/wllama.wasm?url';
import multiWasm from '@wllama/wllama/esm/multi-thread/wllama.wasm?url';

const size = 491400032;
const modelUrl = () => new URL('./models/qwen2.5-0.5b-instruct-q4-k-m-9217f5d.gguf',document.baseURI).href;
const taskSystem = 'Tu es le QG du Sentinel, un outil local de rédaction et d’organisation. Tu aides à classer des fournitures ordinaires, à reformuler du texte, à faire des listes et à planifier le quotidien. Réponds brièvement en français si la question est française. Ne donne pas de consignes de santé, de sécurité incendie, de potabilisation, d’électricité, de violence, d’armes ou de matières dangereuses. Dans ces cas, indique de consulter les guides et sources officiels, les secours en cas d’urgence. Si tu ne sais pas, dis-le. Ne demande pas de données personnelles.';

export function EmbeddedLocalAI({language}: {language:Language}) {
  const fr=language==='fr';
  const runtime=useRef<Wllama|null>(null);
  const active=useRef(true);
  const cancel=useRef<AbortController|null>(null);
  const [status,setStatus]=useState<'checking'|'not-prepared'|'cached'|'loading'|'ready'|'generating'|'error'>('checking');
  const [progress,setProgress]=useState(0);
  const [downloaded,setDownloaded]=useState(false);
  const [question,setQuestion]=useState('');
  const [answer,setAnswer]=useState('');
  const [error,setError]=useState('');
  const busy=status==='loading'||status==='generating'||status==='checking';
  const getRuntime=async()=>{
    if(runtime.current)return runtime.current;
    const {Wllama}=await import('@wllama/wllama');
    if(!active.current)throw new Error('Unmounted');
    const engine=new Wllama({'single-thread/wllama.wasm':new URL(singleWasm,document.baseURI).href,'multi-thread/wllama.wasm':new URL(multiWasm,document.baseURI).href},{allowOffline:true,suppressNativeLog:true});
    runtime.current=engine;return engine;
  };
  useEffect(()=>{
    active.current=true;
    void (async()=>{
      try {const w=await getRuntime();const models=await w.modelManager.getModels();const valid=models.some(m=>m.url===modelUrl()&&m.size===size&&m.validate()==='valid');if(active.current){setDownloaded(valid);setStatus(valid?'cached':'not-prepared');}}
      catch {if(active.current){setStatus('error');setError(fr?'Ce navigateur ne permet pas de vérifier le stockage du modèle local.':'This browser cannot verify local model storage.');}}
    })();
    return()=>{active.current=false;cancel.current?.abort();const w=runtime.current;runtime.current=null;if(w?.isModelLoaded())void w.exit().catch(()=>{});};
  },[]);
  const prepare=async()=>{
    if(busy)return;
    if(!downloaded&&!navigator.onLine){setError(fr?'Préparez le modèle une fois en Wi-Fi avant une coupure.':'Prepare the model once over Wi-Fi before an outage.');return;}
    setStatus('loading');setError('');setProgress(downloaded?100:0);
    const c=new AbortController();cancel.current=c;
    try {
      const w=await getRuntime();
      if(!downloaded&&navigator.storage?.estimate){const q=await navigator.storage.estimate();if(q.quota!==undefined&&q.usage!==undefined&&q.quota-q.usage<size+50_000_000)throw new Error('quota');}
      if(!w.isModelLoaded()) await w.loadModelFromUrl(modelUrl(),{signal:c.signal,n_ctx:1024,n_batch:128,n_threads:1,progressCallback:({loaded,total})=>{if(active.current&&total)setProgress(Math.min(100,Math.round(loaded/total*100)));}});
      if(!active.current){await w.exit();return;}
      const models=await w.modelManager.getModels();const valid=models.some(m=>m.url===modelUrl()&&m.size===size&&m.validate()==='valid');
      setDownloaded(valid);setStatus('ready');setProgress(100);
      if(valid&&navigator.storage?.persist)void navigator.storage.persist().catch(()=>false);
    } catch(e){if(active.current){setStatus('error');setError(String(e).includes('quota')?(fr?'Espace libre insuffisant pour le modèle (environ 550 Mo).':'Not enough free storage for the model (about 550 MB).'):(fr?'Impossible de charger le modèle local. Vérifiez le stockage, la connexion de préparation et la compatibilité du navigateur. La recherche reste disponible.':'Could not load the local model. Check storage, preparation connection and browser compatibility. Search remains available.'));}}
  };
  const generate=async()=>{
    const text=question.trim();const w=runtime.current;if(!w?.isModelLoaded()||busy||!text)return;
    // A compact model is limited to everyday organisation and writing tasks, not emergency decisions.
    setStatus('generating');setError('');setAnswer('');const c=new AbortController();cancel.current=c;
    try {
      const result=await w.createChatCompletion([{role:'system',content:taskSystem},{role:'user',content:text}],{nPredict:128,sampling:{temp:0.15,top_p:0.85},abortSignal:c.signal,onNewToken:(_t,_piece,currentText)=>{if(active.current)setAnswer(currentText);}});
      if(active.current){setAnswer(result);setStatus('ready');}
    }catch{if(active.current){setStatus('ready');setError(c.signal.aborted?(fr?'Génération arrêtée.':'Generation stopped.'):(fr?'Génération échouée. Réessayez avec une question courte.':'Generation failed. Try a short question.'));}}
  };
  return <section aria-labelledby="embedded-ai-title" className="space-y-3 rounded-xl border border-amber-500/50 bg-[#161920] p-4">
    <h2 id="embedded-ai-title" className="text-base font-black text-zinc-100">{fr?'Modèle IA embarqué · Qwen 0,5B':'Built-in AI model · Qwen 0.5B'}</h2>
    <p className="text-xs text-zinc-300">{fr?'Un vrai petit modèle multilingue s’exécute dans le navigateur, sans Ollama ni compte. La première préparation en Wi-Fi stocke ~491 Mo sur cet appareil. Les réponses peuvent être inexactes : réservé aux tâches courantes, jamais aux décisions d’urgence.':'A real small multilingual model runs in the browser, without Ollama or an account. Initial Wi-Fi preparation stores ~491 MB on this device. Answers may be inaccurate: use only for everyday tasks, never emergency decisions.'}</p>
    <p id="embedded-ai-status" role="status" className="text-xs font-bold text-zinc-200">{status==='checking'?(fr?'Vérification du stockage…':'Checking storage…'):status==='loading'?(fr?`Préparation / chargement : ${progress}%`:`Preparing / loading: ${progress}%`):status==='ready'||status==='generating'?(downloaded?(fr?'Modèle chargé et conservé localement.':'Model loaded and stored locally.'):(fr?'Modèle chargé ; stockage à vérifier.':'Model loaded; storage not verified.')):status==='cached'?(fr?'Modèle préparé sur cet appareil.':'Model prepared on this device.'):(fr?'Modèle non préparé.':'Model not prepared.')}</p>
    {status==='loading'&&<progress className="w-full" value={progress} max={100}/>}
    {status!=='ready'&&status!=='generating'&&<button type="button" disabled={busy} onClick={prepare} className="rounded-lg bg-amber-500 p-2 text-sm font-bold text-black disabled:opacity-50">{downloaded?(fr?'Lancer le modèle local':'Start local model'):(fr?'Préparer et lancer l’IA intégrée':'Prepare and start built-in AI')}</button>}
    {(status==='ready'||status==='generating')&&<form className="space-y-2" onSubmit={e=>{e.preventDefault();void generate();}}>
      <label htmlFor="embedded-ai-question" className="block text-xs font-bold">{fr?'Question de rédaction ou d’organisation':'Writing or organisation question'}</label>
      <textarea id="embedded-ai-question" className="w-full rounded-lg bg-[#242a34] p-2 text-sm" rows={3} value={question} maxLength={500} disabled={busy} onChange={e=>setQuestion(e.target.value)} placeholder={fr?'Ex. : rédige une liste de courses pour la semaine.':'E.g. write a weekly shopping list.'}/>
      <div className="flex gap-2"><button type="submit" disabled={busy||!question.trim()} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-black disabled:opacity-50">{fr?'Interroger le modèle':'Ask model'}</button>{status==='generating'&&<button type="button" onClick={()=>cancel.current?.abort()} className="rounded-lg border border-[#3a4354] p-2 text-xs">{fr?'Arrêter':'Stop'}</button>}</div>
    </form>}
    {answer&&<p aria-live="polite" className="whitespace-pre-wrap break-words rounded-lg border border-[#3a4354] p-3 text-sm text-zinc-200">{answer}</p>}
    {error&&<p role="alert" className="text-xs text-amber-300">{error}</p>}
  </section>;
}
