{
const $=i=>document.getElementById(i),app=$('app'),home=$('home'),RM=matchMedia('(prefers-reduced-motion: reduce)');
const OUT='cubic-bezier(.23,1,.32,1)',IO='cubic-bezier(.77,0,.175,1)',DAY=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const wait=d=>new Promise(r=>setTimeout(r,d)),done=(a,d)=>Promise.race([a.finished.catch(()=>{}),wait(d+140)]);
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/ø/g,'o').replace(/ð/g,'d').replace(/ł/g,'l').replace(/đ/g,'d').replace(/ß/g,'ss').replace(/æ/g,'ae');

/* ───── data ───── */
// Players are keyed by a short id, squads by "s<club>:<year>"
const C=OT.clubs,P={},S={},BY={};
OT.players.forEach(([id,n,pos,born,fame,ph,sp])=>{const s=[];sp.split(',').forEach(x=>{const[c,r]=x.split(':');const[a,b]=r.split('-');for(let y=+a;y<=+(b??a);y++)s.push([1990+y,`s${c}:${1990+y}`])});s.sort((x,y)=>x[0]-y[0]);
  P[id]={n,pos,born,f:fame,ph,s:s.map(x=>x[1]),q:fold(n)};P[id].s.forEach(k=>(S[k]=S[k]||[]).push(id));if(!BY[n]||P[BY[n]].f<fame)BY[n]=id});
const isS=k=>k[0]==='s'&&k.includes(':'),cl=k=>C[k.slice(1).split(':')[0]],yr=k=>{const y=+k.split(':')[1];return y+'/'+String((y+1)%100).padStart(2,'0')},sq=k=>cl(k).n+' '+yr(k);
const PART=/^(van|von|del|di|de|der|den|el|da|dos|al|la|le|lo|ter|ten|bin|st\.|mac|ben|santa|kolo|smith|sá|boa|martins|vanden|funes|aït|'t|of|vennegoor|espírito)$/i;
const WHOLE=/^(Thiago .+|Juninho .+|Ronaldo|Cristiano Ronaldo|(Roberto|Diego) Carlos|(David|Douglas) Luiz|Luis (Enrique|Alberto)|Júlio César|(Sergi|Zé) Roberto|Filipe Luís|Luís Fabiano|Luiz (Gustavo|Adriano|Felipe)|Alex Sandro|(Renato|Carlos) Augusto|João (Mário|Pedro)|José Enrique|Marcos Paulo|Mário Rui|Vitor Roque|Willian José|Julio Alberto|Caio Lucas|Paulo Sérgio|Pepe Reina|Rui Costa|(Bernardo|David|André) Silva|Gabriel Jesus)$/;
// [first names, name on the shirt]
const split=n=>{const w=n.split(' ');if(w.length<2||WHOLE.test(n)||w.length===2&&/^J[uú]nior$/.test(w[1]))return['',n];if(n==='Mikel John Obi')return['John Obi','Mikel'];if(/^[A-Z][a-z]+ [A-Z][a-z]+-[a-z]+$/.test(n))return[w[1],w[0]];let i=w.length-1;if(/^(Jr\.?|Júnior|Junior|Filho|Neto)$/.test(w[i])&&i>1)i--;while(i>1&&PART.test(w[i-1]))i--;return[w.slice(0,i).join(' '),w.slice(i).join(' ')]};
const nm=k=>P[k].n,sn=k=>split(P[k].n)[1],ps=n=>n+(n===1?' pass':' passes');
const crest=c=>`<span class="crest ${c.f?'full':''}"><img src="c/${c.s}.webp" alt=""></span>`;
// Photos: ph 1 is a cropped copy on this site, 2 comes straight from Wikimedia (photos.json has the file names)
let WM;const wm=(k,big)=>{const[f,c]=WM[k].split(/\|(?=\d$)/),e=f.slice(0,3)+encodeURIComponent(f.slice(3)),z=c==='3'?big?0:120:big?[500,330,250][c]:250;return z?`https://thumb.wikimedia.org/wikipedia/commons/thumb/${f[0]}/${e}/${z}px-${e.slice(3)}`:`https://upload.wikimedia.org/wikipedia/commons/${f[0]}/${e}`};
const im=(k,a='',big)=>{const h=P[k].ph,l=esc(sn(k)[0]);if(!h||h===2&&!WM)return`<em ${h?`data-w="${k}${big?'+':''}" data-a="${esc(a)}"`:''}>${l}</em>`;
  return h===1?`<img src="${big?'p':'t'}/${k}.webp" alt="${esc(a)}" ${big?'':'loading="lazy"'} decoding="async">`:`<img class="wm" src="${wm(k,big)}" alt="${esc(a)}" data-l="${l}" ${big?'':'loading="lazy"'} decoding="async">`};
// Tall photos usually show the whole body: move in on the face. A photo that fails becomes the initial again
document.addEventListener('load',e=>{const i=e.target;if(i.classList?.contains('wm')&&i.naturalHeight>i.naturalWidth*1.45)i.classList.add('tall')},true);
document.addEventListener('error',e=>{const i=e.target;if(i.classList?.contains('wm')){const m=document.createElement('em');m.textContent=i.dataset.l;i.replaceWith(m)}},true);
fetch('photos.json').then(r=>r.json()).then(j=>{WM=j;document.querySelectorAll('em[data-w]').forEach(e=>{const[k,b]=e.dataset.w.split('+');e.outerHTML=im(k,e.dataset.a,b!==undefined)})}).catch(()=>{});
// Clubs outside the game, shown as a note on the profile. Loaded with the first game, and the game never waits for it
let AL;const also=k=>AL&&AL.p[k]?`<p class="als">Clubs not in the game: ${esc(AL.p[k].map(i=>AL.n[i]).join(', '))}</p>`:'';
let ALq=0;const loadAlso=()=>{if(ALq++)return;fetch('also.json').then(r=>r.json()).then(j=>{AL=j;const o=document.querySelector('.stage .op');if(o&&!o.querySelector('.als')&&!isS(cur()))o.insertAdjacentHTML('beforeend',also(cur()))}).catch(()=>{});};
const pic=k=>`<span class="pic">${im(k)}</span>`;
// Breadth-first search over players and squads. d = passes, w = number of shortest routes
function reach(a){const d={[a]:0},w={[a]:1},q=[a];for(let i=0;i<q.length;i++){const n=q[i];for(const m of isS(n)?S[n]:P[n].s){if(!(m in d)){d[m]=d[n]+1;w[m]=0;q.push(m)}if(d[m]===d[n]+1)w[m]+=w[n]}}return{d,w}}
// The shortest route through the best-known players
function route(a,b){const{d}=reach(a),memo={};if(!(b in d))return[];
  const f=k=>{if(k===a)return[0,null];if(memo[k])return memo[k];let r=[-1,null];for(const m of isS(k)?S[k]:P[k].s)if(d[m]===d[k]-1){const v=f(m)[0]+(isS(m)?0:Math.log(P[m].f+1));if(v>r[0])r=[v,m]}return memo[k]=r};
  const o=[b];while(o[0]!==a)o.unshift(f(o[0])[1]);return o}

/* ───── saved results ───── */
const KEY='one-two';let DB={d:{},cur:null,seen:0};try{DB={...DB,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(DB))}catch{}};
const START=Date.parse(OT.start),dayNo=()=>Math.floor((Date.now()-START)/DAY)+1,puz=n=>OT.daily[(n-1)%OT.daily.length];
// d[n] = [passes, ms, played on the day, given up]
function streak(){let n=dayNo(),c=0,best=0,r=0;const ok=i=>DB.d[i]&&DB.d[i][2]&&!DB.d[i][3];for(let i=1;i<=n;i++){r=ok(i)?r+1:0;best=Math.max(best,r)}if(!ok(n))n--;while(ok(n)){c++;n--}return[c,best]}
const clockOf=t=>Math.floor(t/60000)+':'+String(Math.floor(t/1000)%60).padStart(2,'0');

/* ───── game ───── */
const POS=[['K','Goalkeepers'],['D','Defenders'],['O','Midfielders'],['F','Forwards']];
let A,B,par=4,mode='daily',num=0,rival=null,path=[],tips=[],ms=0,run=false,busy=false,last=0,tok=0,phase='home';
const cur=()=>path[path.length-1],used=()=>path.length-1+tips.length,narrow=()=>innerWidth<=820,u=k=>path.includes(k)?'used':'';
// One row per spell at a club; a loan or a short time away doesn't split it
const groups=k=>{const g=[];const y=x=>+x.split(':')[1];P[k].s.forEach(x=>{const c=cl(x),l=[...g].reverse().find(o=>o.c===c&&y(x)-y(o.s[o.s.length-1])<4);l?l.s.push(x):g.push({c,s:[x]})});return g};
const pit='<svg class="pit" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H105V68H0ZM52.500 0V68"/><ellipse cx="52.500" cy="34" rx="9.150" ry="9.150"/><path d="M0 13.800H16.500V54.200H0M105 13.800H88.500V54.200H105M0 24.800H5.500V43.200H0M105 24.800H99.500V43.200H105"/></svg>';
const pitV='<svg class="pit" viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H68V105H0ZM0 52.500H68"/><ellipse cx="34" cy="52.500" rx="9.150" ry="9.150"/><path d="M13.800 0V16.500H54.200V0M13.800 105V88.500H54.200V105M24.800 0V5.500H43.200V0M24.800 105V99.500H43.200V105"/></svg>';
function player(k){let i=0;const[f,l]=split(nm(k)),g=groups(k);
  return`${narrow()?pitV:pit}<svg class="wire" aria-hidden="true"></svg><div class="sc"><div class="cp"><div class="me"><div class="pic">${im(k,nm(k),1)}</div><h1 tabindex="-1"><span>${esc(f)}</span>${esc(l)}</h1><p>Which squad will you pass to?</p></div><div class="op ${g.length>5?'many':''}">${g.map(g=>`<section>${crest(g.c)}<div><h2>${g.c.n}</h2><div class="rw">${g.s.map(x=>`<button class="sn en ${u(x)}" style="--i:${i++}" data-k="${x}" aria-label="${sq(x)}">${yr(x)}</button>`).join('')}</div></div></section>`).join('')}${also(k)}</div></div></div>`}
function squad(k){let i=0;const L=S[k],sur={};L.forEach(n=>{const[f,s]=split(nm(n));[s,f[0]+s].forEach(x=>sur[x]=(sur[x]||0)+1)});
  const short=n=>{const[f,s]=split(nm(n));return sur[s]>1&&f?(sur[f[0]+s]>1&&f.length>3?f.slice(0,3):f[0])+'. '+s:s};
  return`${narrow()?pitV:pit}<div class="sc"><div class="cs"><div class="hd">${crest(cl(k))}<h1 tabindex="-1">${sq(k)}</h1><input id="ara" autocomplete="off" aria-label="Search this squad" placeholder="Search this squad"></div><div class="zs">${POS.map(([p,t])=>{const a=L.filter(n=>P[n].pos===p).sort((x,y)=>sn(x).localeCompare(sn(y),'en'));return a.length?`<div class="zn"><h2>${t}</h2><div class="g">${a.map(n=>`<button class="pl en ${u(n)}" style="--i:${i++}" data-k="${n}" aria-label="${esc(nm(n))}" title="${esc(nm(n))}">${pic(n)}<strong${short(n).length>8?` class="${short(n).length>11?'lg':'md'}"`:''}>${esc(short(n))}</strong></button>`).join('')}</div></div>`:''}).join('')}<p class="empty" hidden>No one by that name in this squad.</p></div></div></div>`}
function wires(st){const w=st.querySelector('.wire');if(!w)return;const o=st.getBoundingClientRect(),m=st.querySelector('.me .pic').getBoundingClientRect(),x=m.right-o.left+8,y=m.top+m.height/2-o.top;
  w.innerHTML=[...st.querySelectorAll('.op section>.crest')].map(e=>{const r=e.getBoundingClientRect(),X=r.left-o.left-8,Y=r.top+r.height/2-o.top;return`<path d="M${x} ${y}C${x+(X-x)*.5} ${y} ${x+(X-x)*.5} ${Y} ${X} ${Y}"/>`}).join('');
  st.querySelectorAll('.op section').forEach((s,i)=>{s.onmouseenter=()=>w.children[i]?.classList.add('on');s.onmouseleave=()=>w.children[i]?.classList.remove('on')});
  st.querySelector('.sc').onscroll=()=>wires(st)}
function cols(st){if(narrow())return;const z=st.querySelector('.zs');if(!z)return;const H=st.querySelector('.sc').clientHeight-st.querySelector('.hd').offsetHeight-54;let R=Math.max(3,Math.floor(H/96));const W=z.clientWidth,G=[...z.querySelectorAll('.g')];
  while(G.reduce((s,g)=>s+Math.ceil(g.children.length/R),0)*92+30>W&&R<30)R++;
  G.forEach(g=>{const c=Math.ceil(g.children.length/R),r=Math.ceil(g.children.length/c);g.style.setProperty('--gh',r*96+'px');g.style.width=c*92+'px'})}
function build(){const s=document.createElement('div');s.className='stage';s.innerHTML=isS(cur())?squad(cur()):player(cur());s.style.setProperty('--c1',isS(cur())?cl(cur()).c:'#1d5a33');return s}
// A hint marks the next stop on a shortest route and costs one pass. tips = the stops where one was taken; it stays marked there
function mark(s){if(!tips.includes(cur()))return;const n=route(cur(),B)[1],b=[...s.querySelectorAll('[data-k]')].find(e=>e.dataset.k===n);if(b&&!b.classList.contains('tip')){b.classList.add('tip');b.setAttribute('aria-label','Hint: '+b.getAttribute('aria-label'))}return b}
function tip(){const s=$('stages').lastElementChild,a=s.querySelector('#ara');if(!tips.includes(cur())){tips.push(cur());keep();$('pass').textContent=ps(used());if(!RM.matches)$('pass').animate([{transform:'none'},{transform:'scale(1.18)',offset:.35},{transform:'none'}],{duration:320,easing:OUT})}
  if(a&&a.value){a.value='';a.oninput()}const b=mark(s);b.scrollIntoView({block:'center',behavior:RM.matches?'auto':'smooth'});b.focus({preventScroll:true})}
function mount(s){cols(s);wires(s);mark(s);const a=s.querySelector('#ara');if(a){a.oninput=()=>{const q=fold(a.value.trim());let any=0;s.querySelectorAll('.zn').forEach(z=>{let v=0;z.querySelectorAll('.pl').forEach(b=>{const h=P[b.dataset.k].q.includes(q);b.hidden=!h;v|=h});z.hidden=!v;any|=v});s.querySelector('.empty').hidden=!!any};
  a.onkeydown=e=>{const v=[...s.querySelectorAll('.pl')].filter(b=>!b.hidden);if(e.key==='Enter'&&a.value.trim()&&v.length===1)v[0].click()}}}
function show(){const s=build();$('stages').replaceChildren(s);mount(s);dock()}
const node=(k,i)=>`${i?'<div class="sg"></div>':''}<div class="nd">${isS(k)?`<div class="c">${crest(cl(k))}</div><span class="t">${cl(k).n}</span><span class="t">${yr(k)}</span>`:`<div class="c">${pic(k)}</div><span class="t">${esc(sn(k))}</span>`}</div>`;
function dock(){$('line').innerHTML=path.map(node).join('');$('line').scrollLeft=1e6;$('tpic').innerHTML=pic(B);$('tgn').textContent=sn(B);$('tgt').setAttribute('aria-label',`Target ${nm(B)}. See their squads`);$('pass').textContent=ps(used())}
const rel=e=>{const r=e.getBoundingClientRect(),o=app.getBoundingClientRect();return{x:r.left-o.left,y:r.top-o.top,w:r.width,h:r.height}},ctr=r=>[r.x+r.w/2,r.y+r.h/2];
const roll=([a,b],[x,y],d)=>done($('ball').animate([{opacity:1,transform:`translate(${a-13}px,${b-13}px) rotate(0)`},{opacity:1,transform:`translate(${x-13}px,${y-13}px) rotate(720deg)`}],{duration:d,easing:IO}),d);
async function toDock(from,html,goal){const N=goal?$('tpic'):[...$('line').querySelectorAll('.nd .c')].pop(),s=[...$('line').querySelectorAll('.sg')].pop(),r=rel(N);if(!goal)N.style.opacity=0;
  s.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:320,easing:OUT});
  const f=document.createElement('div');f.className='clone';f.style.cssText=`width:${r.w}px;height:${r.h}px;overflow:hidden;border-radius:99px;background:#fff;box-shadow:0 8px 20px rgba(8,40,18,.3)`;f.innerHTML=html;f.firstElementChild.style.cssText='width:100%;height:100%';app.append(f);
  const z=(q,t)=>`translate(${q[0]-r.w/2}px,${q[1]-r.h/2}px) scale(${t})`;await done(f.animate([{transform:z(ctr(from),Math.max(.6,from.h/r.h))},{transform:z(ctr(r),1)}],{duration:460,easing:IO,fill:'forwards'}),460);f.remove();N.style.opacity=1}
const keep=()=>{if(mode==='daily'&&phase==='play'){DB.cur={n:num,path,tips,ms:Math.round(ms)};save()}};
async function go(k,el){if(busy||!run)return;busy=true;run=false;const me=tok,goal=k===B,from=rel(el.querySelector('.crest,.pic')||el),old=$('stages').lastElementChild,start=ctr(rel(old.querySelector('.me .pic')||old.querySelector('.hd .crest')));
  path.push(k);keep();if(!isS(k)&&P[k].ph===1)new Image().src=`p/${k}.webp`;
  if(RM.matches){goal?win():show()}
  else{await roll(start,ctr(from),430);if(me!==tok)return;dock();const fly=toDock(from,isS(k)?crest(cl(k)):pic(k),goal);
    if(goal){await fly;if(me===tok)win()}
    else{const s=build(),o={duration:460,fill:'both'},[x,y]=ctr(from);$('stages').append(s);mount(s);old.style.transformOrigin=`${x}px ${y}px`;
      old.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.7)'}],{...o,easing:IO});const a=s.animate([{opacity:0,transform:'scale(.92)'},{opacity:1,transform:'none'}],{...o,easing:OUT});
      await Promise.all([fly,done(a,460)]);if(me!==tok)return;old.remove();s.getAnimations().forEach(q=>q.cancel());wires(s)}}
  if(me!==tok)return;busy=false;if(!goal){run=!$('optd').open;last=performance.now();$('stages').querySelector('h1').focus({preventScroll:true})}}
setInterval(()=>{if(run){const n=performance.now();ms+=n-last;last=n;$('clock').textContent=clockOf(ms)}},100);
let cid=0;function confetti(){const c=$('fx'),x=c.getContext('2d'),W=c.width=app.clientWidth,H=c.height=app.clientHeight,id=++cid,t0=performance.now(),col=['#fff','#ffd23c','#f2641f'];
  const L=Array.from({length:110},(_,i)=>({x:Math.random()*W,y:-Math.random()*H*.7-10,v:2.4+Math.random()*3.4,s:6+Math.random()*7,r:Math.random()*6,w:Math.random()*6,c:col[i%3]}));
  (function f(t){x.clearRect(0,0,W,H);if(id!==cid||t-t0>5200)return;for(const p of L){p.y+=p.v;p.w+=.06;p.r+=.05;x.save();x.translate(p.x+Math.sin(p.w)*18,p.y);x.rotate(p.r);x.scale(1,Math.cos(p.w));x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);x.restore()}requestAnimationFrame(f)})(t0)}
const cover=on=>[$('stages'),$('dock'),app.querySelector('header')].forEach(e=>e.inert=on);
const netPath=(w,h)=>{let d='';for(let i=-8;i<=w/50+8;i++)d+=`M${i*50} 0L${i*50+h/2} ${h}M${i*50+h/2} 0L${i*50} ${h}`;return d};
const url=h=>location.href.split('#')[0]+'#'+h;
async function share(b,text,link){const o=b.dataset.l||(b.dataset.l=b.textContent);if(matchMedia('(pointer:coarse)').matches&&navigator.share){try{await navigator.share({text,url:link});return}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text+'\n'+link);b.textContent='Link copied'}catch{$('lnk').value=text+'\n'+link;$('linkd').showModal();$('lnk').select()}setTimeout(()=>b.textContent=o,1800)}
const secs=()=>Math.floor(ms/1000);
function verdict(n,gave){if(gave)return`One of the shortest routes from ${sn(A)} to ${sn(B)} takes ${ps(par)}.`;
  const base=n<=par?`${sn(A)} to ${sn(B)} by the shortest route.`:`You reached ${sn(B)}${tips.length?` with ${tips.length===1?'a hint':tips.length+' hints'}`:''}. The shortest route takes ${ps(par)}.`;if(!rival)return base;
  const[p,t]=rival,c=n-p||secs()-t;return(c<0?'You beat your friend':c>0?'Your friend stays ahead':'You tied with your friend')+`, who needed ${ps(p)} and ${clockOf(t*1000)}.`}
// The route without names: one square per pass (green = closer to the target, white = a detour), a bulb per hint, the ball for the goal
function trail(){const d=reach(B).d,o=tips.filter(k=>!path.includes(k)).map(()=>'💡'),t=new Set(tips);path.forEach((k,i)=>{if(i)o.push(k===B?'⚽':d[k]<d[path[i-1]]?'🟩':'⬜');if(t.delete(k))o.push('💡')});return o.length>24?o.slice(0,22).join('')+'…⚽':o.join('')}
function win(gave){phase='win';run=false;busy=false;cover(true);const n=used(),w=$('win'),best=gave||n>par?route(A,B):null,day=mode==='daily'||mode==='archive'||mode==='replay';
  if(mode==='daily'||mode==='archive'){if(!DB.d[num])DB.d[num]=[n,Math.round(ms),mode==='daily'&&num===dayNo()?1:0,gave?1:0];if(DB.cur&&DB.cur.n===num)DB.cur=null;save()}
  w.innerHTML=`<svg id="net" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${netPath(1200,800)}"/></svg><div class="in"><div class="tx"><h1 tabindex="-1" class="${gave?'ft':''}">${gave?'Full time':'Goal!'}</h1><p class="ld">${esc(verdict(n,gave))}</p>${gave?'':`<div class="st"><div><b>${n}</b>${n===1?'pass':'passes'}</div><div><b>${par}</b>par</div><div><b>${clockOf(ms)}</b>time</div></div>`}${gave?'':`<div class="rt">${path.map(k=>node(k,0)).join('')}</div>`}${best?`${gave?'':'<h2>A shortest route</h2>'}<div class="rt">${best.map(k=>node(k,0)).join('')}</div>`:''}<div class="bt"><button class="cta" id="dare">${day&&!gave?'Share result':'Challenge a friend'}</button><button class="alt" id="wa">${mode==='practice'?'New pair':'Play again'}</button><button class="alt" id="wh">Home</button></div></div><div class="ph">${im(B,nm(B),1)}</div></div>`;
  w.hidden=false;w.scrollTop=0;
  $('dare').onclick=e=>{const head=day?`One-Two #${num}`:`One-Two: ${nm(A)} to ${nm(B)}`;share(e.currentTarget,gave?`${head}\nThis one beat me. Can you solve it?`:`${head}\n${trail()}\n${ps(n)} (par ${par}), ${clockOf(ms)}. Can you beat it?`,url((day?`d/${num}`:`c/${A}-${B}`)+(gave?'':`-${n}-${secs()}`)))};
  $('wa').onclick=()=>{if(mode==='practice'){deal();play(...pair,'practice')}else{if(mode==='daily'||mode==='archive')mode='replay';kick(false)}};$('wh').onclick=leave;
  w.querySelector('h1').focus({preventScroll:true});if(RM.matches)return;
  const q=s=>w.querySelector(s),[x,y]=ctr(rel($('tpic')));
  w.animate([{clipPath:`circle(0 at ${x}px ${y}px)`},{clipPath:`circle(150% at ${x}px ${y}px)`}],{duration:760,easing:IO});
  if(!gave)q('#net').animate([{transform:'none'},{transform:'scale(1.12) skewX(3deg)',offset:.25},{transform:'scale(.98) skewX(-1.5deg)',offset:.5},{transform:'none'}],{duration:1100,delay:420,easing:'ease-out'});
  q('.ph').animate([{transform:'scale(.8)',opacity:0},{transform:'none',opacity:1}],{duration:600,delay:340,easing:OUT,fill:'backwards'});
  w.querySelectorAll('.st div,.rt .nd,.bt').forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:420,delay:560+Math.min(i,14)*50,easing:OUT,fill:'backwards'}));
  if(!gave)setTimeout(()=>phase==='win'&&confetti(),500)}
// Kick off: optional reveal, then the board. from = a saved game to pick up again
async function kick(intro,from){loadAlso();const t=++tok;cid++;path=from?[...from.path]:[A];tips=from?[...from.tips||[]]:intro===0?tips:[];ms=from?from.ms:intro===0?ms:0;busy=false;run=false;$('clock').textContent=clockOf(ms);$('win').hidden=true;$('cnt').textContent='';app.querySelectorAll('.clone').forEach(e=>e.remove());app.hidden=false;home.inert=true;phase='play';show();const I=$('intro');
  if(intro){cover(true);I.hidden=false;I.classList.add('hid');$('ia').innerHTML=im(A,nm(A),1);$('ian').textContent=sn(A);$('ib').innerHTML=im(B,nm(B),1);$('ibn').textContent=sn(B);
    if(!RM.matches)app.animate([{clipPath:'circle(0 at 50% 60%)'},{clipPath:'circle(120% at 50% 60%)'}],{duration:620,easing:IO});
    await wait(mode==='daily'?1000:350);if(t!==tok)return;I.classList.remove('hid');
    if(!RM.matches){$('ib').firstElementChild.animate([{opacity:0},{opacity:1}],{duration:700,easing:OUT});$('ibn').animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:600,easing:OUT})}
    await wait(900);for(const n of[3,2,1]){if(t!==tok)return;$('cnt').textContent=n;RM.matches||$('cnt').animate([{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'scale(1)',offset:.35},{opacity:1,transform:'scale(.97)'}],{duration:520,easing:OUT});await wait(540)}
    if(t!==tok)return;$('cnt').textContent='';if(!RM.matches){const a=I.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(1.06)'}],{duration:380,easing:IO,fill:'forwards'});await done(a,380);a.cancel()}if(t!==tok)return}
  I.hidden=true;cover(false);run=true;last=performance.now();$('stages').querySelector('h1').focus({preventScroll:true})}
function play(a,b,m,o={}){if(!DB.seen){$('helpd').showModal();$('hgo').onclick=()=>{DB.seen=1;save();$('helpd').close();play(a,b,m,o)};return}
  A=a;B=b;mode=m;num=o.n||0;rival=o.rival||null;par=reach(a).d[b];const h=num?`d/${num}`:`c/${a}-${b}`;if(!history.state?.g)history.pushState({g:1},'','#'+h);else history.replaceState({g:1},'','#'+h);
  const c=DB.cur;if(m==='daily'&&c&&c.n===num&&c.path[0]===a&&(c.path.length>1||c.tips?.length))kick(false,c);else kick(true)}
function daily(n=dayNo(),riv){const[a,b]=puz(n),t=n===dayNo();play(a,b,DB.d[n]?'replay':t?'daily':'archive',{n,rival:riv})}
function goHome(){keep();tok++;cid++;run=false;busy=false;phase='home';home.inert=false;app.hidden=true;today();arch()}
const leave=()=>{if(history.state?.g)history.back();else goHome()};
addEventListener('popstate',()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());if(phase!=='home')goHome();link()});
addEventListener('pagehide',keep);document.addEventListener('visibilitychange',()=>document.hidden&&keep());
app.onclick=e=>{const b=e.target.closest('[data-k]');if(b)go(b.dataset.k,b)};
$('hm').onclick=leave;
// Opening a dialog during a game stops the clock
const pause=d=>{run=false;d.showModal()};
document.querySelectorAll('dialog').forEach(d=>{d.onclick=e=>{if(e.target===d||e.target.closest('.x'))d.close()};d.addEventListener('close',()=>{if(phase==='play'&&!run&&!busy&&$('intro').hidden&&!app.hidden){run=true;last=performance.now()}})});
$('opt').onclick=()=>pause($('optd'));
$('hint').onclick=()=>{if(busy||!run)return;if(DB.tip)tip();else pause($('tipd'))};$('tipgo').onclick=()=>{DB.tip=1;save();$('tipd').close();tip()};
$('again').onclick=()=>{$('optd').close();kick(mode==='daily'?0:false)};
$('quit').onclick=()=>{$('optd').close();run=false;win(true)};$('exit').onclick=()=>{$('optd').close();leave()};
$('tgt').onclick=()=>{$('peekt').textContent=`${nm(B)}’s squads`;$('peekl').innerHTML=groups(B).map(g=>`<div>${crest(g.c)}<span><strong>${g.c.n}</strong><br>${g.s.map(yr).join(', ')}</span></div>`).join('');$('peek').showModal()};

/* ───── home ───── */
function today(){const n=dayNo(),[a,b]=puz(n),r=DB.d[n],L=[...document.querySelectorAll('[data-daily]')],going=DB.cur&&DB.cur.n===n&&(DB.cur.path.length>1||DB.cur.tips?.length>0);
  $('tdate').textContent='Today, '+new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'});$('tsp').innerHTML=im(a);$('tsn').textContent=nm(a);
  $('tq').className=r?'pic':'q';$('tq').innerHTML=r?im(b):'?';$('tname').textContent=r?nm(b):'Mystery player';
  $('tpar').textContent=r&&!r[3]?r[0]:reach(a).d[b];$('tparl').textContent=r&&!r[3]?(r[0]===1?'pass':'passes')+', '+clockOf(r[1]):'par';
  $('tbtn').textContent=r?'Play again':going?'Continue':'Play today’s puzzle';
  const[s]=streak();$('streak').textContent=s?`Your streak: ${s} ${s===1?'day':'days'}. ${r?'Come back tomorrow to keep it going.':'Play today to keep it going.'}`:'Catch up here. Only the puzzle of the day counts towards your streak.'}
let day0=dayNo();const tick=()=>{const s=Math.floor((DAY-Date.now()%DAY)/1000),z=n=>String(n).padStart(2,'0');$('tnext').textContent=`Next in ${z(Math.floor(s/3600))}:${z(Math.floor(s/60)%60)}:${z(s%60)}`;if(dayNo()!==day0&&phase==='home'){day0=dayNo();today();arch()}};tick();setInterval(tick,1000);
function stats(){const L=Object.values(DB.d),w=L.filter(r=>!r[3]),[c,b]=streak(),o=[0,0,0,0];Object.entries(DB.d).forEach(([n,r])=>{if(r[3])return;const[a,z]=puz(+n);o[Math.min(3,Math.max(0,Math.ceil((r[0]-reach(a).d[z])/2)))]++});const M=Math.max(1,...o);
  $('stn').innerHTML=[[L.length,'played'],[L.length?Math.round(w.length/L.length*100)+'%':'0%','solved'],[c,'streak'],[b,'best streak']].map(([v,t])=>`<div><b>${v}</b>${t}</div>`).join('');
  $('stb').innerHTML=['At par','1 or 2 over','3 or 4 over','5 or more'].map((t,i)=>`<li><span>${t}</span><i style="width:${o[i]/M*100}%"></i><b>${o[i]}</b></li>`).join('');$('statd').showModal()}
// Stadium: pitch drawn in perspective, players stand on it
let spots=[],W=0,H=0;
function stadium(){const sv=$('field');W=sv.clientWidth;H=sv.clientHeight;const m=W<=820,hy=Math.max(m?Math.min(290,H*.36):Math.min(330,H*.4),document.querySelector('.hero .tx').offsetHeight+62),Bt=H+40,far=.42,v=(hy-far*Bt)/(1-far),cx=W/2,U=Math.max(W/105*1.2,9),dp=69*far/(1-far);
  const pr=(x,z)=>{const s=dp/(dp+z);return[(cx+(x-52.5)*U*s).toFixed(1),(v+(Bt-v)*s).toFixed(1)]},poly=a=>'M'+a.map(p=>pr(...p)).join('L');
  let str='',dots='',rnd=7;const R=()=>(rnd=rnd*16807%2147483647)/2147483647;
  for(let i=-14;i<28;i++)str+=`<path d="${poly([[i*7.5,-4],[i*7.5+7.6,-4],[i*7.5+7.6,72],[i*7.5,72]])}Z" fill="${i%2?'#2b7a45':'#256c3c'}"/>`;
  for(let r=0;r<9;r++)for(let c=0;c<16;c++)dots+=`<circle cx="${(c*15+(r%2)*7.5+R()*3).toFixed(1)}" cy="${r*17+8}" r="4.600" fill="${['#1d5232','#1a4b2d','#235c39','#1d5232','#2a6741','#1a4b2d'][Math.floor(R()*6)]}"/>`;
  const circ=Array.from({length:49},(_,i)=>[52.5+9.15*Math.cos(i*Math.PI/24),34+9.15*Math.sin(i*Math.PI/24)]);
  const ln=[[[0,0],[105,0],[105,68],[0,68],[0,0]],[[52.5,0],[52.5,68]],circ,[[0,13.8],[16.5,13.8],[16.5,54.2],[0,54.2]],[[105,13.8],[88.5,13.8],[88.5,54.2],[105,54.2]],[[0,24.8],[5.5,24.8],[5.5,43.2],[0,43.2]],[[105,24.8],[99.5,24.8],[99.5,43.2],[105,43.2]]].map(poly).join('');
  const by=+pr(0,72)[1];let ads='';for(let x=-60,i=0;x<W;x+=210,i++)ads+=`<rect x="${x}" y="${by-28}" width="209" height="28" fill="${i%3===1?'#f2641f':'#fff'}"/><text x="${x+105}" y="${by-8}" text-anchor="middle" font-size="19" font-weight="700" fill="${i%3===1?'#1c0a02':'#14301e'}">One-Two</text>`;
  sv.setAttribute('viewBox',`0 0 ${W} ${H}`);
  sv.innerHTML=`<defs><pattern id="crowd" width="240" height="153" patternUnits="userSpaceOnUse">${dots}</pattern><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#143f26" stop-opacity=".85"/><stop offset="1" stop-color="#143f26" stop-opacity=".25"/></linearGradient></defs><rect width="${W}" height="${by}" fill="url(#crowd)"/><rect width="${W}" height="${by}" fill="url(#shade)"/>${str}${ads}<path d="${ln}" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="3" stroke-linejoin="round"/><path id="pl" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11" opacity="0"/>`;
  const T=OT.stars,low=!m&&H<770,L=low?[[0,-1,.5],[1,-.7,.05],[2,-.46,.8],[5,-.22,.05],[6,.02,.8],[7,.26,.05],[10,.5,.8],[8,.74,.05],[9,.99,.5]]:m&&H<780?[[0,-.88,.75],[8,0,.75],[9,.88,.75],[2,-.56,.05],[5,.04,.05],[10,.64,.05]]:m?[[0,-.84,.34],[2,-.4,.66],[5,-.42,.1],[7,.12,.36],[9,.8,.36],[8,.5,.06],[10,.42,.72]]
    :[[0,-1,.44],[1,-.6,.05],[2,-.72,.5],[3,-.5,.86],[4,-.38,.32],[5,-.14,.09],[6,-.2,.74],[7,.13,.42],[8,.44,.1],[9,.68,.4],[10,.52,.78]];
  const top=hy+(m?62:78),bot=H-(m?250:158);
  spots=L.filter(([i])=>P[T[i]]).map(([i,fx,z])=>{const n=T[i],s=1/(1+z*.85),y=top+(bot-top)*(s-.54)/.46,d=(m?64:low?78:88)*(.5+.5*s);return{n,x:cx+fx*(m?W*.47:Math.min(W*.46,640))*(.66+.34*s),y,d}}).sort((a,b)=>a.y-b.y);
  $('toks').innerHTML=spots.map(p=>`<div class="tok" style="transform:translate(${p.x}px,${p.y}px) translate(-50%,-100%);font-size:${Math.max(13,p.d*.18).toFixed(1)}px"><span class="pic" style="width:${p.d}px;height:${p.d}px">${im(p.n)}</span><span>${esc(sn(p.n))}</span></div>`).join('')+'<div id="hlab"></div><svg id="hball"><use href="#bl"/></svg>';
  spots.forEach((p,i)=>p.e=$('toks').children[i]);at=spots.find(p=>p.n===T[5])||spots[0];put(at)}
const foot=p=>[p.x+p.d*.42,p.y-26];let at,prev,vis=true;
const put=p=>{const[x,y]=foot(p);$('hball').style.transform=`translate(${x-12}px,${y-12}px)`;spots.forEach(q=>q.e.classList.toggle('on',q===p))};
// The ball only travels between players who really shared a squad
async function passing(){for(;;){await wait(1500);if(phase!=='home'||!vis||document.hidden||RM.matches)continue;const a=at,me=spots;
  const o=spots.filter(p=>p!==a&&p!==prev).map(p=>[p,P[a.n].s.filter(k=>P[p.n].s.includes(k))]).filter(x=>x[1].length);if(!o.length){prev=null;continue}
  const[b,ks]=o[Math.floor(Math.random()*o.length)],k=ks[Math.floor(Math.random()*ks.length)],[x,y]=foot(a),[X,Y]=foot(b),ds=Math.hypot(X-x,Y-y),h=Math.min(90,ds*.24),dur=560+ds*.7;
  const l=$('pl'),lab=$('hlab');l.setAttribute('d',`M${x} ${y}L${X} ${Y}`);l.animate([{opacity:0},{opacity:.9,offset:.2},{opacity:.9,offset:.8},{opacity:0}],{duration:dur+1300});
  lab.textContent=sq(k);const lw=lab.offsetWidth/2,lx=Math.min(W-lw-10,Math.max(lw+10,(x+X)/2)),ly=(y+Y)/2-h-34;lab.animate([{opacity:0,transform:`translate(${lx}px,${ly+8}px) translate(-50%,0)`},{opacity:1,transform:`translate(${lx}px,${ly}px) translate(-50%,0)`,offset:.14},{opacity:1,transform:`translate(${lx}px,${ly}px) translate(-50%,0)`,offset:.86},{opacity:0,transform:`translate(${lx}px,${ly}px) translate(-50%,0)`}],{duration:dur+1300,easing:'ease-out'});
  const K=[];for(let i=0;i<=12;i++){const t=i/12;K.push({transform:`translate(${x+(X-x)*t-12}px,${y+(Y-y)*t-12-4*h*t*(1-t)}px) rotate(${t*(X>x?540:-540)}deg)`})}
  await done($('hball').animate(K,{duration:dur,easing:'cubic-bezier(.3,.1,.5,1)'}),dur);if(me!==spots)continue;prev=a;at=b;put(b)}}
// How to play
const DT=['You start on a player and see every squad they played in.','Open a squad to see everyone who was in it.','Pick a teammate to open up new squads.','A new club, a new set of teammates.','Target reached in 4 passes.'];
$('demo').innerHTML=OT.demo.map((k,i)=>`<li><div class="d">${isS(k)?crest(cl(k)):pic(k)}</div><strong>${esc(isS(k)?sq(k):nm(k))}</strong><p>${DT[i]}</p></li>`).join('')+'<svg id="dball" aria-hidden="true"><use href="#bl"/></svg>';
let dv=false;const dl=[...$('demo').querySelectorAll('li')];
const dp=i=>{const o=$('demo').getBoundingClientRect(),r=dl[i].querySelector('.d').getBoundingClientRect();return[r.left-o.left+r.width*.84-17,r.top-o.top+r.height*.84-17]};
const dset=i=>{const[x,y]=dp(i);$('dball').style.transform=`translate(${x}px,${y}px)`;dl.forEach((e,j)=>e.classList.toggle('on',j===i))};
async function demo(){let i=0;for(;;){await wait(i===4?2600:1500);if(!dv||phase!=='home'||RM.matches)continue;const j=(i+1)%5,a=dp(i),b=dp(j);
  await done($('dball').animate([{transform:`translate(${a[0]}px,${a[1]}px) rotate(0)`},{transform:`translate(${b[0]}px,${b[1]}px) rotate(${j?540:-900}deg)`}],{duration:620,easing:IO}),620);i=j;dset(i)}}
// Practice: easy = famous pair with many routes, medium = few routes, hard = longer par or almost no routes
const RANK=Object.keys(P).sort((a,b)=>P[b].f-P[a].f),LV=[{t:200,ok:(d,w)=>d===4&&w>=OT.lv[0]},{t:450,ok:(d,w)=>d===4&&w<=OT.lv[1]&&w>1},{t:700,ok:d=>d>=6}];
let lv=0,pair;const pick=a=>a[Math.floor(Math.random()*a.length)];
function deal(l=lv){lv=l;let F=RANK.slice(0,LV[l].t);const G=F.filter(k=>P[k].ph===1);if(G.length>40)F=G;let a,o,R,i=0;do{a=pick(F);R=reach(a);o=F.filter(n=>n!==a&&LV[l].ok(R.d[n],R.w[n]))}while(!o.length&&i++<60);if(!o.length)o=F.filter(n=>R.d[n]>=4);pair=[a,pick(o)];
  document.querySelectorAll('[data-lv]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.lv===l));
  const f=n=>`<div>${pic(n).replace('src="t/','src="p/')}<strong>${esc(nm(n))}</strong></div>`;$('duo').innerHTML=f(pair[0])+`<div class="mid"><i></i>Par ${R.d[pair[1]]}</div>`+f(pair[1]);
  if(!RM.matches)$('duo').querySelectorAll('.pic').forEach((e,i)=>e.animate([{opacity:0,transform:`translateX(${i?60:-60}px) scale(.86)`},{opacity:1,transform:'none'}],{duration:460,easing:OUT}))}
document.querySelector('.sg3').onclick=e=>{const b=e.target.closest('button');if(b)deal(+b.dataset.lv)};$('pnew').onclick=()=>deal();$('pplay').onclick=()=>play(...pair,'practice');
// Challenge: two searchable player fields
const duel={fa:OT.duel[0],fb:OT.duel[1]};
function combo(id){const f=$(id),l=$(id+'l');let hit=[],i=-1;const sub=k=>[...new Set(P[k].s.map(x=>cl(x).n))].slice(0,3).join(', ');
  const paint=()=>{l.innerHTML=hit.map((k,j)=>`<li role="option" id="${id}o${j}" data-j="${j}" aria-selected="${j===i}">${pic(k)}<span><strong>${esc(nm(k))}</strong><small>${esc(sub(k))}</small></span></li>`).join('')||'<li class="no">No player by that name.</li>';l.hidden=false;f.setAttribute('aria-expanded',true);i>=0?f.setAttribute('aria-activedescendant',id+'o'+i):f.removeAttribute('aria-activedescendant')};
  const shut=()=>{l.hidden=true;f.setAttribute('aria-expanded',false);f.removeAttribute('aria-activedescendant');f.value=nm(duel[id])},take=j=>{if(hit[j]){duel[id]=hit[j];fr()}shut()};
  f.value=nm(duel[id]);f.onfocus=()=>f.select();
  f.oninput=()=>{const q=fold(f.value.trim());if(!q){l.hidden=true;return}const st=[],mid=[];for(const k of RANK){const w=P[k].q;if(w.startsWith(q)||w.includes(' '+q))st.push(k);else if(w.includes(q))mid.push(k);if(st.length>7)break}hit=st.concat(mid).slice(0,7);i=hit.length?0:-1;paint()};
  f.onkeydown=e=>{if(l.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();i=(i+(e.key==='ArrowDown'?1:-1)+hit.length)%hit.length;paint()}else if(e.key==='Enter'){e.preventDefault();take(i)}else if(e.key==='Escape')shut()};
  f.onblur=()=>setTimeout(shut,120);l.onpointerdown=e=>{const x=e.target.closest('[data-j]');e.preventDefault();if(x){take(+x.dataset.j);f.blur()}}}
function fr(){const a=duel.fa,b=duel.fb,same=a===b,d=same?0:reach(a).d[b];$('fc').innerHTML=same?'<p>Pick two different players.</p>':!d?'<p>No route joins these two players.</p>':`${pic(a)}<div class="dots"></div><div class="par"><b>${d}</b>par</div><div class="dots"></div>${pic(b)}`;$('fcopy').disabled=$('ftry').disabled=!d}
combo('fa');combo('fb');$('ff').onsubmit=e=>e.preventDefault();$('ftry').onclick=()=>play(duel.fa,duel.fb,'friend');
$('fcopy').onclick=e=>share(e.currentTarget,`One-Two challenge: get from ${nm(duel.fa)} to ${nm(duel.fb)} in the fewest passes.`,url(`c/${duel.fa}-${duel.fb}`));
// Archive
let many=8;
function arch(){const n=dayNo()-1,L=[];for(let i=n;i>Math.max(0,n-many);i--)L.push(i);
  $('arc').innerHTML=L.map(i=>{const[a,b]=puz(i),r=DB.d[i];return`<li><button data-ar="${i}"><span class="two">${pic(a)}${pic(b)}</span><span><strong>${esc(sn(a))} to ${esc(sn(b))}</strong><small>${new Date(START+(i-1)*DAY).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})}</small></span><span class="go ${r&&!r[3]?'ok':''}">${r?r[3]?'Retry':ps(r[0]):'Play'}</span></button></li>`}).join('');$('more').hidden=n<=many}
$('more').onclick=()=>{many+=16;arch()};
$('gnet').innerHTML=`<path d="${netPath(1200,520)}"/>`;
let CR;async function credits(){$('src').showModal();if(!CR){$('srcl').textContent='Loading…';try{CR=await(await fetch('credits.json')).json()}catch{$('srcl').textContent='The photo list could not be loaded.';return}}
  const f=()=>{const q=fold($('srcq').value.trim()),L=RANK.filter(k=>CR[k]&&(!q||P[k].q.includes(q)));$('srcl').innerHTML=L.slice(0,60).map(k=>{const[by,l,file=WM?.[k]?.slice(3).replace(/\|\d$/,'')||'']=CR[k];return`<p>${esc(nm(k))}: ${esc(by||'Unknown author')}, ${esc(l)}, <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}" target="_blank" rel="noopener">source</a></p>`}).join('')+(L.length>60?`<p>${L.length-60} more. Search for a player to find theirs.</p>`:'')};$('srcq').oninput=f;f()}
home.onclick=e=>{const q=s=>e.target.closest(s),t=q('[data-to]'),r=q('[data-ar]');if(q('[data-daily]'))daily();else if(t)$(t.dataset.to).scrollIntoView();else if(r)daily(+r.dataset.ar);else if(q('[data-stats]'))stats();else if(q('[data-src]'))credits()};
// Links: #d/12 is puzzle 12, #c/<start>-<target> a challenge; -<passes>-<seconds> is the sender's result
function link(){const m=location.hash.match(/^#(d|c)\/(.+)$/);if(!m||phase!=='home')return;const x=m[2].split('-');let a,b,n=0,r;
  if(m[1]==='d'){n=+x[0];r=x.slice(1);if(!(n>=1&&n<=dayNo()))return;[a,b]=puz(n)}else{[a,b]=x;r=x.slice(2);if(!P[a]||!P[b]||a===b||!reach(a).d[b])return}
  const riv=r.length===2&&+r[0]>0&&+r[1]>=0?[+r[0],+r[1]]:null,go=()=>{history.replaceState(null,'',location.href.split('#')[0]);$('chd').close();n?daily(n,riv):play(a,b,'friend',{rival:riv})};
  $('cht').textContent=n?(n===dayNo()?'Today’s puzzle':`Puzzle ${n}`):'You’ve been challenged';$('chp').innerHTML=`<span>${pic(a)}<strong>${esc(nm(a))}</strong></span><div class="dots"></div><span>${n===dayNo()&&!DB.d[n]?'<span class="q">?</span><strong>Mystery player</strong>':pic(b)+`<strong>${esc(nm(b))}</strong>`}</span>`;
  $('chr').textContent=riv?`Your friend did it in ${ps(riv[0])} and ${clockOf(riv[1]*1000)}.`:`Par is ${reach(a).d[b]}. Fewest passes wins.`;$('chgo').onclick=go;$('chd').showModal()}
$('chd').addEventListener('close',()=>{if(phase==='home'&&location.hash)history.replaceState(null,'',location.href.split('#')[0])});
let shot=false;function score(){const g=$('goal').getBoundingClientRect(),x=g.width*(narrow()?.8:.74),y=g.height*(narrow()?.72:.3);$('fball').style.opacity=1;$('fball').style.transform=`translate(${x}px,${y}px) scale(1.5)`;if(RM.matches||shot)return;shot=true;
  $('fball').animate([{transform:`translate(${g.width*.12}px,${g.height*1.1}px) scale(3)`},{transform:`translate(${x}px,${y}px) scale(1.5) rotate(720deg)`}],{duration:900,easing:OUT});
  $('gnet').animate([{transform:'none'},{transform:'scale(1.05) translateY(-14px)',offset:.3},{transform:'scale(.99)',offset:.6},{transform:'none'}],{duration:900,delay:420,easing:'ease-out'})}
const io=new IntersectionObserver(L=>L.forEach(e=>{if(e.target.id==='demo')dv=e.isIntersecting;else if(e.target.id==='goal')e.isIntersecting&&score();else vis=e.isIntersecting}),{threshold:.35});
[$('demo'),$('goal'),document.querySelector('.hero')].forEach(e=>io.observe(e));
let rz,lw=0;const re=()=>{stadium();dset(Math.max(0,dl.findIndex(e=>e.classList.contains('on'))));if(phase==='play'&&!busy&&$('intro').hidden)show()};
new ResizeObserver(()=>{if(innerWidth===lw&&innerWidth<820)return;lw=innerWidth;clearTimeout(rz);rz=setTimeout(re,120)}).observe(document.body);
$('cnts').textContent=`${Object.keys(P).length.toLocaleString('en')} players, ${Object.keys(S).length.toLocaleString('en')} squads and ${C.length} clubs since 1990.`;
today();arch();deal(0);fr();stadium();dset(0);passing();demo();link();document.fonts.ready.then(()=>re());
}
