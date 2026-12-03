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
