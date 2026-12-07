import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
interface InstallEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{outcome:string}> }
export function PwaControls() {
  const { i18n } = useTranslation();
  const hi = i18n.language.startsWith('hi');
  const [online,setOnline] = useState(navigator.onLine);
  const [install,setInstall] = useState<InstallEvent|null>(null);
  const [waiting,setWaiting] = useState<ServiceWorker|null>(null);
  const [error,setError] = useState(false);
  useEffect(()=>{
    const status=()=>setOnline(navigator.onLine);
    const prompt=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent);};
    const installed=()=>setInstall(null);
    window.addEventListener('online',status);window.addEventListener('offline',status);
    window.addEventListener('beforeinstallprompt',prompt);window.addEventListener('appinstalled',installed);
    let active=true; let reg:ServiceWorkerRegistration|undefined; let observed:ServiceWorker|null=null;
    const inspect=()=>{if(active && reg?.waiting && navigator.serviceWorker.controller)setWaiting(reg.waiting);};
    const update=()=>{observed?.removeEventListener('statechange',inspect);observed=reg?.installing??null;observed?.addEventListener('statechange',inspect);inspect();};
    if(import.meta.env.PROD && 'serviceWorker' in navigator) void navigator.serviceWorker.register(import.meta.env.BASE_URL+'notification-sw.js').then(r=>{if(!active)return;reg=r;r.addEventListener('updatefound',update);update();}).catch(()=>{if(active)setError(true);});
    return ()=>{active=false;window.removeEventListener('online',status);window.removeEventListener('offline',status);window.removeEventListener('beforeinstallprompt',prompt);window.removeEventListener('appinstalled',installed);reg?.removeEventListener('updatefound',update);observed?.removeEventListener('statechange',inspect);};
  },[]);
  async function requestInstall(){if(!install)return;try{await install.prompt();await install.userChoice;}catch{setError(true);}finally{setInstall(null);}}
  function applyUpdate(){if(!waiting)return;if(!window.confirm(hi?'अपडेट से पहले अपने बदलाव सहेजें। जारी रखें?':'Save your changes before updating. Continue?'))return;navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload(),{once:true});waiting.postMessage({type:'SKIP_WAITING'});}
  return <section aria-label={hi?'ऐप स्थिति':'App status'} className="px-4 py-2 space-y-2">
    <div role="status" aria-live="polite">{!online && <p className="font-semibold text-danger">{hi?'ऑफलाइन — लाइव डेटा उपलब्ध नहीं है।':'Offline — live data is unavailable.'}</p>}{error && <p>{hi?'ऐप इंस्टॉल या ऑफलाइन सुविधा उपलब्ध नहीं है।':'Installation or offline support is unavailable.'}</p>}</div>
    {install && <button type="button" className="min-h-12 rounded bg-primary px-4 text-on-primary" onClick={()=>void requestInstall()}>{hi?'ऐप इंस्टॉल करें':'Install app'}</button>}
    {waiting && <button type="button" className="min-h-12 rounded bg-primary px-4 text-on-primary" onClick={applyUpdate}>{hi?'अपडेट उपलब्ध — अभी अपडेट करें':'Update available — update now'}</button>}
  </section>;
}
