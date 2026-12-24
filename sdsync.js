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

/* 📋 휴대폰에서 쓴 상담일지 → 고객DB: 새로 쓰거나 고친 일지를 보낼 목록에 넣고, 고객 화면(crm)이 암호로 잠가 보냄. 병력·진료사항과 주민번호 뒷자리는 보내지 않음 */
(function(){if(window.nohuApp||!/^https?:/.test(location.protocol)||window.top!==window)return;var S='sd_jn_sent',J='sdcrm_jn';
function rd(k,d){try{return JSON.parse(localStorage.getItem(k))||d;}catch(e){return d;}}function dg(v){return String(v||'').replace(/\D/g,'');}
function say(t){var e=document.getElementById('sdJnT');if(!e){e=document.createElement('div');e.id='sdJnT';e.setAttribute('role','status');e.style.cssText='position:fixed;left:16px;right:16px;bottom:24px;z-index:9500;background:#e7ecf3;color:#0b111c;padding:13px 16px;border-radius:12px;font-size:16px;font-weight:700;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.4)';document.body.appendChild(e);}e.textContent=t;clearTimeout(e._t);e._t=setTimeout(function(){e.remove();},5000);}
function frame(){var f=document.getElementById('sdJnF');if(f)return;f=document.createElement('iframe');f.id='sdJnF';f.src='crm/index.html#db';f.title='고객DB로 보내기';f.setAttribute('aria-hidden','true');f.tabIndex=-1;f.style.cssText='position:fixed;width:1px;height:1px;left:-9px;top:-9px;border:0;opacity:0;pointer-events:none';document.body.appendChild(f);}
window.sdJn=function(tell){var m=rd('sd_journal',{}).clients||{},sent=rd(S,{}),out=rd(J,[]),ids=[],lim=new Date(Date.now()-365*864e5).toISOString().slice(0,10);
 Object.keys(m).forEach(function(i){var x=m[i],at=String(x&&x.savedAt||'');if(!x||!String(x.name||'').trim()||sent[i]===at||String(x.date||at).slice(0,10)<lim)return;
  var k=function(f,n){return x[f]&&String(x[f]).trim()?String(x[f]).trim().slice(0,n):x[f+'Ink']?'(손글씨 — 휴대폰 상담일지에서 확인)':'';},body=k('body',1000),nx=k('next',300),id=('j'+i+Date.parse(at||0).toString(36)).replace(/\W/g,'').slice(0,40),b=dg(x.idno).slice(0,7);
  out=out.filter(function(o){return !(o.j&&o.j.id===i);});
  out.push({id:id,t:'new',n:String(x.name).trim().slice(0,30),tel:String(x.tel||'').slice(0,20),d:String(x.date||at).slice(0,10),memo:['[상담일지] '+(body||'작성'),nx?'다음 할 일: '+nx:''].filter(Boolean).join('\n').slice(0,1000),j:{id:i,savedAt:at,name:String(x.name).trim().slice(0,30),tel:String(x.tel||'').slice(0,20),carrier:String(x.carrier||'').slice(0,20),addr:String(x.addr||'').slice(0,200),job:String(x.job||'').slice(0,60),idno:b.length===7?b:'',date:String(x.date||'').slice(0,10),body:body,next:nx}});sent[i]=at;ids.push(id);});
 if(!ids.length)return;try{localStorage.setItem(J,JSON.stringify(out));localStorage.setItem(S,JSON.stringify(sent));}catch(e){return;}
 var ready=localStorage.getItem('sdcrm_data')&&(localStorage.getItem('sdcrm_pass')||localStorage.getItem('sd_sync_pass'));
 if(!ready){if(tell)say('저장했습니다. 첫 화면의 「고객DB」를 한 번 열면 고객DB로 보냅니다');return;}
 frame();if(!tell)return;var n=0,t=setInterval(function(){var q=rd('sdcrm_queue',[]),ok=ids.every(function(i){return q.some(function(x){return x.id===i&&x.sent;});});if(ok||++n>25){clearInterval(t);say(ok?'상담일지를 고객DB로 보냈습니다':'저장했습니다. 인터넷이 연결되면 고객DB로 보냅니다');}},800);};
function go(){sdJn(false);if(rd(J,[]).length&&localStorage.getItem('sdcrm_data'))frame();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,1500);});else setTimeout(go,1500);window.addEventListener('online',go);
})();
