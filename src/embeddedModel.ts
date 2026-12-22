import {useEffect, useSyncExternalStore} from 'react';
import type {Wllama} from '@wllama/wllama';
import singleWasm from '@wllama/wllama/esm/single-thread/wllama.wasm?url';
import multiWasm from '@wllama/wllama/esm/multi-thread/wllama.wasm?url';

// Model bytes are packaged and checksum-verified at build time.
export const EMBEDDED_MODEL_SIZE = 491400032;
const modelUrl = () => new URL('./models/qwen2.5-0.5b-instruct-q4-k-m-9217f5d.gguf', document.baseURI).href;

export async function makeEmbeddedRuntime(): Promise<Wllama> {
  const {Wllama} = await import('@wllama/wllama');
  return new Wllama({
    'single-thread/wllama.wasm': new URL(singleWasm,document.baseURI).href,
    'multi-thread/wllama.wasm': new URL(multiWasm,document.baseURI).href
  }, {allowOffline:true,suppressNativeLog:true});
}

// Wllama 2.4.0 saves Content-Length as metadata. An intermediary may omit it
// (or transmit a differently encoded length); inspect the actual OPFS File.
export async function openEmbeddedModel(runtime: Wllama): Promise<Blob | null> {
  const file = await runtime.modelManager.cacheManager.open(modelUrl());
  if (!file || file.size !== EMBEDDED_MODEL_SIZE) return null;
  if (await file.slice(0,4).text() !== 'GGUF') return null;
  return file;
}

type ModelState = {phase:'checking'|'missing'|'downloading'|'cached'|'error'; progress:number; error?:'quota'|'offline'|'storage'};
let state: ModelState = {phase:'checking',progress:0};
let preparation: Promise<boolean> | null = null;
let checking: Promise<boolean> | null = null;
const listeners = new Set<()=>void>();
const publish = (next:ModelState) => {state=next;listeners.forEach(listener=>listener());};
const subscribe = (listener:()=>void) => {listeners.add(listener);return ()=>{listeners.delete(listener);};};
const snapshot = () => state;

export function useEmbeddedModelStatus() {
  const result=useSyncExternalStore(subscribe,snapshot,snapshot);
  useEffect(()=>{void refreshEmbeddedModel();},[]);
  return result;
}

export function refreshEmbeddedModel(): Promise<boolean> {
  if(preparation)return preparation;
  if(checking)return checking;
  checking=(async()=>{
    try {
      const runtime=await makeEmbeddedRuntime();
      const cached=!!(await openEmbeddedModel(runtime));
      publish({phase:cached?'cached':'missing',progress:cached?100:0});
      return cached;
    } catch {publish({phase:'error',progress:0,error:'storage'});return false;}
  })().finally(()=>{checking=null;});
  return checking;
}

// Single-flight across the home setup, install dialog and assistant. No
// automatic 491 MB transfer in the background on ordinary page loads.
export function prepareEmbeddedModel(): Promise<boolean> {
  if(preparation)return preparation;
  preparation=(async()=>{
    if(checking)await checking;
    try {
      const runtime=await makeEmbeddedRuntime();
      if(await openEmbeddedModel(runtime)) {publish({phase:'cached',progress:100});return true;}
      if(!navigator.onLine){publish({phase:'error',progress:0,error:'offline'});return false;}
      const estimate=await navigator.storage?.estimate?.().catch(()=>({} as StorageEstimate));
      if(estimate?.quota!==undefined&&estimate.usage!==undefined&&estimate.quota-estimate.usage<EMBEDDED_MODEL_SIZE+50_000_000){
        publish({phase:'error',progress:0,error:'quota'});return false;
      }
      publish({phase:'downloading',progress:0});
      const controller=new AbortController();
      let idle:number|undefined;
      let timedOut=false;
      let expire:()=>void=()=>{};
      const deadline=new Promise<never>((_,reject)=>{expire=()=>{timedOut=true;controller.abort();reject(Error('Transfer inactive'));};});
      const restartIdle=()=>{clearTimeout(idle);idle=window.setTimeout(expire,90000);};
      restartIdle();
      try {
        // Download directly to OPFS; reading via File API doesn't depend on
        // response length metadata or Wllama model-list validation.
        await Promise.race([deadline,runtime.modelManager.cacheManager.download(modelUrl(),{
          signal:controller.signal,
          progressCallback:({loaded})=>{
            if(timedOut)return;
            restartIdle();
            if(Number.isFinite(loaded))publish({phase:'downloading',progress:Math.min(99,Math.max(0,Math.round(loaded/EMBEDDED_MODEL_SIZE*100)))});
          }
        })]);
      } finally {clearTimeout(idle);}
      if(!await openEmbeddedModel(runtime))throw Error('Incomplete file');
      publish({phase:'cached',progress:100});
      if(navigator.storage?.persist)void navigator.storage.persist().catch(()=>false);
      return true;
    }catch{publish({phase:'error',progress:0,error:'storage'});return false;}
  })().finally(()=>{preparation=null;});
  return preparation;
}

export function setupError(error: ModelState['error'], fr: boolean): string {
  if(error==='quota')return fr?'Espace libre insuffisant : prévoyez au moins 550 Mo pour l’IA intégrée.':'Not enough free space: allow at least 550 MB for built-in AI.';
  if(error==='offline')return fr?'Connectez-vous une fois en Wi-Fi pour terminer l’installation du QG complet.':'Connect once over Wi-Fi to complete HQ setup.';
  return fr?'Stockage ou transfert indisponible. Réessayez en Wi-Fi sans fermer le QG.':'Storage or transfer unavailable. Retry on Wi-Fi without closing the HQ.';
}
