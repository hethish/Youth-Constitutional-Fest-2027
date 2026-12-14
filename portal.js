(() => {
 const cfg=window.YCF_CONFIG||{}, url=(cfg.SCRIPT_URL||'').trim(); const frame=document.getElementById('apiFrame'); let seq=0; const pending=new Map();
 window.ycfApi=(action,data={})=>new Promise((resolve,reject)=>{if(!url)return reject(new Error('Add the Apps Script URL in config.js first.')); const id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('req'+Date.now()+'_'+(++seq)); pending.set(id,{resolve,reject}); const f=document.createElement('form'); f.method='POST';f.action=url;f.target='apiFrame';f.hidden=true; [['action','api'],['requestId',id],['payload',JSON.stringify({action,...data})]].forEach(([n,v])=>{const i=document.createElement('input');i.name=n;i.value=v;f.appendChild(i)}); document.body.appendChild(f);f.submit();setTimeout(()=>f.remove(),1500);setTimeout(()=>{if(pending.has(id)){pending.delete(id);reject(new Error('No response received. Check Apps Script deployment and try again.'));}},20000); });
 window.addEventListener('message',e=>{if(frame&&e.source!==frame.contentWindow)return;const d=e.data;if(!d||d.type!=='YCF_API_RESULT'||!pending.has(d.requestId))return;const p=pending.get(d.requestId);pending.delete(d.requestId);d.data&&d.data.ok?p.resolve(d.data):p.reject(new Error(d.data?.message||'Request failed.'));});
 window.ycfAdminKey=()=>sessionStorage.getItem('YCF_ADMIN_KEY')||'';
 window.ycfLogin=()=>{const k=document.getElementById('adminKey')?.value.trim();if(k){sessionStorage.setItem('YCF_ADMIN_KEY',k);location.reload();}};
 window.ycfLogout=()=>{sessionStorage.removeItem('YCF_ADMIN_KEY');location.reload();};
})();
