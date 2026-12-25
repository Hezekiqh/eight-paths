/* ---- the app around the game: saving, the lock screen, voice, haptics ----
   to the app:   {type:'save',save} {type:'live',live} {type:'art',key,hero,face} {type:'tap',kind} {type:'mic',on} {type:'ask',id,body} {type:'unask',id}
   from the app: window.fromApp({type:'open'|'partial'|'final'|'idle'|'novoice'|'answer'}) */
const tell=m=>window.ReactNativeWebView?.postMessage(JSON.stringify(m));
const welcome=()=>{sheet(`<h2 style="margin:0">Deeds</h2><div class="scene" style="width:192px">${hero()}</div><p>Pick a goal. Do good deeds to reach it.</p><button class="pri" data-do="hello">Start</button>`,true);show()};
/* what the lock screen shows: the selected hero and the next thing to do */
const live=()=>{if(!G.heroes.includes(S))return null;const x=nxt(),l=lookOf(S);
return{hero:cast(S).n,goal:S.goal,rank:rank(),art:artKey(JSON.stringify([l,bladeOf(S)])),
kind:!x?'Goal reached':shut()?'Gate locked':x.fix?'Recovery ToDo':x.flag?'Gate ToDo':'Next ToDo',
todo:!x?S.goal:shut()?`${NEED-deeds(x.w)} more ${NEED-deeds(x.w)===1?'deed':'deeds'} to open the gate`:x.fix||x.t,
count:x?Math.min(NEED,deeds(x.w)):NEED,need:NEED,world:x?W[S.lands[x.w]].n:'',done:!x}};
const artKey=s=>{let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
/* whole-number scaling keeps the pixels sharp */
const png=(w,h,z,bg,f)=>{const a=document.createElement('canvas');a.width=w;a.height=h;f(a);const b=document.createElement('canvas');b.width=w*z;b.height=h*z;const c=b.getContext('2d');if(bg){c.fillStyle=bg;c.fillRect(0,0,b.width,b.height)}c.imageSmoothingEnabled=false;c.drawImage(a,0,0,b.width,b.height);return b.toDataURL('image/png').split(',')[1]};
let sentSave='',sentLive='',sentArt='';
const sync=()=>{if(!G.heroes.length)return;const v=live(),p=pack();
if(p!==sentSave){sentSave=p;tell({type:'save',save:p})}
if(v&&v.art!==sentArt){sentArt=v.art;const l=lookOf(S);tell({type:'art',key:v.art,hero:png(64,72,3,'',a=>drawHero(a,{...l,blade:bladeOf(S),t:0})),face:png(48,48,2,'#60b848',a=>paint(a.getContext('2d'),face(l.gi,l.hair,l.w),48))})}
const j=JSON.stringify(v);if(j!==sentLive){sentLive=j;tell({type:'live',live:v})}};
setInterval(sync,700);document.addEventListener('visibilitychange',sync);
document.addEventListener('click',e=>{const d=e.target.closest('button')?.dataset;if(!d)return;const n=S.good,b=S.bad;setTimeout(()=>{sync();tell({type:'tap',kind:d.do==='done'&&S.good>n?'done':S.bad>b?'slip':'tap'})})},true);
/* voice */
const hear={partial:null,final:null,state:null};
const voice={start(){tell({type:'mic',on:true})},stop(){tell({type:'mic',on:false})}};
window.fromApp=m=>{
if(m.type==='partial'&&rec){if(field())keep(base+m.text)}
else if(m.type==='final'){if(field()){base=(base+m.text).trim()+' ';keep(base)}}
else if(m.type==='answer')asks.get(m.id)?.(m);
else if(m.type==='idle'){if(rec){rec=false;micUI()}}
else if(m.type==='novoice'){rec=false;dict=null;micUI()}
else if(m.type==='open'&&$('#sheet').hidden&&G.heroes.length){tab='Path';$('#view').innerHTML='';draw(true)}};
dict=voice;
/* the AI guide: the app sends the question on and brings back {answer} or {code} */
const asks=new Map();let askId=0;
if(window.DEEDS_GUIDE)ask=(kind,data,signal)=>new Promise((ok,no)=>{const id=++askId,stop=()=>{asks.delete(id);tell({type:'unask',id});no(new DOMException('Stopped','AbortError'))};
asks.set(id,m=>{asks.delete(id);signal?.removeEventListener('abort',stop);m.answer?ok(m.answer):no(Object.assign(new Error('guide'),{code:m.code}))});signal?.addEventListener('abort',stop,{once:true});tell({type:'ask',id,body:{kind,...data}})});
/* keep the screen above the keyboard */
const fit=()=>{const v=window.visualViewport;if(!v)return;const k=window.innerHeight-v.height>120;document.documentElement.classList.toggle('typing',k);document.documentElement.style.setProperty('--vh',v.height+'px');window.scrollTo(0,0)};
window.visualViewport?.addEventListener('resize',()=>{fit();if(document.activeElement?.matches('input,textarea'))document.activeElement.scrollIntoView({block:'nearest'})});
/* start */
let saved=null;try{saved=window.DEEDS_SAVE?JSON.parse(window.DEEDS_SAVE):null}catch{}
if(saved?.G?.heroes?.length)unpack(saved);
draw(true);if(!G.heroes.length)welcome();sync();
