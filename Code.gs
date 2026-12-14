/** Youth Constitutional Fest 2027 — integrated Google Sheets backend.
 * Bind this project to the event spreadsheet, run setup(), then deploy as Web App.
 * Keep ADMIN_KEY and JUDGE_BOOTSTRAP_KEY in Script Properties only.
 */
const TABS = {
  Registrations:['Timestamp','Registration ID','Institution Type','Institution Name','City','Affiliation','Coordinator Name','Designation','Mobile','Email','Competitions','Student Count','Staff Count','Message','Status','Student Details'],
  Attendance:['Timestamp','Registration ID','Student Name','Competition','Marked By','Attendance Status'],
  Scores:['Timestamp','Registration ID','Competition','Participant / Team','Judge','Score','Comments'],
  Reels:['Timestamp','Registration ID','Institution Name','Submitter Name','Reel URL','Caption','Status','Judge Score','Judge Comments'],
  Outreach:['Created','Institution Name','Institution Type','City','Contact Person','Mobile','Email','Invitation Status','Follow-up Date','Notes','Last Updated'],
  Judges:['Username','PIN Hash','Display Name','Active','Salt'],
  Results:['Published At','Competition','Rank','Participant / Team','Institution','Score','Remarks'],
  BulkStudents:['Imported At','Registration ID','Competition','Student Name','Class / Course','School / College']
};
function setup(){
  const ss=SpreadsheetApp.getActiveSpreadsheet(); if(!ss) throw new Error('Open this script from the target Google Sheet.');
  const props=PropertiesService.getScriptProperties(); props.setProperty('SPREADSHEET_ID',ss.getId());
  Object.keys(TABS).forEach(name=>{let sh=ss.getSheetByName(name)||ss.insertSheet(name); const headers=TABS[name]; if(sh.getLastRow()===0) sh.appendRow(headers); else {const old=sh.getRange(1,1,1,Math.max(1,sh.getLastColumn())).getValues()[0]; headers.forEach((h,i)=>{if(!old[i])sh.getRange(1,i+1).setValue(h);});} sh.setFrozenRows(1); sh.getRange(1,1,1,headers.length).setFontWeight('bold').setBackground('#542335').setFontColor('#fff'); sh.autoResizeColumns(1,headers.length);});
  return 'YCF tabs ready';
}
function doPost(e){
  const p=(e&&e.parameter)||{};
  if(p.action==='api'){
    let result; try{result=api_(JSON.parse(p.payload||'{}'));}catch(err){result={ok:false,message:String(err.message||err)};}
    return response_(result,p.requestId||'');
  }
  return register_(e);
}
function doGet(e){
  const p=(e&&e.parameter)||{};
  if(p.action==='results') return json_(publicResults_());
  return ContentService.createTextOutput('Youth Constitutional Fest 2027 service is running.');
}
function register_(e){
  try{
    const p=(e&&e.parameter)||{}; const required=['institutionType','institutionName','city','coordinatorName','mobile','email','studentCount'];
    for(const k of required) if(!String(p[k]||'').trim()) return resultPage_(false,'','Please complete all required fields.');
    if(!/^[6-9][0-9]{9}$/.test(String(p.mobile))) return resultPage_(false,'','Enter a valid 10-digit mobile number.');
    const selected=((e.parameters&&e.parameters.competitions)||[p.competitions||'']).flatMap(v=>String(v).split(',')).map(x=>x.trim()).filter(Boolean);
    if(!selected.length) return resultPage_(false,'','Select at least one competition.');
    const details=clean_(p.studentDetails,15000); if(!details) return resultPage_(false,'','Participant details are required.');
    const parsed=JSON.parse(details); if(!Array.isArray(parsed)||!parsed.length) return resultPage_(false,'','Invalid participant roster.');
    const id='YCF27-'+Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyMMdd')+'-'+Utilities.getUuid().slice(0,6).toUpperCase();
    const sh=sheet_('Registrations'); sh.appendRow([new Date(),id,clean_(p.institutionType,40),clean_(p.institutionName,160),clean_(p.city,100),clean_(p.affiliation,120),clean_(p.coordinatorName,100),clean_(p.designation,100),clean_(p.mobile,10),clean_(p.email,160),selected.join(', '),Number(p.studentCount)||0,Number(p.staffCount)||0,clean_(p.message,800),'Received',details]);
    return resultPage_(true,id,'');
  }catch(err){return resultPage_(false,'','Registration could not be saved. Please check details and try again.');}
}
function api_(d){
  if(!d||!d.action) throw new Error('Missing action.');
  const adminActions=['adminSummary','markAttendance','saveOutreach','deleteOutreach','importStudents','publishResults','createJudge','listReels','reviewReel','listOutreach','listAttendance','listScores','setLiveLeaderboard'];
  if(adminActions.includes(d.action)) requireAdmin_(d.adminKey);
  switch(d.action){
    case 'adminSummary': return {ok:true,registrations:records_('Registrations'),outreach:records_('Outreach'),reels:records_('Reels'),attendance:records_('Attendance'),scores:records_('Scores'),results:records_('Results'),liveEnabled:PropertiesService.getScriptProperties().getProperty('LIVE_LEADERBOARD_PUBLIC')==='true'};
    case 'listOutreach': return {ok:true,rows:records_('Outreach')};
    case 'listReels': return {ok:true,rows:records_('Reels')};
    case 'listAttendance': return {ok:true,rows:records_('Attendance')};
    case 'listScores': return {ok:true,rows:records_('Scores')};
    case 'markAttendance': {
      const reg=findRegistration_(d.registrationId); if(!reg) throw new Error('Registration ID not found.');
      const name=clean_(d.studentName,100), comp=clean_(d.competition,100); if(!name||!comp) throw new Error('Student and competition are required.');
      const sh=sheet_('Attendance'); const vals=sh.getDataRange().getValues();
      if(vals.slice(1).some(r=>String(r[1])===String(d.registrationId)&&String(r[2]).toLowerCase()===name.toLowerCase()&&String(r[3])===comp)) return {ok:true,message:'Attendance was already recorded.'};
      sh.appendRow([new Date(),d.registrationId,name,comp,'Admin','Present']); return {ok:true,message:'Attendance marked present.'};
    }
    case 'saveOutreach': {
      const sh=sheet_('Outreach'), now=new Date(); const row=[now,clean_(d.institutionName,160),clean_(d.institutionType,40),clean_(d.city,100),clean_(d.contactPerson,100),clean_(d.mobile,10),clean_(d.email,160),clean_(d.invitationStatus,40)||'Not contacted',clean_(d.followUpDate,30),clean_(d.notes,1000),now];
      if(d.rowNumber&&Number(d.rowNumber)>1) sh.getRange(Number(d.rowNumber),1,1,row.length).setValues([row]); else sh.appendRow(row); return {ok:true,message:'Outreach record saved.'};
    }
    case 'deleteOutreach': {const n=Number(d.rowNumber); if(n<2)throw new Error('Invalid row.'); sheet_('Outreach').deleteRow(n); return {ok:true,message:'Record deleted.'};}
    case 'importStudents': {
      if(!Array.isArray(d.rows)||d.rows.length>1000) throw new Error('Upload up to 1,000 student rows at a time.');
      const sh=sheet_('BulkStudents'), now=new Date(), rows=d.rows.filter(r=>r&&r.registrationId&&r.competition&&r.studentName).map(r=>[now,clean_(r.registrationId,40),clean_(r.competition,100),clean_(r.studentName,100),clean_(r.classCourse,80),clean_(r.institutionName,160)]);
      if(!rows.length)throw new Error('No valid rows found.'); sh.getRange(sh.getLastRow()+1,1,rows.length,6).setValues(rows); return {ok:true,imported:rows.length,message:rows.length+' student rows imported.'};
    }
    case 'publishResults': {
      const sh=sheet_('Results'); sh.clearContents(); sh.appendRow(['Published At','Competition','Rank','Participant / Team','Institution','Score','Remarks']);
      (d.rows||[]).slice(0,500).forEach(r=>sh.appendRow([new Date(),clean_(r.competition,100),Number(r.rank)||'',clean_(r.name,160),clean_(r.institution,160),Number(r.score)||0,clean_(r.remarks,500)])); return {ok:true,message:'Results published.'};
    }
    case 'createJudge': {
      const u=clean_(d.username,60), pin=String(d.pin||''); if(!u||pin.length<8)throw new Error('Username and a PIN/password of at least 8 characters are required.');
      const sh=sheet_('Judges'); const vals=sh.getDataRange().getValues(); if(vals.slice(1).some(r=>String(r[0]).toLowerCase()===u.toLowerCase()))throw new Error('Username already exists.');
      const salt=Utilities.getUuid()+Utilities.getUuid(); sh.appendRow([u,hash_(salt+pin),clean_(d.displayName,100),true,salt]); return {ok:true,message:'Judge account created.'};
    }
    case 'loginJudge': return loginJudge_(d);
    case 'submitReel': {
      const reg=findRegistration_(d.registrationId); if(!reg)throw new Error('Valid registration ID is required.');
      if(!/^https:\/\//i.test(String(d.url||'')))throw new Error('Use a public HTTPS reel URL.');
      sheet_('Reels').appendRow([new Date(),d.registrationId,reg[3],clean_(d.submitterName,100),clean_(d.url,500),clean_(d.caption,500),'Submitted','','']); return {ok:true,message:'Reel submission received.'};
    }
    case 'judgeScore': {
      const judge=judgeSession_(d.token); if(!judge)throw new Error('Judge session expired. Please log in again.');
      const score=Number(d.score); if(!Number.isFinite(score)||score<0||score>100)throw new Error('Score must be between 0 and 100.');
      sheet_('Scores').appendRow([new Date(),clean_(d.registrationId,40),clean_(d.competition,100),clean_(d.participant,160),judge.name,score,clean_(d.comments,1000)]);
      if(d.reelRow){if(String(d.competition)!=='Reel Competition')throw new Error('Reel row can only be attached to Reel Competition scoring.');const sh=sheet_('Reels'),rn=Number(d.reelRow);if(rn<2||String(sh.getRange(rn,2).getValue())!==String(d.registrationId))throw new Error('Reel row does not match this registration.');sh.getRange(rn,8,1,2).setValues([[score,clean_(d.comments,1000)]]);}
      return {ok:true,message:'Score submitted.'};
    }
    case 'setLiveLeaderboard': PropertiesService.getScriptProperties().setProperty('LIVE_LEADERBOARD_PUBLIC',String(d.enabled===true)); return {ok:true,enabled:d.enabled===true,message:d.enabled===true?'Live scoring leaderboard is now public.':'Live scoring leaderboard is now private.'};
    case 'publicResults': return {ok:true,rows:records_('Results').map(r=>({competition:r.c1,rank:r.c2,name:r.c3,institution:r.c4,score:r.c5,remarks:r.c6}))};
    case 'publicLeaderboard': return {ok:true,enabled:PropertiesService.getScriptProperties().getProperty('LIVE_LEADERBOARD_PUBLIC')==='true',rows:liveLeaderboard_()};
    default: throw new Error('Unknown action.');
  }
}
function loginJudge_(d){
  const u=String(d.username||'').trim(), pin=String(d.pin||''), vals=sheet_('Judges').getDataRange().getValues();
  const row=vals.slice(1).find(r=>String(r[0]).toLowerCase()===u.toLowerCase()&&String(r[1])===hash_(String(r[4]||'')+pin)&&String(r[3]).toLowerCase()!=='false');
  const cache=CacheService.getScriptCache(), throttle='judge_fail_'+hash_(u.toLowerCase()), attempts=Number(cache.get(throttle)||0); if(attempts>=8)throw new Error('Too many failed attempts. Try again in 10 minutes.');
  if(!row){cache.put(throttle,String(attempts+1),600);throw new Error('Invalid judge username or password.');} cache.remove(throttle);
  const token=Utilities.getUuid()+Utilities.getUuid(); CacheService.getScriptCache().put('judge_'+token,JSON.stringify({username:row[0],name:row[2]}),21600);
  return {ok:true,token,judgeName:row[2],expiresIn:21600};
}
function judgeSession_(token){if(!token)return null; const s=CacheService.getScriptCache().get('judge_'+token); return s?JSON.parse(s):null;}
function requireAdmin_(key){const cache=CacheService.getScriptCache(),fails=Number(cache.get('admin_failures')||0),expected=PropertiesService.getScriptProperties().getProperty('ADMIN_KEY'); if(fails>=12)throw new Error('Administrator access temporarily locked after repeated failed attempts.'); if(!expected||!key||!constantTime_(String(key),expected)){cache.put('admin_failures',String(fails+1),600);throw new Error('Administrator authentication failed.');} cache.remove('admin_failures');}
function addJudge(){throw new Error('Create judges from the secured admin dashboard.');}
function records_(tab){const sh=sheet_(tab),v=sh.getDataRange().getValues(); return v.length<2?[]:v.slice(1).map((r,i)=>{const o={_row:i+2}; r.forEach((x,j)=>o['c'+j]=x instanceof Date?Utilities.formatDate(x,Session.getScriptTimeZone(),'yyyy-MM-dd HH:mm'):x); return o;});}
function findRegistration_(id){const v=sheet_('Registrations').getDataRange().getValues(); return v.slice(1).find(r=>String(r[1])===String(id));}
function publicResults_(){return {ok:true,rows:records_('Results').map(r=>({competition:r.c1,rank:r.c2,name:r.c3,institution:r.c4,score:r.c5,remarks:r.c6}))};}
function liveLeaderboard_(){const rows=records_('Scores'),groups={};rows.forEach(r=>{const key=[r.c2,r.c3,r.c1].join('\u001f');if(!groups[key])groups[key]={competition:r.c2,name:r.c3,registrationId:r.c1,scores:[],judges:[]};groups[key].scores.push(Number(r.c5)||0);groups[key].judges.push(String(r.c4||''));});const out=Object.values(groups).map(g=>{const reg=findRegistration_(g.registrationId);return {competition:g.competition,name:g.name,registrationId:g.registrationId,institution:reg?reg[3]:'',score:Math.round(g.scores.reduce((a,b)=>a+b,0)/g.scores.length*100)/100,judgeCount:g.scores.length};}).sort((a,b)=>a.competition.localeCompare(b.competition)||b.score-a.score);let last='',rank=0;out.forEach(r=>{if(r.competition!==last){last=r.competition;rank=1;}else rank++;r.rank=rank;});return out;}
function sheet_(name){const id=PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID'); if(!id)throw new Error('Run setup() first.'); const ss=SpreadsheetApp.openById(id); return ss.getSheetByName(name)||ss.insertSheet(name);}
function response_(data,requestId){const payload=JSON.stringify({type:'YCF_API_RESULT',requestId,data}).replace(/</g,'\\u003c'); const html='<!doctype html><html><body><script>window.top.postMessage('+payload+',"*");</script><p>Request processed. You may close this frame.</p></body></html>'; return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);}
function resultPage_(ok,id,message){const payload=JSON.stringify({type:'YCF_REGISTRATION_RESULT',ok,registrationId:id,message}); const html='<!doctype html><html><body><script>window.top.postMessage('+payload+',"*");</script><p>'+(ok?'Registration received.':'Submission failed.')+'</p></body></html>'; return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);}
function hash_(s){const b=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(s),Utilities.Charset.UTF_8); return b.map(x=>(x+256).toString(16).slice(-2)).join('');}
function clean_(v,n){return String(v||'').replace(/[\x00-\x1F\x7F]/g,' ').trim().slice(0,n);}
function constantTime_(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function json_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
