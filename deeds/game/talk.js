/* ---- Talk: voice memo -> guide's reply -> changes the user approves ---- */
let ask=null,dict=null,rec=false,base='',M=null,ctl=null,recT=0,busy='';
const SAMPLE="I signed up for a 5K, it's in March! But my knee felt sore after the last run, so 2.5 miles feels like too much right now. And I stayed up scrolling in bed again last night.";
const lim=(v,n=48)=>String(v??'').replace(/\s+/g,' ').trim().slice(0,n),nameOf=s=>s.fix||s.t;
const field=()=>$('#fmemo')||$('#fabout');
const micUI=()=>{const e=$('#mic');if(!e)return;e.innerHTML=dict?`<button class="${rec?'pri':'sec'} micb" data-do="mic">${I.mic}<span>${rec?'Stop':'Record'}</span></button>${rec?'<i class="wave" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i><span id="clock">0:00</span>':`<span class="note">${M?'':''}</span>`}`:`<span class="note">${'Voice is off. You can type instead.'}</span>`};
const stopRec=()=>{if(rec){rec=false;Promise.resolve(dict?.stop()).catch(()=>{})}};
setInterval(()=>{const c=$('#clock');if(c&&rec){const s=(Date.now()-recT)/1000|0;c.textContent=(s/60|0)+':'+String(s%60).padStart(2,'0')}},500);
function toggleMic(){if(rec){stopRec();micUI();return}const f=field();base=f.value.trim();if(base)base+=' ';
let p;try{p=dict.start()}catch(e){p=Promise.reject(e)}rec=true;recT=Date.now();micUI();
Promise.resolve(p).catch(e=>{rec=false;if(e?.code==='not_granted')dict=null;micUI();const n=$('#mic .note');if(n&&dict)n.textContent='Recording didn\'t start. Try again, or type instead.'})}
const keep=v=>{const f=field();if(!f)return;f.value=v;f.scrollTop=f.scrollHeight;if(M&&f.id==='fmemo')M.text=v;if(draft&&f.id==='fabout')draft.about=v};
const guide=t=>`<div class="say"><canvas data-p data-guide width="48" height="48" aria-hidden="true"></canvas><p>${t}</p></div>`;
const waiting=(t,s)=>{sheet(`<h2 style="margin:0">${t}</h2>${guide(s)}<i class="wave" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b></i><button class="sec" data-do="stop">Stop</button>`,true);show()};
/* the guide's answers come from the server in supabase/. People choose whether to use it */
const aiOn=()=>!!ask&&G.ai===true;let afterAI=null;
const consent=then=>{afterAI=then;sheet(`<h2 style="margin:0">Use the AI guide?</h2>${guide('I can plan your path and answer you.')}<p>I run on Claude, an AI made by Anthropic. If you allow it, your goal, ToDos and messages are sent to Claude to write my replies. I can make mistakes.</p><button class="pri" data-do="aiyes">Allow</button><button class="sec" data-do="aino">Not now</button>`,true);show()};
const why=e=>({not_set_up:'The guide isn\'t set up yet. You can still add ToDos yourself.',signed_out:'The guide couldn\'t sign in. Try again in a minute.',daily_limit:'That\'s all the guide can do today. It\'s back tomorrow.',busy:'The guide is busy. Wait a minute, then try again.',refused:'The guide can\'t help with that one.',offline:'You\'re offline. Try again when you\'re connected.'})[e?.code]||'The guide couldn\'t answer. Your words are still here, so try again.';
const roadmap=()=>`Goal: ${S.goal}\nToday: ${new Date().toDateString()}\nVirtue: ${S.score} (range -${top(S)} to ${top(S)}), rank ${rank()} (F to S)\nDaily streak: ${streak(S)}. Completed: ${S.good}. Misdeeds: ${S.bad}${nxt()?`\nOn the way to gate ${nxt().w+1} of ${S.size}, ${deeds(nxt().w)} of ${NEED} deeds done`:''}\nToDos (older cleared ones left out):\n${S.sp.map((s,i)=>i<S.pos-7?'':`${i}. [gate ${s.w+1}] ${nameOf(s)}${s.flag?' (GATE)':''}${s.fix?' (RECOVERY)':''}${i<=S.pos?' - cleared':i===S.pos+1?' - next':''}`).filter(Boolean).join('\n')}\nNot ToDos:\n${S.not.map((q,i)=>`${i}. ${q.t}`).join('\n')}\nRecently logged: ${S.log.slice(0,6).map(l=>`${l[0]} (${sg(l[1])})`).join('; ')||'nothing yet'}`;
/* turn the answer into checked changes; anything that breaks a rule is dropped */
function check(list){const R=M.ref,open=k=>Number.isInteger(k)&&k>S.pos&&k<R.length,out=[],dn=new Set((Array.isArray(list)?list:[]).filter(c=>c?.op==='done').map(c=>c.id)),seen=new Set();
for(const c of (Array.isArray(list)?list:[]).slice(0,8)){if(!c)continue;const s=open(c.id)?R[c.id]:null,b=open(c.before)?R[c.before]:null,t=lim(c.text),w=lim(c.why,120),key=c.op+(c.id??c.not??t);if(seen.has(key))continue;let o=null;
if(c.op==='done'&&s){let ok=!R[S.pos+1]?.fix||dn.has(S.pos+1);if(s.flag)for(let i=S.pos+1;i<c.id;i++)if(!dn.has(i))ok=false;if(s.flag&&deeds(s.w)+[...dn].filter(i=>i!==c.id&&i>S.pos&&R[i]?.w===s.w&&!R[i].add).length<NEED)ok=false;if(ok)o={h:'Mark as done',a:nameOf(s),v:1}}
else if(c.op==='edit'&&s&&t&&t!==nameOf(s))o={h:'Change a ToDo',old:nameOf(s),a:t};
else if(c.op==='add'&&b&&t)o={h:'Add a ToDo',a:t,sub:'Before: '+nameOf(b)};
else if(c.op==='remove'&&s&&!s.flag&&!s.fix)o={h:'Remove a ToDo',old:nameOf(s)};
else if(c.op==='move'&&s&&b&&s!==b&&!s.flag&&!s.fix)o={h:'Move a ToDo',a:nameOf(s),sub:'Before: '+nameOf(b)};
else if(c.op==='slip'&&S.not[c.not])o={h:'Log a Not ToDo',a:S.not[c.not].t,sub:t?'Recovery ToDo: '+t:'',v:-3};
else if(c.op==='add_not'&&t&&!S.not.some(q=>q.t===t))o={h:'Watch a new Not ToDo',a:t};
else if(c.op==='goal'&&lim(t,34)&&t!==S.goal)o={h:'Rename the goal',old:S.goal,a:lim(t,34)};
if(o){seen.add(key);out.push({...o,op:c.op,s,b,t,n:c.not,w})}}return out}
const canned=()=>{const k=t=>S.sp.findIndex((s,i)=>i>S.pos&&s.t===t&&!s.fix),a=k('Sign up for a 5K'),b=k('Run 2.5 miles');return {reply:'Signing up is a big step, well done. Let\'s ease the next run while your knee settles. Thanks for being honest about the scrolling.',question:'How does your knee feel today when you walk?',changes:[{op:'done',id:a,why:'You said you signed up.'},{op:'edit',id:b,text:'Run 1 mile, easy pace',why:'You said 2.5 miles feels like too much right now.'},{op:'add',before:b,text:'Ask a professional about my knee',why:'Soreness after a run is worth checking early.'},{op:'slip',not:0,text:'Charge my phone outside the bedroom',why:'You said it happened again last night.'}],suggest:[{text:'Rest from running for two days',before:b},{text:'Try a 20-minute walk instead',before:b},{text:'Put the race date on my calendar',before:b},{text:'Ask a friend to run the 5K with me',before:b}],summary:'New runner who can run 1.5 miles. Signed up for a 5K in March. Knee felt sore after the last run, so keep runs short and easy until it settles. Scrolling in bed late is the main thing that gets in the way.'}};
/* setup: a real roadmap for any goal */
async function plan(){const mine=draft;stopRec();waiting('Drafting your roadmap',`I'm marking out ${draft.n} gates and the steps between them.`);ctl=new AbortController();
try{const v=await ask('plan',{goal:draft.goal,about:draft.about||'',gates:draft.n,today:new Date().toDateString()},ctl.signal);
if(draft!==mine)return;if(v?.no){setup();$('#err').textContent=lim(v.no,200);return}
const ms=v?.milestones,ns=v?.nots;if(!Array.isArray(ms)||ms.length!==draft.n||!Array.isArray(ns))throw 0;
const sp=ms.flatMap((m,w)=>[...(m.todos||[]).slice(0,5).map(t=>({t:lim(t),w})),{t:lim(m.name),w,flag:true}]).filter(s=>s.t),nn=ns.slice(0,3).map(q=>({t:lim(q.habit),f:(q.recovery||[]).slice(0,2).map(x=>lim(x))})).filter(q=>q.t);
if(sp.filter(s=>s.flag).length!==draft.n||!nn.length)throw 0;Object.assign(draft,{sp,not:nn,sum:lim(v.summary,900),ex:(Array.isArray(v.extras)?v.extras:[]).slice(0,4).map(x=>({t:lim(x?.text),w:Math.min(draft.n-1,Math.max(0,(x?.gate|0)-1))})).filter(x=>x.t&&!sp.some(q=>q.t===x.t)),g:0,blank:false,pick:nn.map((_,i)=>i),base:null,ai:aiKey()});step=1;setup()}
catch(e){if(draft!==mine)return;setup();if(e?.name!=='AbortError')$('#err').textContent=e?.code?why(e):'That draft didn\'t come out right. Try again.'}}
/* ---- Chat with the guide. Each hero keeps their own chat, summary (S.sum) and suggested ToDos (S.tips) ---- */
const GEN=['Do ten minutes on it today','Pick a time for my next step','Tell a friend my plan','Clear a space to work in'];
const known=t=>S.sp.some(s=>nameOf(s).toLowerCase()===t.toLowerCase());
const pillsFrom=a=>(a||[]).filter(t=>!known(t)).map(t=>({t,b:null,w:''}));
const fresh=()=>({text:'',busy:false,res:{ch:[],on:[],ord:null,pills:pillsFrom(S.tips?.length?S.tips:GEN),sel:[],place:'next'}});
const movable=w=>S.sp.filter((s,i)=>i>S.pos&&s.w===w&&!s.flag&&!s.fix);
const guideP=()=>'<canvas data-p data-guide width="48" height="48" aria-hidden="true"></canvas>';
const sumBox=()=>`<textarea data-sum rows="5" maxlength="900" aria-label="What your guide knows about this goal">${esc(S.sum||'')}</textarea>`;
const heads=()=>G.heroes.map((h,i)=>`<button data-hero="${i}" aria-pressed="${h===S}" aria-label="${cast(h).n}: ${esc(h.goal)}"><canvas data-p data-hi="${i}" width="48" height="48" aria-hidden="true"></canvas></button>`).join('')+'<button data-do="new" class="plus" aria-label="New goal, new hero">+</button>';
function talk(){if(ask&&G.ai==null){consent(talk);return}M??=fresh();chat('end')}
function planUI(){const R=M.res,n=R.on.filter(Boolean).length,ordered=R.ord&&R.moved,k=R.sel.length,vote=R.ch.reduce((a,c,i)=>a+(R.on[i]?c.v||0:0),0)+(R.ch.some((c,i)=>R.on[i]&&c.v>0)?bonus():0);
const words=[n?`approve ${n} ${n===1?'change':'changes'}`:'',ordered?'use this order':'',k?`add ${k} ${k===1?'ToDo':'ToDos'}`:''].filter(Boolean),lab=words.length>1?words.slice(0,-1).join(', ')+' and '+words[words.length-1]:words[0]||'';
return `${R.ch.map((c,i)=>`<button class="chg" data-ch="${i}" aria-pressed="${R.on[i]}"><span><small>${c.h}</small>${c.old?`<s>${esc(c.old)}</s>`:''}${c.a?`<b>${esc(c.a)}</b>`:''}${c.sub?`<em>${esc(c.sub)}</em>`:''}${c.w?`<em>${esc(c.w)}</em>`:''}</span><i>${R.on[i]?I.check+'Yes':'Skip'}</i></button>`).join('')}
${R.ord?`<div class="ord"><h3>Your order</h3><ol>${R.ord.map((s,i)=>`<li><b>${i+1}</b><span>${esc(nameOf(s))}</span><button data-mv="${i},-1" aria-label="Move ${esc(nameOf(s))} up" ${i?'':'disabled'}>${I.up}</button><button data-mv="${i},1" aria-label="Move ${esc(nameOf(s))} down" ${i<R.ord.length-1?'':'disabled'}>${I.down}</button></li>`).join('')}</ol></div>`:''}
${R.pills.length?`<div class="pills"><h3>Pick ToDos to add</h3><div class="row">${R.pills.map((p,i)=>{const o=R.sel.indexOf(i);return `<button class="pill" data-pl="${i}" aria-pressed="${o>=0}">${o>=0?`<b>${o+1}</b>`:'<b>+</b>'}${esc(p.t)}</button>`}).join('')}</div>${k?`<div class="row place"><button data-place="next" aria-pressed="${R.place==='next'}">Do next</button><button data-place="guide" aria-pressed="${R.place==='guide'}">${R.pills.some(p=>p.b)?'Guide\'s order':'Before the gate'}</button></div>${R.place==='guide'?`<p class="note">${R.sel.map((i,j)=>`${j+1}. before “${esc(nameOf(spot(R.pills[i])))}”`).join('<br>')}</p>`:''}`:''}</div>`:''}
${lab?`${vote?`<p class="note">Virtue ${sg(vote)}</p>`:''}<button class="pri" data-do="apply">${lab[0].toUpperCase()+lab.slice(1)}</button>`:''}`}
const gateOf=()=>S.sp.find((s,i)=>i>S.pos&&s.flag);
const spot=p=>p.b&&S.sp.indexOf(p.b)>S.pos?p.b:gateOf();
/* at: 'end' shows the newest message, a number keeps the scroll where it was */
function chat(at){const L=S.chat??=[],demo=false;
sheet(`<div class="ct"><div class="heads">${heads()}</div><button class="sec x" data-do="close" aria-label="Close chat">${I.x}</button></div><h3 class="who2">${esc(S.goal)}</h3>
<div class="log" id="log"><details><summary>What your guide knows</summary>${sumBox()}${ask?`<button class="sec" style="margin-top:8px" data-do="aiflip">Turn AI ${G.ai?'off':'on'}</button>`:''}</details>
<div class="msg g">${guideP()}<p>How's it going?</p></div>${demo?'<button class="sec" data-do="fill">Try a sample memo</button>':''}
${L.slice(-30).map(m=>m.who==='you'?`<div class="msg y"><p>${esc(m.t)}</p></div>`:m.who==='did'?`<div class="msg d"><p>${m.t.map(esc).join('<br>')}</p></div>`:`<div class="msg g">${guideP()}<p>${esc(m.t)}${m.q?`<br><br>${esc(m.q)}`:''}${m.demo?'<small>Prewritten example</small>':''}</p></div>`).join('')}
${M.busy?`<div class="msg g">${guideP()}<p><i class="wave" aria-label="Your guide is thinking"><b></b><b></b><b></b><b></b><b></b><b></b></i></p></div><button class="sec" data-do="stop">Stop</button>`:planUI()}</div>
<div class="comp"><p id="err" role="alert"></p><div class="opts"><button data-opt="order" ${M.busy?'disabled':''}>Reorder ToDos</button><button data-opt="new" ${M.busy?'disabled':''}>Suggest ToDos</button></div><textarea id="fmemo" rows="2" maxlength="4000" aria-label="Message your guide" placeholder="Talk it out">${esc(M.text)}</textarea><div class="cb"><div id="mic" class="row"></div><button class="pri" data-do="send" ${M.busy?'disabled':''}>Send</button></div></div>`,true);
$('#sheet').classList.add('chat');micUI();show();const g=$('#log'),ms=g.querySelectorAll('.msg');
if(at==='end'){const l=[...ms].filter(e=>!e.classList.contains('y')).pop();g.scrollTop=L.length?(M.busy?1e6:l.offsetTop-g.offsetTop-10):0}else if(at!=null)g.scrollTop=at}
const rechat=()=>{const y=$('#log')?.scrollTop;chat(y??'end')};
const memory=()=>`SUMMARY OF THIS GOAL:\n${S.sum||'Nothing yet.'}\n\n${roadmap()}\n\nCHAT SO FAR:\n${(S.chat||[]).slice(-9,-1).map(m=>m.who==='you'?'Them: '+lim(m.t,600):m.who==='did'?'Approved: '+m.t.join('; '):'You: '+m.t+(m.q?' '+m.q:'')).join('\n')||'This is the first message.'}`;
/* without AI, the two options still work */
function offline(t,opt){if(opt==='order')return{reply:'Here is your list before the next gate. Use the arrows to put it in the order you want.'};
if(opt==='new')return{reply:'Here are a few ideas. Pick any that would help.',demo:true};
if(t===SAMPLE)return{...canned(),demo:true};
return{reply:'I saved your note. These ToDos might help.',demo:true}}
async function send(opt){const t=opt==='order'?'Reorder ToDos':opt==='new'?'Suggest ToDos':M.text.trim();if(!t){$('#err').textContent='Record or type something first, or pick an option.';return}
stopRec();const mine=M,hero=S,ref=[...S.sp];if(!opt)M.text='';S.chat.push({who:'you',t});let v;
if(!aiOn())v=offline(t,opt);
else{M.busy=true;chat('end');ctl=new AbortController();
try{v=await ask('chat',{memory:memory(),message:t,option:opt||null},ctl.signal)}
catch(e){if(M!==mine||S!==hero)return;M.busy=false;S.chat.pop();if(!opt)M.text=t;chat('end');if(e?.name!=='AbortError'&&e?.code!=='aborted')$('#err').textContent=why(e);return}
if(M!==mine||S!==hero)return;M.busy=false}
M.ref=ref;const ch=check(v?.changes),taken=new Set(ref.map(s=>nameOf(s).toLowerCase())),open=k=>Number.isInteger(k)&&k>S.pos&&k<ref.length;
ref.forEach((s,i)=>{if(i<=S.pos)taken.delete(nameOf(s).toLowerCase())});const pills=(Array.isArray(v?.suggest)?v.suggest:[]).map(p=>({t:lim(p?.text),b:open(p?.before)?ref[p.before]:null})).filter(p=>p.t&&!taken.has(p.t.toLowerCase())&&taken.add(p.t.toLowerCase())).slice(0,5);
if(pills.length)S.tips=pills.map(p=>p.t);else if(!aiOn())pills.push(...pillsFrom(S.tips?.length?S.tips:GEN));
let ord=null,moved=false;const ids=(Array.isArray(v?.order)?v.order:[]).filter((k,i,a)=>open(k)&&!ref[k].flag&&!ref[k].fix&&a.indexOf(k)===i);
if(ids.length||opt==='order'){const all=movable(ids.length?ref[ids[0]].w:nxt().w),a=ids.map(k=>ref[k]).filter(s=>all.includes(s));ord=[...a,...all.filter(s=>!a.includes(s))];moved=ord.some((s,i)=>s!==all[i]);if(ord.length<2)ord=null}
if(lim(v?.summary))S.sum=lim(v.summary,900);
M.res={ch,on:ch.map(()=>true),ord,moved,pills,sel:[],place:'next'};
S.chat.push({who:'guide',t:lim(v?.reply,600)||'Got it.',q:lim(v?.question,240),demo:false});chat('end')}
function apply(){const R=M.res,L=R.ch.filter((_,i)=>R.on[i]),did=[],of=o=>L.filter(c=>c.op===o),at=s=>S.sp.indexOf(s),ok=c=>did.push(c.h+': '+(c.a||c.old)),g0=cleared(),c0=G.coins,b0=S.best;save();
of('goal').forEach(c=>{S.goal=c.a;ok(c)});
of('edit').forEach(c=>{if(c.s.fix){c.s.fix=c.t;if('add'in c.s)c.s.add=c.t}else c.s.t=c.t;ok(c)});
of('add').forEach(c=>{S.sp.splice(at(c.b),0,{t:c.t,w:c.b.w});ok(c)});
of('move').forEach(c=>{S.sp.splice(at(c.s),1);S.sp.splice(at(c.b),0,c.s);c.s.w=c.b.w;ok(c)});
const D=of('done');of('remove').forEach(c=>{if(D.some(d=>d.s===c.s))return;S.sp.splice(at(c.s),1);ok(c)});
D.sort((a,b)=>at(a.s)-at(b.s)).forEach(c=>{const k=at(c.s);if(shut(c.s))return;if(k!==S.pos+1){if(c.s.flag||nxt().fix)return;S.sp.splice(k,1);c.s.w=nxt().w;S.sp.splice(S.pos+1,0,c.s)}vote(nameOf(c.s),1);earn(c.s);S.pos++;c.s.fix=null;if(c.s.add)c.s.t=c.s.add;ok(c)});
if(R.ord&&R.moved){const o=R.ord.filter(s=>at(s)>S.pos&&!s.fix),w=o[0]?.w,q=o.filter(s=>s.w===w),slots=q.map(at).sort((a,b)=>a-b);slots.forEach((k,i)=>{S.sp[k]=q[i]});if(q.length)did.push('New order: '+q.map(nameOf).join(', '))}
if(nxt()&&R.sel.length){const add=R.sel.map(i=>R.pills[i]);if(R.place==='next'){let k=S.pos+1;while(S.sp[k].fix&&!S.sp[k].flag&&S.sp[k+1])k++;const w=S.sp[k].w;add.forEach((p,i)=>S.sp.splice(k+i,0,{t:p.t,w}))}else add.forEach(p=>{const b=spot(p);S.sp.splice(at(b),0,{t:p.t,w:b.w})});did.push('Added: '+add.map(p=>p.t).join(', '))}
of('slip').forEach(c=>{if(nxt()){fall(c.n,c.t);ok(c)}});
of('add_not').forEach(c=>{S.not.push({t:c.t,f:[]});ok(c)});
if(G.coins>c0)did.push(`You earned ${G.coins-c0} coins`);if(cleared()>g0)did.push('Gate cleared');if(S.best>b0)did.push(`Rank ${RK[S.best]}: ${GR[won(S)-1][0]}`);
S.chat.push({who:'did',t:did.length?did:['Nothing changed']});S.tips=R.pills.filter((_,i)=>!R.sel.includes(i)).map(p=>p.t);
if(!nxt()){M=null;tab='Path';$('#view').innerHTML='';sheet();draw(true);return}
const keepT=M.text;M=fresh();M.text=keepT;draw(true);chat('end')}
