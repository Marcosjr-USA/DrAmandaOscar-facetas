// Atribuição agregada por anúncio, sem cookies nem identificadores de visitantes.
const origemAnuncio = (() => {
  const q = new URLSearchParams(location.search);
  const ids = ['utm_campaign','utm_term','utm_content'];
  if(q.get('utm_medium') !== 'paid_social' || !ids.every(k => /^[0-9]{10,22}$/.test(q.get(k)))) return {};
  const src = (q.get('utm_source') || '').toLowerCase();
  return {utm_medium:'paid_social',utm_source:/^(fb|ig|an|msg|threads|th|facebook|instagram|messenger)$/.test(src)?src:'meta',
    ...Object.fromEntries(ids.map(k=>[k,q.get(k)]))};
})();
function dadosCadastro(form){
  const fields = new FormData(form);
  for(const [k,v] of Object.entries(origemAnuncio)) fields.set(k,v);
  return fields;
}

// Totais por página e anúncio.
(function daily(pagina,url){
  const seen = new Set();
  function sum(evento,once=false){
    if(once && seen.has(evento))return;
    seen.add(evento);
    const body=new URLSearchParams({tipo:'total_v2',pagina,evento,...origemAnuncio});
    fetch(url,{method:'POST',mode:'no-cors',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,body}).catch(()=>{});
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(a?.hostname==='wa.me')sum(a.matches('.whatsapp,.whatsapp-float')?'whatsapp_flutuante':'whatsapp');
    if(a?.hostname==='app.simplesdental.com')sum('agendamento');
  },true);
  const video=document.querySelector('video');
  if(video){
    video.addEventListener('playing',()=>sum('video',true));
    if(!video.paused && video.readyState>=3)sum('video',true);
  }
  let last='';
  const list=['.hero','.manifesto','.benefits','.results','.reviews','.journey','#avaliacao','.payment','#casos','#duvidas','.final-cta,.end'].map(x=>document.querySelector(x));
  function read(){
    if(document.hidden)return;
    sum('acesso',true);
    list.forEach((el,i)=>{
      const r=el?.getBoundingClientRect();
      if(r && r.top<=innerHeight/2 && r.bottom>innerHeight/2){
        last=['inicio','tratamento','beneficios','resultados','avaliacoes','etapas','questionario','pagamento','casos','duvidas','final'][i];
        sum('viu_'+last,true);
      }
    });
  }
  read();
  setInterval(read,1500);
  document.addEventListener('visibilitychange',read);
  window.addEventListener('pagehide',()=>{if(last)sum('ultima_'+last,true)});
})('facetas','https://script.google.com/macros/s/AKfycbzdRCC89VHHfkNgQXwEEP_5b_XhxBhBvf2qDg2BdTEN8NdW9JKBD7JjSSSfavlytjv5IA/exec');
const video=document.querySelector('video');
document.addEventListener('visibilitychange',()=>{if(!video)return;document.hidden?video.pause():video.play().catch(()=>{});});

// URL /exec da implantação do Apps Script vinculado à planilha. Nunca use a URL /dev.
// É pública no navegador; não coloque senhas ou tokens aqui.
const LEAD_WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbzdRCC89VHHfkNgQXwEEP_5b_XhxBhBvf2qDg2BdTEN8NdW9JKBD7JjSSSfavlytjv5IA/exec';
const modal = document.querySelector('#exit-modal');
const panel = modal?.querySelector('.exit-panel');
const form = document.querySelector('#lead-form');
const status = document.querySelector('#form-status');

// Meta Pixel: não carrega nem envia PageView antes do aceite explícito.
// Não enviar nome, telefone, bairro ou expectativa financeira ao Pixel.
const META_PIXEL_ID = '1823742978883295';
const consentBanner = document.querySelector('#consent-banner');
const consentKey = 'amanda-marketing-consent-v2';
let metaLoaded = false;
let googleLoaded = false;
function loadMetaPixel() {
  if (metaLoaded) return;
  metaLoaded = true;
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}
  (window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', META_PIXEL_ID);
  fbq('track', 'PageView');
}
function loadGoogleAnalytics() {
  googleLoaded = true;
  startDilectaMetrics('facetas');
}
function setTrackingConsent(accepted) {
  try { localStorage.setItem(consentKey, accepted ? 'accepted' : 'rejected'); } catch (_) { /* storage indisponível */ }
  consentBanner.hidden = true;
  document.body.classList.remove('consent-visible');
  if (accepted) { loadMetaPixel(); loadGoogleAnalytics(); }
  else if (metaLoaded || googleLoaded) { window['ga-disable-G-TT9HKR2DH5']=true; location.reload(); }
}
let savedConsent;
try { savedConsent = localStorage.getItem(consentKey); } catch (_) { /* storage indisponível */ }
if (savedConsent === 'accepted') { loadMetaPixel(); loadGoogleAnalytics(); }
else if (consentBanner && savedConsent !== 'rejected') {
  // Mostra após a primeira leitura da página; permanece sem bloquear o conteúdo.
  window.setTimeout(() => {
    let currentChoice;
    try { currentChoice = localStorage.getItem(consentKey); } catch (_) { /* storage indisponível */ }
    if (!currentChoice) { consentBanner.hidden = false; document.body.classList.add('consent-visible'); }
  }, 2500);
}
document.querySelector('#accept-tracking')?.addEventListener('click', () => setTrackingConsent(true));
document.querySelector('#reject-tracking')?.addEventListener('click', () => setTrackingConsent(false));
document.querySelector('#privacy-settings')?.addEventListener('click', () => { consentBanner.hidden = false; document.body.classList.add('consent-visible'); });
let modalShown = false;
let previousFocus;

function openExitModal() {
  if (!modal || modalShown) return;
  modalShown = true;
  previousFocus = document.activeElement;
  modal.hidden = false;
  document.body.classList.add('modal-open');
  panel.focus();
}
function closeExitModal() {
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  document.body.classList.remove('modal-open');
  previousFocus?.focus?.();
}
modal?.querySelectorAll('[data-close-modal]').forEach(el => el.addEventListener('click', closeExitModal));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeExitModal();
  if (event.key !== 'Tab' || modal?.hidden) return;
  const items = [...panel.querySelectorAll('button, input, select, a[href]')].filter(el => !el.disabled);
  if (!items.length) return;
  if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items.at(-1).focus(); }
  else if (!event.shiftKey && document.activeElement === items.at(-1)) { event.preventDefault(); items[0].focus(); }
});

// Desktop: sair pela borda superior. Mobile: uma única tentativa de voltar;
// na próxima tentativa, a navegação segue normalmente, sem prender o visitante.
document.addEventListener('mouseout', event => {
  if (matchMedia('(pointer:fine)').matches && event.clientY <= 0 && !event.relatedTarget) openExitModal();
});
if (matchMedia('(pointer:coarse)').matches && history.pushState) {
  history.pushState({ exitOffer: true }, '', location.href);
  window.addEventListener('popstate', () => openExitModal(), { once: true });
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (form.elements.website.value) {
    status.textContent = 'Recebemos seu contato.';
    return;
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec(?:\?.*)?$/i.test(LEAD_WEBHOOK_URL)) {
    status.textContent = 'Cadastro indisponível no momento. Use o botão de WhatsApp ou agendamento da página.';
    return;
  }
  const button = form.querySelector('button[type=submit]');
  button.disabled = true;
  status.textContent = 'Enviando...';
  form.elements.origem.value = location.origin + location.pathname;
  const allowMeasurement = form.elements.medicao.checked;
  try { localStorage.setItem(consentKey, allowMeasurement ? 'accepted' : 'rejected'); } catch (_) { /* storage indisponível */ }
  if (allowMeasurement) { loadMetaPixel(); loadGoogleAnalytics(); }
  else window['ga-disable-G-TT9HKR2DH5']=true;
  try {
    // Resposta opaca: este envio não permite confirmar a gravação na planilha.
    if (allowMeasurement) window.gtag('event','facetas_tentativa_envio');
    await fetch(LEAD_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: dadosCadastro(form)
    });
    status.textContent = 'Seu cadastro foi enviado. Nossa equipe falará com você em breve.';
    form.reset();
    // Mantém a confirmação visível por 3 segundos e fecha o pop-up suavemente.
    window.setTimeout(closeExitModal, 3000);
  } catch (error) {
    status.textContent = 'Não foi possível enviar. Tente novamente ou fale pelo WhatsApp.';
    console.error('Falha no envio do formulário:', error);
  } finally {
    button.disabled = false;
  }
});

// Medição agregada após consentimento. Nunca ler os valores dos campos.
function startDilectaMetrics(page) {
  const id = 'G-TT9HKR2DH5';
  window['ga-disable-' + id] = false;
  if (window.dilectaStarted) return;
  window.dilectaStarted = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function(){ window.dataLayer.push(arguments); };
  const clean = location.origin + location.pathname;
  window.gtag('js', new Date());
  window.gtag('config', id, {page_location:clean, page_referrer:document.referrer.split(/[?#]/)[0], allow_google_signals:false, allow_ad_personalization_signals:false});
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
  document.head.appendChild(tag);
  const seen = new Set();
  function record(name, once=false) {
    if (window['ga-disable-' + id] || (once && seen.has(name))) return;
    seen.add(name);
    window.gtag('event', page + '_' + name, {send_to:id,page_location:clean});
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (window['ga-disable-' + id]) return;
    const button = a?.hostname === 'wa.me'
      ? (a.matches('.whatsapp,.whatsapp-float') ? 'whatsapp_flutuante' : 'whatsapp')
      : a?.hostname === 'app.simplesdental.com' ? 'agendamento' : '';
    if (button) record(button);
    if (e.target.closest('#choices button')) {
      record('inicio_formulario',true);
      record('etapa_' + (step + 1),true);
    }
  },true);
  const lead = document.querySelector('#contact,#lead-form');
  lead?.addEventListener('input', () => record('inicio_formulario',true));
  document.querySelectorAll('details').forEach((d,i)=>d.addEventListener('toggle',()=>{
    if(d.open) record('duvida_' + (i+1));
  }));
  const v = document.querySelector('video');
  if(v && !v.autoplay) {
    v.addEventListener('playing',()=>record('video_inicio',true));
    v.addEventListener('timeupdate',()=>{
      for (const n of [25,50,75]) if(v.duration && v.currentTime/v.duration >= n/100) record('video_'+n,true);
    });
    v.addEventListener('ended',()=>record('video_100',true));
  }
  const blocks = ['.hero','.manifesto','.benefits','.results','.reviews','.journey','#avaliacao','.payment','#casos','#duvidas','.final-cta,.end'];
  let last = '';
  function measure() {
    if(document.hidden || window['ga-disable-' + id]) return;
    const mid = innerHeight/2;
    blocks.forEach((selector,i)=>{
      const b = document.querySelector(selector)?.getBoundingClientRect();
      if(b && b.top < mid && b.bottom >= mid) {
        last = ['inicio','tratamento','beneficios','resultados','avaliacoes','etapas','questionario','pagamento','casos','duvidas','final'][i];
        record('viu_'+last,true);
      }
    });
  }
  const timer = setInterval(measure,1200);
  measure();
  window.addEventListener('pagehide',e=>{
    if(last) record('ultima_'+last);
    if(!e.persisted) clearInterval(timer);
  });
}
