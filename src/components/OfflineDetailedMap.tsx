import {useEffect,useRef,useState} from 'react';
import L from 'leaflet';
import {FileSource, PMTiles, TileType} from 'pmtiles';
import {BlobReader, ZipReader} from '@zip.js/zip.js';
import {leafletLayer, PolygonSymbolizer, LineSymbolizer, CenteredTextSymbolizer, LineLabelSymbolizer, LineLabelPlacement, type LabelSymbolizer, type PaintRule, type LabelRule, type Feature} from 'protomaps-leaflet';
import type {Language} from '../types/sentinel';

export type OfflineArchive = {key:string; name:string; size:number; bounds:[number,number,number,number]; maxZoom:number; file:File};
const storageDir='sentinel-offline-maps-v1';
const regionPage='https://data.bbbike.org/osm/region/europe/france/';
const zipBase='https://data.bbbike.org/osm/pmtiles/region/europe/france/';
const franceZip=zipBase+'france.osm.pmtiles-shortbread.zip';
const localZip=zipBase+'languedoc-roussillon/languedoc-roussillon.osm.pmtiles-shortbread.zip';
const limit=8_000_000_000;

async function getDirectory() {return (await navigator.storage.getDirectory()).getDirectoryHandle(storageDir,{create:true});}
async function readArchive(file:File,key:string):Promise<OfflineArchive> {
  const pm=new PMTiles(new FileSource(file));const h=await pm.getHeader();const meta=await pm.getMetadata() as {vector_layers?:{id:string}[]};
  const layers=new Set(meta?.vector_layers?.map(l=>l.id));
  if(h.specVersion!==3||h.tileType!==TileType.Mvt||h.maxZoom<14||!layers.has('buildings')||!layers.has('streets')||!layers.has('place_labels')||!layers.has('street_labels')) throw new Error('schema');
  if(![h.minLat,h.minLon,h.maxLat,h.maxLon].every(Number.isFinite)||h.minLat>=h.maxLat||h.minLon>=h.maxLon)throw new Error('bounds');
  return {key,name:key.replace(/^\d+-[a-f0-9]+-/,'').replace(/\.pmtiles$/i,'').replace(/-/g,' '),size:file.size,bounds:[h.minLon,h.minLat,h.maxLon,h.maxLat],maxZoom:h.maxZoom,file};
}
async function listArchives():Promise<OfflineArchive[]> {
  const dir=await getDirectory();const entries=dir as unknown as AsyncIterable<[string,FileSystemHandle]>;const result:OfflineArchive[]=[];
  for await(const [key,handle] of entries){if(handle.kind!=='file'||!key.endsWith('.pmtiles'))continue;try{const file=await (handle as FileSystemFileHandle).getFile();result.push(await readArchive(file,key));}catch{/* incomplete/unsupported files are not advertised */}}
  return result.sort((a,b)=>a.name.localeCompare(b.name));
}
async function importArchive(input:File,onProgress:(percent:number)=>void):Promise<OfflineArchive> {
  const dir=await getDirectory();let filename=input.name;let size=input.size;let zip:ZipReader<Blob>|undefined;let extract:((writer:WritableStream)=>Promise<unknown>)|undefined;
  try {
    if(/\.zip$/i.test(input.name)){
      zip=new ZipReader(new BlobReader(input),{useWebWorkers:false});const files=(await zip.getEntries()).filter(e=>!e.directory&&/\.pmtiles$/i.test(e.filename));
      if(files.length!==1)throw new Error('zip'); const entry=files[0];filename=entry.filename.split('/').pop()||'carte.pmtiles';size=entry.uncompressedSize;
      if('getData' in entry&&inV(entry.getData))extract=writer=>entry.getData(writer,{checkSignature:true,useWebWorkers:false,onprogress:(loaded,total)=>onProgress(total?Math.floor(loaded/total*100):0)});
      if(!extract)throw new Error('zip');
    } else if(!/\.pmtiles$/i.test(filename)){throw new Error('extension');}
    if(size<127||size>limit)throw new Error('size');
    const quota=await navigator.storage.estimate();if(quota.quota!=null&&quota.usage!=null&&quota.quota-quota.usage<size+20_000_000)throw new Error('quota');
    const clean=filename.replace(/[^\p{L}\p{N}_.-]+/gu,'-').slice(-120);const key=`${Date.now()}-${crypto.randomUUID().slice(0,8)}-${clean}`;
    try {
      const handle=await dir.getFileHandle(key,{create:true});const writer=await handle.createWritable();
      if(extract){await extract(writer);}else{let written=0;const progress=new TransformStream<Uint8Array,Uint8Array>({transform(chunk,c){written+=chunk.byteLength;onProgress(Math.floor(written/size*100));c.enqueue(chunk);}});await input.stream().pipeThrough(progress).pipeTo(writer);}
      const saved=await handle.getFile();if(saved.size!==size)throw new Error('size');const archive=await readArchive(saved,key);await navigator.storage.persist?.().catch(()=>false);onProgress(100);return archive;
    }catch(error){await dir.removeEntry(key).catch(()=>{});throw error;}
  }finally{await zip?.close();}
}
function inV(v:unknown):v is (...args:any[])=>Promise<unknown>{return typeof v==='function';}

const kind=(f?:Feature)=>String(f?.props.kind||'');
const motorways=['motorway','trunk'];const primary=['primary','secondary','tertiary'];const foot=['path','footway','steps','cycleway','bridleway'];
const roadWidth=(z:number,f?:Feature)=>{const k=kind(f),major=motorways.includes(k),mid=primary.includes(k);return major?(z<9?1.6:z<13?2.8:z<16?4.8:8):mid?(z<10?1:z<14?2.2:z<16?3.5:6):foot.includes(k)?(z<13?0.6:1.6):(z<12?.6:z<15?1.5:3.4);};
const roadColor=(_z:number,f?:Feature)=>motorways.includes(kind(f))?'#efb365':primary.includes(kind(f))?'#f7d88e':foot.includes(kind(f))?'#d1bba6':'#ffffff';
const poly=(dataLayer:string,fill:string,stroke?:string,width?:number):PaintRule=>({dataLayer,symbolizer:new PolygonSymbolizer({fill,stroke,width})});
const paint:PaintRule[]=[
  poly('ocean','#aad3df'),
  {dataLayer:'land',symbolizer:new PolygonSymbolizer({fill:(_z,f)=>['wood','forest','park','grass','meadow','nature_reserve'].includes(kind(f))?'#c6dfbe':['residential','commercial','industrial','retail'].includes(kind(f))?'#e4e0d9':'#e9ead9',perFeature:true})},
  poly('sites','#ddd9cc'),poly('water_polygons','#aad3df'),
  {dataLayer:'water_lines',symbolizer:new LineSymbolizer({color:'#8ebdce',width:z=>z<12?.7:1.5})},
  {dataLayer:'boundaries',symbolizer:new LineSymbolizer({color:'#a79ba8',width:.8,dash:[4,3],dashColor:'#a79ba8'})},
  poly('buildings','#c7b9aa','#ac9d90',.55),poly('street_polygons','#fffef9'),
  {dataLayer:'streets',filter:(_z,f)=>!f.props.rail,symbolizer:new LineSymbolizer({color:'#b5a999',width:(z,f)=>roadWidth(z,f)+.8,perFeature:true})},
  {dataLayer:'streets',filter:(_z,f)=>!f.props.rail,symbolizer:new LineSymbolizer({color:roadColor,width:roadWidth,perFeature:true})},
  {dataLayer:'streets',filter:(_z,f)=>f.props.rail===true,symbolizer:new LineSymbolizer({color:'#868686',width:1.25,dash:[4,3],dashColor:'#868686'})},
  {dataLayer:'ferries',symbolizer:new LineSymbolizer({color:'#79aab9',width:1,dash:[5,4],dashColor:'#79aab9'})}
];
const streetName=new LineLabelSymbolizer({labelProps:['name','ref'],font:'11px sans-serif',fill:'#3c4248',stroke:'#ffffff',width:2,maxLabelChars:45,repeatDistance:150,position:LineLabelPlacement.Center});
// At close zoom a vector tile is overzoomed: the raw feature bbox is much
// smaller than the rendered street. Use the actual display geometry for label fit.
const shortStreetName=new CenteredTextSymbolizer({labelProps:['name','ref'],font:'10px sans-serif',fill:'#3c4248',stroke:'#ffffff',width:2,maxLineChars:24});
const streetNameAtZoom:LabelSymbolizer={place(layout,geom,feature){
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const path of geom)for(const p of path){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}
  if(!Number.isFinite(minX))return undefined;
  const along=streetName.place(layout,geom,{...feature,bbox:{minX,minY,maxX,maxY}});
  if(along?.length||layout.zoom<16)return along;
  // Many pedestrian streets in dense old towns consist of very short segments.
  // Use one collision-managed midpoint label if the normal line placement cannot fit.
  let length=0;let midpoint:typeof geom[0][0]|undefined;
  for(const path of geom)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dist=Math.hypot(a.x-b.x,a.y-b.y);if(dist>length){length=dist;midpoint=a.add(b).div(2);}}
  return midpoint&&length>25?shortStreetName.place(layout,[[midpoint]],feature):undefined;
}};
const labels:LabelRule[]=[
  {dataLayer:'place_labels',filter:(z,f)=>z<16||['capital','city','town','village','suburb','quarter','neighbourhood','hamlet'].includes(kind(f)),symbolizer:new CenteredTextSymbolizer({labelProps:['name'],font:(z,f)=>`${motorways.includes(kind(f))?600:kind(f)==='city'||kind(f)==='capital'?700:500} ${z>=14?14:12}px sans-serif`,fill:'#26343d',stroke:'#fffefa',width:3})},
  {dataLayer:'street_labels',minzoom:11,symbolizer:streetNameAtZoom},
  {dataLayer:'water_polygons_labels',minzoom:12,symbolizer:new CenteredTextSymbolizer({labelProps:['name'],font:'italic 11px sans-serif',fill:'#447d93',stroke:'#e0f0f3',width:2})},
  {dataLayer:'pois',minzoom:16,filter:(_z,f)=>typeof f.props.name==='string'&&(['hospital','clinic','pharmacy','police','fire_station','townhall','school','library','place_of_worship','bus_station'].includes(String(f.props.amenity))||f.props.shop==='supermarket'||f.props.tourism==='museum'),symbolizer:new CenteredTextSymbolizer({labelProps:['name'],font:'11px sans-serif',fill:'#536351',stroke:'#ffffff',width:2,maxLineChars:25})},
  {dataLayer:'addresses',minzoom:18,symbolizer:new CenteredTextSymbolizer({labelProps:['housenumber'],font:'10px sans-serif',fill:'#72665c',stroke:'#ffffff',width:1})},
];
export function addDetailedArchive(map:L.Map,archive:OfflineArchive):L.GridLayer {
  // protomaps-leaflet 4 uses Leaflet's global constructor for its GridLayer adapter.
  (window as unknown as {L:typeof L}).L=L;
  const pm=new PMTiles(new FileSource(archive.file));const [west,south,east,north]=archive.bounds;
  const layer=leafletLayer({sources:{'':{url:pm,levelDiff:0,maxDataZoom:archive.maxZoom}},bounds:[[south,west],[north,east]],noWrap:true,backgroundColor:'#eef0e7',attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · <a href="https://bbbike.org" target="_blank" rel="noreferrer">BBBike</a>',paintRules:paint,labelRules:labels}) as L.GridLayer;
  layer.addTo(map);return layer;
}

export function OfflineDetailedMap({language,onSelect,onRemove,selected}: {language:Language;onSelect:(archive:OfflineArchive,activate?:boolean)=>void;onRemove:(key:string)=>void;selected:string|null}){
  const fr=language==='fr';const [archives,setArchives]=useState<OfflineArchive[]>([]);const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [error,setError]=useState('');const [supported,setSupported]=useState(true);const init=useRef(false);const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;void listArchives().then(list=>{if(!mounted.current)return;setArchives(list);if(!init.current&&list.length){init.current=true;let last='';try{last=localStorage.getItem('qg-active-detailed-map')||'';}catch{}const prefer=list.find(a=>a.key===last)||list[0];onSelect(prefer,false);}}).catch(()=>{if(mounted.current)setSupported(false);});return()=>{mounted.current=false;};},[]);
  async function handle(file:File){setBusy(true);setProgress(0);setError('');try{const archive=await importArchive(file,p=>{if(mounted.current)setProgress(p);});if(mounted.current){setArchives(await listArchives());onSelect(archive);try{localStorage.setItem('qg-active-detailed-map',archive.key);}catch{}}}catch(e){if(mounted.current)setError(fr?(String(e).includes('quota')?'Pas assez de stockage libre pour cette carte. Choisissez une région plus petite.':'Import impossible : choisissez un ZIP BBBike « PM vector tiles shortbread » ou un fichier PMTiles Shortbread au zoom 14.'): 'Import failed: check storage and choose a Shortbread PMTiles or BBBike ZIP.');}finally{if(mounted.current)setBusy(false);}}
  async function removeLocal(){if(!selected||!window.confirm(fr?'Supprimer uniquement la copie de cette carte conservée dans le QG ?':'Remove only this map copy stored by HQ?'))return;setError('');try{const dir=await getDirectory();await dir.removeEntry(selected);setArchives(await listArchives());onRemove(selected);try{localStorage.removeItem('qg-active-detailed-map');}catch{}}catch{setError(fr?'Impossible de supprimer cette copie.':'Could not remove this copy.');}}
  return <div className="space-y-2 rounded-lg border border-[#3a4354] bg-[#161920] p-3">
    <h3 className="text-xs font-bold text-white">{fr?'Préparer une vraie carte détaillée hors connexion':'Prepare a real detailed offline map'}</h3>
    <p className="text-xs text-zinc-300">{fr?'Téléchargez une carte vectorielle ZIP sur Wi-Fi, puis importez-la ici. Elle contient les rues, les bâtiments au zoom rapproché et les noms de lieux. Elle reste sur cet appareil, sans internet.':'Download a vector map ZIP over Wi-Fi, then import it here. It contains streets, buildings at close zoom and place names. It stays on this device offline.'}</p>
    <div className="flex flex-wrap gap-2 text-xs">
      <a href={franceZip} target="_blank" rel="noreferrer" className="rounded border border-amber-500 px-2 py-2 font-bold text-amber-300">{fr?'France entière (~2,93 Go)':'All France (~2.93 GB)'}</a>
      <a href={localZip} target="_blank" rel="noreferrer" className="rounded border border-[#3a4354] px-2 py-2 font-bold text-zinc-100">{fr?'Languedoc-Roussillon (~150 Mo)':'Languedoc-Roussillon (~150 MB)'}</a>
      <a href={regionPage} target="_blank" rel="noreferrer" className="rounded border border-[#3a4354] px-2 py-2 text-zinc-100">{fr?'Autres régions':'Other regions'}</a>
    </div>
    {!supported?<p role="alert" className="text-xs text-amber-300">{fr?'Le stockage de fichiers de ce navigateur n’est pas accessible. Essayez Chrome Android ou Safari récent.':'File storage is unavailable in this browser.'}</p>:<>
      <label className="block text-xs font-bold text-zinc-200" htmlFor="qg-map-import">{fr?'Importer la carte téléchargée (.zip ou .pmtiles)':'Import downloaded map (.zip or .pmtiles)'}</label>
      <input id="qg-map-import" type="file" accept=".zip,.pmtiles,application/zip" disabled={busy} className="block w-full text-xs text-zinc-200 file:mr-2 file:rounded file:border-0 file:bg-amber-500 file:p-2 file:font-bold file:text-black" onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void handle(file);}}/>
      {busy&&<div role="status" className="text-xs text-amber-300">{fr?'Import en cours, ne fermez pas le QG':'Importing, keep HQ open'} · {progress}%<progress className="w-full" value={progress} max={100}/></div>}
      {!!archives.length&&<div className="space-y-1"><label htmlFor="qg-offline-map-select" className="block text-xs font-bold text-zinc-200">{fr?'Cartes détaillées conservées sur cet appareil':'Detailed maps saved on this device'}</label><select id="qg-offline-map-select" className="w-full rounded border border-[#3a4354] bg-[#242a34] p-2 text-xs text-white" value={selected||''} onChange={e=>{const archive=archives.find(a=>a.key===e.target.value);if(archive){onSelect(archive);try{localStorage.setItem('qg-active-detailed-map',archive.key);}catch{}}}}><option value="">{fr?'Sélectionner une carte':'Select a map'}</option>{archives.map(a=><option key={a.key} value={a.key}>{a.name} · {Math.round(a.size/1e6)} Mo</option>)}</select>{selected&&<button type="button" disabled={busy} onClick={()=>void removeLocal()} className="text-xs text-zinc-300 underline">{fr?'Libérer l’espace de cette carte':'Free this map’s storage'}</button>}</div>}
    </>}
    {error&&<p role="alert" className="text-xs text-amber-300">{error}</p>}
    <p className="text-[11px] text-zinc-400">{fr?'Sources : OpenStreetMap / BBBike (Shortbread). France : prévoyez environ 6 Go libres pour le ZIP et sa copie importée ; la couverture exacte dépend de l’archive.':'Sources: OpenStreetMap / BBBike (Shortbread). Allow about 6 GB free for the France ZIP and its imported copy; coverage depends on the archive.'}</p>
  </div>;
}
