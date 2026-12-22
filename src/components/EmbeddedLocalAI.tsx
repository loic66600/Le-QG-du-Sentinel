import {useEffect,useRef,useState} from 'react';
import type {Language,NavTab} from '../types/sentinel';
import type {Wllama} from '@wllama/wllama';
import {makeEmbeddedRuntime,openEmbeddedModel,prepareEmbeddedModel,useEmbeddedModelStatus,setupError} from '../embeddedModel';

const systemPrompt='Assistant du QG. Réponds brièvement dans la langue de la question. Aide à organiser, rédiger et planifier. Pour santé, incendie, électricité, eau potable, armes, violence ou produits dangereux, renvoie aux sources officielles et secours, sans inventer. N’exige pas de données personnelles.';
const firstTokenLimit=60000;
const generationLimit=120000;

function isBlackoutQuestion(question:string) {
  const q=question.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  return /(?:coupure|panne|plus de|pas de|sans|perte d.?)[^.!?]{0,40}(?:courant|electricite)|\bblackout\b|\bpower (?:cut|outage|failure)\b|\bno (?:power|electricity)\b/.test(q);
}

// This is an offline source-backed card, not model output.
function BlackoutCard({fr,onNavigate}:{fr:boolean;onNavigate:(tab:NavTab)=>void}) {
  const steps=fr?[
    'Vérifiez si vos voisins sont aussi privés de courant, sans vous mettre en danger. Si oui, il peut s’agir d’une panne de secteur.',
    'Gardez le réfrigérateur et le congélateur fermés autant que possible.',
    'Utilisez votre lampe à piles. N’utilisez pas de barbecue ni de réchaud à gaz ou charbon dans le logement (risque de monoxyde de carbone).',
    'Ne touchez jamais un câble tombé, un coffret cassé ou un équipement électrique endommagé. Si le réseau téléphonique fonctionne, contactez Enedis au 09 72 67 50 suivi des deux chiffres du département (selon votre gestionnaire).',
    'S’il y a un danger immédiat pour des personnes, appelez le 112 ou le 18 si vous le pouvez.'
  ]:[
    'Check safely whether your neighbours have also lost power; it may be a wider outage.',
    'Keep the fridge and freezer closed as much as possible.',
    'Use a battery torch. Never use charcoal or gas camping stoves indoors (carbon monoxide risk).',
    'Never touch fallen electrical cables, broken boxes or damaged equipment. In France, if phone service works, contact Enedis on 09 72 67 50 followed by your department number, if it is your network operator.',
    'In immediate danger, call 112 or 18 if possible.'
  ];
  return <section aria-label={fr?'Fiche officielle intégrée':'Built-in official guidance'} className="space-y-2 rounded-xl border border-emerald-500/60 bg-emerald-950/30 p-3 text-sm text-zinc-100">
    <h3 className="font-bold">{fr?'Coupure générale · repères immédiats':'Wider power outage · immediate steps'}</h3>
    <p className="text-xs text-zinc-300">{fr?'Fiche intégrée issue de sources officielles, affichée sans attendre une génération IA.':'Built-in official-source guidance, shown without waiting for AI generation.'}</p>
    <ol className="list-decimal space-y-1.5 pl-5">{steps.map(step=><li key={step}>{step}</li>)}</ol>
    <div className="flex flex-wrap gap-2 text-xs underline"><a href="https://www.enedis.fr/reagir-coupure-de-courant" target="_blank" rel="noreferrer">Enedis</a><a href="https://www.securite-civile.interieur.gouv.fr/reagir/comment-se-preparer-face-aux-risques/kit-durgence" target="_blank" rel="noreferrer">{fr?'Sécurité civile':'Civil protection'}</a></div>
    <button type="button" className="rounded-lg bg-amber-500 p-2 text-xs font-bold text-black" onClick={()=>onNavigate('blackout')}>{fr?'Ouvrir la fiche Sans courant':'Open the No Power guide'}</button>
  </section>;
}

// Wllama 2.4.0's public abortSignal is checked only after prompt evaluation.
// A hung/crashed worker may never return; terminate that pinned runtime on
// cancellation/error/deadline instead of leaving the UI blocked or reusing it.
function stopRuntime(runtime:Wllama|null) {
  if(!runtime)return;
  const bridge=(runtime as unknown as {proxy?:{worker?:Worker}}).proxy;
  if(bridge?.worker)bridge.worker.terminate();
  else void runtime.exit().catch(()=>{});
}

export function EmbeddedLocalAI({language,onNavigate}: {language:Language;onNavigate:(tab:NavTab)=>void}) {
  const fr=language==='fr';
  const model=useEmbeddedModelStatus();
  const runtime=useRef<Wllama|null>(null);
  const active=useRef(true);
  const sequence=useRef(0);
  const timer=useRef<number|null>(null);
  const totalTimer=useRef<number|null>(null);
  const [engine,setEngine]=useState<'idle'|'loading'|'ready'|'generating'|'error'>('idle');
  const [elapsed,setElapsed]=useState(0);
  const [question,setQuestion]=useState('');
  const [answer,setAnswer]=useState('');
  const [blackout,setBlackout]=useState(false);
  const [error,setError]=useState('');
  const busy=engine==='loading'||engine==='generating';
  const clearTimers=()=>{if(timer.current!==null)clearTimeout(timer.current);if(totalTimer.current!==null)clearTimeout(totalTimer.current);timer.current=totalTimer.current=null;};
  const resetEngine=()=>{++sequence.current;clearTimers();stopRuntime(runtime.current);runtime.current=null;};
  const load=async()=>{
    if(!active.current||runtime.current||model.phase!=='cached')return;
    const id=++sequence.current;
    setEngine('loading');setError('');setElapsed(0);
    timer.current=window.setTimeout(()=>{if(active.current&&id===sequence.current){resetEngine();setEngine('error');setError(fr?'Chargement trop long. Vous pouvez relancer l’IA sans retélécharger le modèle.':'Loading timed out. Restart AI without downloading the model again.');}},90000);
    try {
      const w=await makeEmbeddedRuntime();
      if(!active.current||id!==sequence.current){stopRuntime(w);return;}
      runtime.current=w;
      const file=await openEmbeddedModel(w);
      if(!file)throw Error('Model not cached');
      if(!active.current||id!==sequence.current)return;
      // Small context reduces prompt and KV memory on phones. Wllama falls
      // back to one thread automatically when SharedArrayBuffer is unavailable.
      await w.loadModel([file],{n_ctx:512,n_batch:64,n_threads:crossOriginIsolated?Math.min(4,Math.max(1,Math.floor((navigator.hardwareConcurrency||2)/2))):1});
      if(active.current&&id===sequence.current){clearTimers();setEngine('ready');}
    }catch{if(active.current&&id===sequence.current){resetEngine();setEngine('error');setError(fr?'Le moteur local n’a pas démarré. Relancez-le ; les fiches restent disponibles.':'Local engine did not start. Retry; guides remain available.');}}
  };
  useEffect(()=>{active.current=true;return()=>{active.current=false;resetEngine();};},[]);
  useEffect(()=>{if(model.phase==='cached'&&engine==='idle')void load();},[model.phase,engine]);
  useEffect(()=>{if(!busy)return;const start=Date.now();const tick=window.setInterval(()=>setElapsed(Math.floor((Date.now()-start)/1000)),1000);return()=>clearInterval(tick);},[busy,engine]);
  const stop=(message:string)=>{resetEngine();setEngine('error');setError(message);};
  const generate=async()=>{
    const text=question.trim();if(!text||engine==='generating')return;
    setAnswer('');setError('');setBlackout(false);
    if(isBlackoutQuestion(text)){setBlackout(true);return;}
    const w=runtime.current;if(engine!=='ready'||!w?.isModelLoaded())return;
    const id=++sequence.current;
    setEngine('generating');setElapsed(0);
    const timeout=()=>{if(active.current&&sequence.current===id)stop(fr?'Le moteur est trop lent sur cet appareil. Relancez l’IA ou utilisez les fiches du QG. Une réponse partielle éventuelle est incomplète.':'The engine is too slow on this device. Restart AI or use HQ guides. Any partial answer is incomplete.');};
    timer.current=window.setTimeout(timeout,firstTokenLimit);
    totalTimer.current=window.setTimeout(timeout,generationLimit);
    let received=false;
    try {
      const result=await w.createChatCompletion([{role:'system',content:systemPrompt},{role:'user',content:text}],{nPredict:64,useCache:true,sampling:{temp:0.15,top_p:0.85},onNewToken:(_t,_piece,currentText)=>{
        if(!active.current||sequence.current!==id)return;
        if(!received){received=true;if(timer.current!==null)clearTimeout(timer.current);timer.current=null;}
        setAnswer(currentText);
      }});
      if(active.current&&sequence.current===id){clearTimers();if(!result.trim()){setError(fr?'Le modèle n’a produit aucun texte. Posez une question courte et réessayez.':'The model returned no text. Try a short question.');}setAnswer(result);setEngine('ready');}
    }catch{if(active.current&&sequence.current===id)stop(fr?'Le modèle local a rencontré une erreur. Relancez-le sans retélécharger les poids.':'Local AI failed. Restart without downloading the model again.');}
  };
  const queryAllowed=question.trim()&&(engine==='ready'||isBlackoutQuestion(question));
  return <section aria-labelledby="embedded-ai-title" className="space-y-3 rounded-xl border border-amber-500/50 bg-[#161920] p-4">
    <h2 id="embedded-ai-title" className="text-base font-black text-zinc-100">{fr?'IA embarquée · Qwen 0,5B':'Built-in AI · Qwen 0.5B'}</h2>
    <p className="text-xs text-zinc-300">{fr?'Modèle inclus dans la préparation du QG complet. Sur téléphone, il peut prendre du temps ; aucune API ni compte. Les fiches officielles restent prioritaires en urgence.':'Model included in full HQ setup. Inference may take time on phones; no API or account. Official guides come first in emergencies.'}</p>
    <p id="embedded-ai-status" role="status" className="text-xs font-bold text-zinc-200">{model.phase==='checking'?(fr?'Vérification du stockage…':'Checking storage…'):model.phase==='downloading'?(fr?`Installation du QG et de son IA : ${model.progress}%`:`Installing HQ and AI: ${model.progress}%`):engine==='loading'?(fr?`Démarrage du moteur local… ${elapsed} s`:`Starting local engine… ${elapsed}s`):engine==='generating'?(fr?`${answer?'Réponse en cours':'Calcul local en cours, cela peut prendre une minute'}… ${elapsed} s`:`${answer?'Answer in progress':'Local computation, may take up to a minute'}… ${elapsed}s`):engine==='ready'?(fr?'Modèle chargé et conservé localement.':'Model loaded and stored locally.'):model.phase==='cached'?(fr?'Modèle déjà présent sur cet appareil.':'Model already stored on this device.'):(fr?'Installation complète du QG à terminer.':'Full HQ setup not complete.')}</p>
    {model.phase==='downloading'&&<progress className="w-full" value={model.progress} max={100}/>}
    {model.phase==='error'&&<p role="alert" className="text-xs text-amber-300">{setupError(model.error,fr)}</p>}
    {model.phase!=='cached'&&model.phase!=='downloading'&&model.phase!=='checking'&&<button type="button" className="rounded-lg bg-amber-500 p-2 text-sm font-bold text-black" onClick={()=>void prepareEmbeddedModel()}>{fr?'Terminer l’installation du QG complet (~491 Mo)':'Complete full HQ setup (~491 MB)'}</button>}
    {engine==='error'&&model.phase==='cached'&&<button type="button" className="rounded-lg bg-amber-500 p-2 text-sm font-bold text-black" onClick={()=>{setError('');setEngine('idle');}}>{fr?'Relancer le modèle local':'Restart local AI'}</button>}
    <form className="space-y-2" onSubmit={e=>{e.preventDefault();void generate();}}>
      <label htmlFor="embedded-ai-question" className="block text-xs font-bold">{fr?'Votre question':'Your question'}</label>
      <textarea id="embedded-ai-question" className="w-full rounded-lg bg-[#242a34] p-2 text-sm" rows={3} value={question} maxLength={500} disabled={engine==='generating'} onChange={e=>setQuestion(e.target.value)} placeholder={fr?'Ex. : que faire en cas de coupure de courant ?':'E.g. what do I do in a power outage?'}/>
      <div className="flex flex-wrap gap-2"><button type="submit" disabled={engine==='generating'||!queryAllowed} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-bold text-black disabled:opacity-50">{fr?'Interroger le modèle':'Ask model'}</button>{busy&&<button type="button" onClick={()=>stop(fr?'Moteur arrêté. Vous pouvez le relancer sans retélécharger.':'Engine stopped. You can restart without downloading.')} className="rounded-lg border border-[#3a4354] p-2 text-xs">{fr?'Arrêter':'Stop'}</button>}</div>
    </form>
    {blackout&&<BlackoutCard fr={fr} onNavigate={onNavigate}/>}
    {answer&&<div className="space-y-1"><p className="text-xs text-zinc-400">{fr?'Réponse générée localement par Qwen (à vérifier).':'Answer generated locally by Qwen (verify it).'}</p><p aria-live="polite" className="whitespace-pre-wrap break-words rounded-lg border border-[#3a4354] p-3 text-sm text-zinc-200">{answer}</p></div>}
    {error&&<p role="alert" className="text-xs text-amber-300">{error}</p>}
  </section>;
}
