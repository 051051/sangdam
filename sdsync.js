// 휴대폰 어플: 암호로 잠긴 data.enc를 받아 프로필을 적용하고 고객 현황을 보관 (PC 프로그램에서는 작동 안 함)
(function(){if(window.nohuApp)return;var K='sd_sync_pass',D='sd_sync_data';
function b64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0);});}
async function dec(txt,pass){var o=JSON.parse(txt);var km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
 var key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(o.salt),iterations:o.iter,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt']);
 var pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:b64(o.iv)},key,b64(o.ct));return JSON.parse(new TextDecoder().decode(pt));}
function apply(b){var ch=false;function set(k,v){if(v==null||v==='')return;if(localStorage.getItem(k)!==v){localStorage.setItem(k,v);ch=true;}}
 set('sd_profile',b.profile);set('advPhoto',b.photo);set('advPhone',b.phone);set('sd_footer',b.footer);if(ch)localStorage.setItem('sd_profile_at',new Date().toISOString());return ch;}
async function pull(pass){pass=pass||localStorage.getItem(K);if(!pass)return {ok:false,why:'nopass'};
 var r;try{r=await fetch('data.enc?t='+Date.now(),{cache:'no-store'});}catch(e){return {ok:false,why:'offline'};}
 if(!r.ok)return {ok:false,why:r.status===404?'nodata':'net'};
 var b;try{b=await dec(await r.text(),pass);}catch(e){return {ok:false,why:'badpass'};}
 var ch=apply(b);try{localStorage.setItem(K,pass);localStorage.setItem(D,JSON.stringify(b));localStorage.setItem('sd_sync_at',new Date().toISOString());}catch(e){}
 return {ok:true,changed:ch,data:b};}
window.sdSync={pull:pull,data:function(){try{return JSON.parse(localStorage.getItem(D)||'null');}catch(e){return null;}},
 off:function(){[K,D,'sd_sync_at','sd_profile','advPhoto','advPhone','sd_footer','sd_profile_at'].forEach(function(k){localStorage.removeItem(k);});},has:function(){return !!localStorage.getItem(K);}};
if(localStorage.getItem(K)&&!/clients\.html/.test(location.pathname))pull().then(function(r){if(r.ok&&r.changed&&!sessionStorage.getItem('sd_rl')){sessionStorage.setItem('sd_rl','1');location.reload();}});
})();

/* 📋 상담일지: 휴대폰 ↔ 컴퓨터를 똑같이 맞춤 (주민번호·진료사항·손글씨 포함, 삭제도).
 * 휴대폰→컴퓨터는 컴퓨터만 여는 열쇠로, 컴퓨터→휴대폰은 이 휴대폰만 가진 열쇠로 잠금. 휴대폰 암호만으로는 열리지 않음 */
(function(){if(window.nohuApp||!/^https?:/.test(location.protocol)||window.top!==window||!(window.crypto&&crypto.subtle))return;
var SB=crypto.subtle,RND=function(a){return crypto.getRandomValues(a);};
var te=new TextEncoder(),td=new TextDecoder(),EC={name:'ECDH',namedCurve:'P-256'};
function b6(u){u=new Uint8Array(u);var s='';for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s);}function u8(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0);});}
async function aes(raw){return SB.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);}
async function seal(raw,bytes){var iv=RND(new Uint8Array(12));return {iv:b6(iv),ct:b6(await SB.encrypt({name:'AES-GCM',iv:iv},await aes(raw),bytes))};}
async function unseal(raw,o){return new Uint8Array(await SB.decrypt({name:'AES-GCM',iv:u8(o.iv)},await aes(raw),u8(o.ct)));}
async function ecKey(prv,pub){var bits=await SB.deriveBits({name:'ECDH',public:await SB.importKey('jwk',{kty:'EC',crv:'P-256',x:pub.x,y:pub.y},EC,false,[])},prv,256);return new Uint8Array(await SB.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te.encode('sangdam-journal')},await SB.importKey('raw',bits,'HKDF',false,['deriveBits']),256));}
var S='sd_jr_sent',busy=null,again=false,tried=false;
function rd(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}function wr(k,v){localStorage.setItem(k,JSON.stringify(v));}
function say(t){var e=document.getElementById('sdJnT');if(!e){e=document.createElement('div');e.id='sdJnT';e.setAttribute('role','status');e.style.cssText='position:fixed;left:16px;right:16px;bottom:24px;z-index:9500;background:#e7ecf3;color:#0b111c;padding:13px 16px;border-radius:12px;font-size:16px;font-weight:700;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.4)';document.body.appendChild(e);}e.textContent=t;clearTimeout(e._t);e._t=setTimeout(function(){e.remove();},5000);}
function refresh(){return new Promise(function(ok){var f=document.createElement('iframe');f.src='crm/index.html#db';f.title='연동';f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;width:1px;height:1px;left:-9px;top:-9px;border:0;opacity:0;pointer-events:none';document.body.appendChild(f);setTimeout(function(){f.remove();ok();},8000);});}
function dk(){var d=rd('sd_jr_dk',null);if(!d){d={id:'p'+b6(RND(new Uint8Array(9))).replace(/\W/g,'').slice(0,10),k:b6(RND(new Uint8Array(32)))};wr('sd_jr_dk',d);}return d;}
function api(G,m,f,body){return fetch('https://api.github.com/repos/'+G.repo+'/contents/'+G.path+f+(m==='GET'?'?ref=main&t='+Date.now():''),{method:m,cache:'no-store',headers:{Authorization:'Bearer '+G.token,'X-GitHub-Api-Version':'2022-11-28',Accept:m==='GET'?'application/vnd.github.raw+json':'application/vnd.github+json'},body:body?JSON.stringify(body):undefined});}
var ST='컴퓨터와 맞추는 중입니다…',KS=[['sd_journal',''],['sd_consent','c:']];
function st(t){ST=t;var e=document.getElementById('sdfMsg');if(e&&document.getElementById('sdfQ'))e.textContent=t;}window.sdJnState=function(){return ST;};
function hm(){var d=new Date();return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0');}
function box(k){var J=rd(k,null)||{};J.clients=J.clients||{};J.deleted=J.deleted||{};return J;}
async function run(tell){var c=rd('sdcrm_data',null);
 if(!c||!c.gh){st('아직 컴퓨터와 맞추지 않았습니다. 첫 화면의 「고객DB」를 열고 휴대폰 암호를 넣어 주세요.');if(tell)say('저장했습니다. 첫 화면의 「고객DB」를 한 번 열면 컴퓨터와 맞춥니다');return;}
 if(!c.pk&&!tried){tried=true;await refresh();c=rd('sdcrm_data',c);}
 var pk=c.pk||rd('sd_jr_pk',null);if(!pk){tried=false;st('컴퓨터의 새 버전을 기다리는 중입니다. 컴퓨터에서 상담도구함을 켜 두고, 휴대폰에서 「고객DB」를 한 번 열어 주세요.');if(tell)say('저장했습니다. 컴퓨터가 새 버전으로 켜지면 보냅니다');return;}if(c.pk)wr('sd_jr_pk',c.pk);
 var D=dk(),sent=rd(S,{}),mark=function(at){return at+'|'+pk.id;},hello=true,ch=false,r=await api(c.gh,'GET','jn.enc');
 if(r.ok){var o=await r.json();if(o.k===pk.id&&o.w&&o.w[D.id]){hello=false;var B=JSON.parse(td.decode(await unseal(await unseal(u8(D.k),o.w[D.id]),o)));
   KS.forEach(function(K){var b=K[1]?B.consent:B,P=K[1],J=box(K[0]),c1=false;if(!b)return;
    Object.keys(b.deleted||{}).forEach(function(i){var t=String(b.deleted[i]);if(t>String(J.deleted[i]||'')){J.deleted[i]=t;c1=true;}if(t>=String(J.deleted[i]||''))sent[P+'D'+i]=mark(t);if(J.clients[i]&&String(J.clients[i].savedAt||'')<=t){delete J.clients[i];c1=true;}});
    Object.keys(b.clients||{}).forEach(function(i){var x=b.clients[i],a=String(x.savedAt||''),y=J.clients[i];if(J.deleted[i]&&String(J.deleted[i])>=a)return;if(!y||String(y.savedAt||'')<a){x.id=i;J.clients[i]=x;c1=true;y=x;}if(String(y.savedAt||'')===a)sent[P+i]=mark(a);});
    if(c1){wr(K[0],J);ch=true;}});}}
 else if(r.status!==404)throw new Error(r.status===401||r.status===403?'auth':'net');
 var lim=new Date(Date.now()-365*864e5).toISOString().slice(0,10),L=[],m={},del={},cdel={},nd=0;
 KS.forEach(function(K){var J=box(K[0]),P=K[1];Object.keys(J.clients).forEach(function(i){var x=J.clients[i],a=String(x&&x.savedAt||'');if(x&&String(x.name||'').trim()&&sent[P+i]!==mark(a)&&String(x.date||a).slice(0,10)>=lim){L.push([P,Object.assign({},x,{id:i})]);m[P+i]=mark(a);}});
  Object.keys(J.deleted).forEach(function(i){var t=String(J.deleted[i]);if(sent[P+'D'+i]!==mark(t)){(P?cdel:del)[i]=t;m[P+'D'+i]=mark(t);nd++;}});});
 var hk=rd('sd_jr_hi',{}),wait=hello;if(hello&&hk.k===pk.id&&Date.now()-hk.t<3e5)hello=false;
 if(hello||L.length||nd){var parts=[[]],sz=0;L.forEach(function(x){var n=JSON.stringify(x).length;if(sz&&sz+n>2e6){parts.push([]);sz=0;}parts[parts.length-1].push(x);sz+=n;});
  for(var p=0;p<parts.length;p++){var pick=function(q){return parts[p].filter(function(x){return x[0]===q;}).map(function(x){return x[1];});},ek=await SB.generateKey(EC,true,['deriveBits']),ep=await SB.exportKey('jwk',ek.publicKey),q=await seal(await ecKey(ek.privateKey,pk),te.encode(JSON.stringify({dk:D,list:pick(''),del:p?{}:del,consent:{list:pick('c:'),del:p?{}:cdel}})));q.v=2;q.k=pk.id;q.e={x:ep.x,y:ep.y};
   var w=await api(c.gh,'PUT','inbox/jr'+Date.now().toString(36)+b6(RND(new Uint8Array(6))).replace(/\W/g,'')+'.enc',{message:'휴대폰 상담일지 (암호화됨)',branch:'main',content:btoa(JSON.stringify(q))});if(!w.ok)throw new Error(w.status===401||w.status===403?'auth':'net');
   parts[p].forEach(function(x){sent[x[0]+x[1].id]=m[x[0]+x[1].id];});if(!p)Object.keys(m).forEach(function(k){if(/^(c:)?D/.test(k))sent[k]=m[k];});wr(S,sent);wr('sd_jr_hi',{k:pk.id,t:Date.now()});}
  if(tell)say('저장하고 컴퓨터로 보냈습니다');}
 else{wr(S,sent);if(tell)say('저장했습니다');}
 st(wait?'컴퓨터에 연결을 신청했습니다. 컴퓨터에서 상담도구함이 켜져 있으면 2~3분 안에 목록이 나타납니다.':'컴퓨터와 맞췄습니다 ('+hm()+')');
 if(ch){var q0=document.getElementById('sdfQ'),b0=document.querySelector('.sdf-tabs [data-t="list"]');if(q0&&!q0.value&&b0&&document.activeElement!==q0)b0.click();}}
window.sdJn=function(tell){if(busy){again=again||(tell?2:1);return busy;}busy=run(tell).catch(function(e){console.warn('상담일지 맞추기',e);var full=/quota/i.test(e&&e.name||''),au=e&&e.message==='auth';st(full?'휴대폰 저장 공간이 부족해 맞추지 못했습니다.':au?'연결 권한이 끝났습니다. 컴퓨터의 휴대폰 연동 설정을 확인해 주세요.':'지금은 인터넷에 연결되지 않아 맞추지 못했습니다. 연결되면 자동으로 다시 합니다.');if(tell)say(full?'휴대폰 저장 공간이 부족합니다':'저장했습니다. 인터넷이 연결되면 컴퓨터로 보냅니다');}).then(function(){busy=null;if(again){var t=again===2;again=false;return sdJn(t);}});return busy;};
function go(){if(document.visibilityState==='visible')sdJn(false);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,1500);});else setTimeout(go,1500);window.addEventListener('online',go);document.addEventListener('visibilitychange',go);setInterval(go,45000);
})();
