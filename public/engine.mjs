import {CURRICULUM, questions, skills, byId, diagnosticIds, people, verbs} from './curriculum.mjs';
import {MIGRATIONS,migrateProgress} from './migrations.mjs';
export const SCHEMA = 1;
export const MAX_BYTES=2_000_000;
export const MAX_ATTEMPTS=5000;
const levels=['correct','partial','review','missed','skipped','self'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
export function normalize(value){
  return String(value).normalize('NFKC').toLowerCase()
    .replace(/[’‘]/g,"'").replace(/\bi'?m\b/g,'i am').replace(/\bi'?ll\b/g,'i will')
    .replace(/\bdon'?t\b/g,'do not').replace(/\bdoesn'?t\b/g,'does not').replace(/\b(?:can'?t|can not)\b/g,'cannot')
    .replace(/\bwon't\b/g,'will not').replace(/\b(is|are|did)n't\b/g,'$1 not')
    .replace(/\b(you|we|they|what|where)'re\b/g,'$1 are')
    .replace(/\b(he|she|it|what|where|when)'s\b/g,'$1 is')
    .replace(/\b(you|he|she|it|we|they)'ll\b/g,'$1 will').replace(/\b(i|we) shall\b/g,'$1 will')
    .replace(/\bi've\b/g,'i have').replace(/\bhe or she\b/g,'he/she').replace(/\bhim or her\b/g,'him/her')
    .replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
}
const accepted=q=>[q.answer,...q.alternates].map(normalize);

// Every regular sentence the course can form, so that a wrong answer which is itself
// a known sentence can be explained: "You used u- (you). For we, use ti-."
const kindOf=m=>m.pattern==='subject'?'general':m.pattern==='tense'?m.tense:m.pattern;
const kindNames={general:'the general present (-no-)',now:'an action happening now (-ri ku-)',future:'the future (-cha-)',wish:'wanting someone else to act (kuti … -e)',own:'wanting to do it yourself (Ndinoda ku-)'};
const forms={'sn-en':new Map(),'en-sn':new Map()};
for(const q of questions){
  if(!q.meta?.pattern||!forms[q.direction])continue;
  for(const text of accepted(q))forms[q.direction].set(text,[...(forms[q.direction].get(text)||[]),q.meta]);
}
function compareForms(q,n){
  const m=q.meta, found=forms[q.direction].get(n);
  if(!found)return null;
  const same=f=>({person:f.person===m.person,kind:kindOf(f)===kindOf(m),verb:f.verb===m.verb});
  const score=f=>Object.values(same(f)).filter(Boolean).length;
  // "You" can be u- or mu-: judge the reading closest to the expected answer.
  const f=found.reduce((a,b)=>score(b)>score(a)?b:a), ok=same(f);
  if(!score(f))return {verdict:'missed',note:'The person, the time and the verb are all different here. Compare each part below.'};
  const p=people.find(x=>x.id===m.person), given=people.find(x=>x.id===f.person);
  const v=verbs.find(x=>x.id===m.verb), used=verbs.find(x=>x.id===f.verb), toShona=q.direction==='en-sn', notes=[];
  if(!ok.person)notes.push(toShona?`You used ${given.prefix}- (${given.pronoun}). For ${p.pronoun}, use ${p.prefix}-.`:`The person is ${p.prefix}- (${p.pronoun}), not ${given.pronoun}.`);
  if(!ok.kind)notes.push(`Your answer expresses ${kindNames[kindOf(f)]}. This sentence needs ${kindNames[kindOf(m)]}.`);
  if(!ok.verb)notes.push(toShona?`You used ${used.inf} (${used.en}). This sentence needs ${v.inf} (${v.en}).`:`The verb is ${v.inf} (${v.en}), not ${used.en}.`);
  return {verdict:'partial',note:notes.join(' ')};
}
function explainPattern(q,n){
  const m=q.meta, p=people.find(x=>x.id===m.person), v=verbs.find(x=>x.id===m.verb), kind=kindOf(m);
  if(q.direction==='en-sn'){
    if(m.pattern==='wish' && n.startsWith('ndinoda kuti ')){
      const response=n.slice('ndinoda kuti '.length);
      if(response===p.prefix+v.root+'a')return {verdict:'partial',note:'You identified the correct person and verb. In this wish construction the final -a changes to -e.'};
      const who=people.find(x=>response===x.prefix+v.root+'e' || response===x.prefix+v.root+'a');
      if(who && who.id!==p.id)return {verdict:'partial',note:'You picked the correct action, but '+who.prefix+'- identifies '+who.pronoun+'; use '+p.prefix+'- for '+p.pronoun+'.'};
      if(response.startsWith(p.prefix) && verbs.some(x=>response===p.prefix+x.root+'e'))return {verdict:'partial',note:'You have the right person and ending. This sentence needs the verb '+v.inf+' ('+v.en+').'};
      return {verdict:'partial',note:'You recognised Ndinoda kuti. Now check the person, verb root and -e ending.'};
    }
    if(m.pattern==='own' && n.startsWith('ndinoda kuti'))return {verdict:'partial',note:'The same person wants and performs the action here. Use Ndinoda followed by the infinitive.'};
    const known=compareForms(q,n);
    if(known)return known;
    if(['wish','own'].includes(kind))return n.startsWith('ndinoda')?{verdict:'partial',note:'You recognised Ndinoda (I want). Check what follows it.'}:null;
    const start=kind==='now'?p.present+' ku':p.prefix+(kind==='future'?'cha':'no');
    if(kind!=='now' && n.startsWith(start+v.root) && !n.includes(' '))return {verdict:'partial',note:'You have the right person, time and verb. Check the ending: this form finishes in -a.'};
    if(n.startsWith(start))return {verdict:'partial',note:'You have the right person and time. The verb expected here is '+v.inf+' ('+v.en+').'};
    return null;
  }
  const known=compareForms(q,n);
  if(known)return known;
  if(['wish','own'].includes(kind))return n.startsWith('i want')?{verdict:'partial',note:'You recognised I want. Check who is meant to perform the action and which verb is used.'}:null;
  const names=p.id==='he'?['he/she','he','she']:p.id==='youpl'?['you (plural)','you all','you']:[normalize(p.pronoun)];
  if(names.some(x=>n.startsWith(x+' ')))return {verdict:'partial',note:'You have the right person. Check the time and the verb: '+v.inf+' means '+v.en+'.'};
  return null;
}
function distance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++)next[j]=Math.min(row[j]+1,next[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
    row=next;
  }
  return row[b.length];
}
const minorWords=new Set('a an the i you he she he/she it we they me my him her him/her us them to is am are do does will not and of that'.split(' '));
// Only an answer with something in common with an accepted one may be an unlisted
// but valid wording. Shona joins words together, so compare how words begin.
function related(q,n){
  const words=text=>text.split(' ').filter(w=>!minorWords.has(w));
  const expected=accepted(q).flatMap(words);
  return words(n).some(w=>expected.some(x=>w===x||q.direction==='en-sn'&&w.length>=4&&w.slice(0,4)===x.slice(0,4)));
}
export function evaluate(q,input){
  const n=normalize(input), answers=accepted(q);
  if(n && n===answers[0])return {verdict:'correct',note:'Exactly right! You recognised the pattern.'};
  if(n && answers.includes(n)){
    if(q.direction!=='en-sn')return {verdict:'correct',note:'Exactly right! You recognised the pattern.'};
    return {verdict:'correct',note:q.meta?.person==='you'?'Correct. You used mu-, the respectful or plural “you”. With one person you know well, use u-.':'Correct. The answer below is another way to say it.'};
  }
  const unsure=['unsure','not sure','no idea','idk','i am not sure'].includes(n)||n==='i do not know'&&!answers.some(a=>a.startsWith(n));
  if(!n||unsure)return {verdict:'skipped',note:'No problem. Let’s break this down and try another example.'};
  if(q.direction==='who')return {verdict:'missed',note:'Look at the first part of the verb. '+q.explain};
  const explained=q.meta?.pattern && explainPattern(q,n);
  if(explained)return explained;
  if(answers.some(a=>a.length>=4 && distance(a,n)<=Math.min(2,a.length/4)))return {verdict:'partial',note:'Very close. Only a letter or two is different, but that can change the meaning. Compare the spelling below.'};
  if(related(q,n))return {verdict:'review',note:'We can’t confirm this wording automatically. Compare the meaning below; valid regional wording or another natural translation may be possible.'};
  return {verdict:'missed',note:'This doesn’t match the meaning. Look at how the parts fit together below.'};
}
// Explains a recorded result. The answer may have been given under earlier grading
// rules, so use today's note only when today's result agrees with the recorded one.
const recordedNotes={
  correct:'This was accepted when you answered it.',
  partial:'This was recorded as partly right. Compare it with the expected answer below.',
  missed:'This did not match when you answered it. Compare it with the expected answer below.',
  skipped:'You skipped this one. Let’s break it down.',
  review:'This was not confirmed when you answered it. Compare it with the expected answer below.',
  self:'Your answer is marked as self-reviewed, not automatically confirmed.'
};
export function feedbackNote(q,attempt){
  const now=evaluate(q,attempt.answer);
  return now.verdict===attempt.verdict?now.note:recordedNotes[attempt.verdict];
}
function hash(s){let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function pick(pool,seed){return pool[hash(seed)%pool.length];}
export function newSession(name,seed=String(Math.random())){
  return {format:'nyayas-progress',schemaVersion:SCHEMA,curriculumVersion:CURRICULUM,learner:{firstName:name.trim().slice(0,60)},seed:String(seed).slice(0,100),startedAt:new Date().toISOString(),phase:'diagnostic',diagnosticIndex:0,attempts:[],currentId:diagnosticIds[0],draft:'',answered:false,focus:null,lessonPending:false,hintUsed:false};
}
export function statistics(state){
  const result={};
  for(const k of skills){
    const records=state.attempts.filter(a=>byId[a.id]?.skill===k.id);
    const practice=records.filter(a=>a.mode==='practice');
    const verified=practice.filter(a=>a.verdict==='correct' && !a.assisted);
    const distinct=new Set(verified.map(a=>a.id)).size;
    const read=verified.some(a=>byId[a.id].direction==='sn-en'||byId[a.id].direction==='who');
    const write=verified.some(a=>byId[a.id].direction==='en-sn');
    const recent=practice.slice(-5);
    const accuracy=recent.length?recent.filter(a=>a.verdict==='correct' && !a.assisted).length/recent.length:0;
    const mastered=distinct>=4 && read && write && accuracy>=0.8;
    result[k.id]={attempts:records.length,practice:practice.length,correct:records.filter(a=>a.verdict==='correct').length,assisted:practice.filter(a=>a.verdict==='correct' && a.assisted).length,self:records.filter(a=>a.verdict==='self').length,recent,mastered,distinct,read,write,accuracy,diagnostic:records.filter(a=>a.mode==='diagnostic')};
  }return result;
}
// Placement is a transparent snapshot of the original written diagnostic, not a
// certificate or a measure of listening/speaking. A separate practice signal is dynamic.
export const PLACEMENTS=[
  {name:'Foundation',range:'0–3',description:'Build confidence with people, basic sentence patterns and time markers.'},
  {name:'Pattern builder',range:'4–7',description:'Connect familiar words, work on gaps and practise forming sentences.'},
  {name:'Extending understanding',range:'8–11',description:'Review remaining grammar gaps and extend written comprehension and production.'}
];
export function placement(state){
  const diagnostic=state.attempts.filter(a=>a.mode==='diagnostic');
  const confirmed=diagnostic.filter(a=>a.verdict==='correct').length;
  const partial=diagnostic.filter(a=>a.verdict==='partial').length;
  const complete=diagnostic.length===diagnosticIds.length;
  return {confirmed,partial,complete,total:diagnosticIds.length,level:complete?PLACEMENTS[confirmed<=3?0:confirmed<=7?1:2]:null};
}
export function recommend(state){
  const stats=statistics(state);
  if(state.focus && skills.some(s=>s.id===state.focus))return state.focus;
  // Stay with one skill until there is evidence of independent recovery.
  const current=state.phase==='practice' && byId[state.currentId]?.skill;
  if(current && !stats[current].mastered)return current;
  const ready=skills.filter(s=>!stats[s.id].mastered);
  if(!ready.length)return skills.reduce((a,b)=>stats[a.id].practice<=stats[b.id].practice?a:b).id;
  const strongStart=id=>stats[id].mastered || (stats[id].diagnostic.length>0 && stats[id].diagnostic.every(a=>a.verdict==='correct'));
  const prerequisites={tense:['subject'],questions:['subject'],negative:['subject'],clause:['subject','negative','questions'],subjunctive:['subject'],object:['subject','tense'],noun:['subject']};
  const candidates=ready.filter(s=>(prerequisites[s.id]||[]).every(strongStart));
  const choices=candidates.length?candidates:ready;
  // Foundational gaps first; then revisit diagnostic strengths to confirm them.
  return (choices.find(s=>!strongStart(s.id))||choices[0]).id;
}
export function nextQuestion(state){
  const skill=recommend(state), records=state.attempts.filter(a=>byId[a.id].skill===skill);
  const last=records.filter(a=>a.mode==='practice').at(-1);
  let direction='sn-en';
  if(skill==='subject' && last && last.verdict!=='correct') direction='who';
  else if(last?.verdict==='correct' && byId[last.id].direction!=='en-sn') direction='en-sn';
  else if(last?.verdict==='correct' && byId[last.id].direction==='en-sn') direction='sn-en';
  else if(last && byId[last.id].direction==='en-sn')direction='sn-en';
  const recent=new Set(state.attempts.slice(-12).map(a=>a.id));
  let pool=questions.filter(q=>q.skill===skill && q.direction===direction && !recent.has(q.id));
  if(!pool.length)pool=questions.filter(q=>q.skill===skill && !recent.has(q.id));
  if(!pool.length)pool=questions.filter(q=>q.skill===skill && q.direction===direction);
  if(!pool.length)pool=questions.filter(q=>q.skill===skill);
  const q=pick(pool,state.seed+'-'+state.attempts.length+'-'+skill+'-'+direction);
  return q.id;
}
export function submit(state,input){
  if(state.answered)throw Error('Question already answered.');
  if(state.lessonPending)throw Error('Start the exercise after reviewing the lesson.');
  if(state.attempts.length>=MAX_ATTEMPTS)throw Error('Progress file has reached the session history limit. Download your file and start a fresh assessment.');
  const q=byId[state.currentId]; if(!q)throw Error('Unknown question.');
  const answer=String(input).slice(0,500);
  const result=evaluate(q,answer);
  return {...state,draft:answer,answered:true,attempts:[...state.attempts,{id:q.id,mode:state.phase==='diagnostic'?'diagnostic':'practice',answer,verdict:result.verdict,...(state.hintUsed?{assisted:true}:{}),at:new Date().toISOString()}]};
}
// The learner may still judge that an unmatched translation is valid. It is recorded
// separately and never counts as confirmed.
export function canMarkVariant(attempt){
  return ['review','partial'].includes(attempt?.verdict)||attempt?.verdict==='missed'&&byId[attempt.id].direction!=='who';
}
export function markVariant(state){
  if(!state.answered || !canMarkVariant(state.attempts.at(-1)))return state;
  const attempts=state.attempts.slice(); attempts[attempts.length-1]={...attempts.at(-1),verdict:'self'};
  return {...state,attempts};
}
export function advance(state){
  if(!state.answered)return state;
  if(state.phase==='diagnostic'){
    const n=state.diagnosticIndex+1;
    if(n<diagnosticIds.length)return {...state,diagnosticIndex:n,currentId:diagnosticIds[n],draft:'',answered:false};
    return {...state,phase:'summary',diagnosticIndex:n,currentId:null,draft:'',answered:false};
  }
  const s={...state,draft:'',answered:false,hintUsed:false};
  const currentId=nextQuestion(s);
  const changed=byId[currentId].skill!==byId[state.currentId].skill;
  return {...s,currentId,lessonPending:changed};
}
export function beginPractice(state,focus=null){
  const s={...state,phase:'practice',focus,draft:'',answered:false,hintUsed:false,currentId:null};
  return {...s,currentId:nextQuestion(s),lessonPending:true};
}
export function startExercise(state){
  return {...state,lessonPending:false};
}
export function revealHint(state){
  if(state.phase!=='practice'||state.answered||state.lessonPending)return state;
  return {...state,hintUsed:true};
}
export function exportProgress(state){
  return JSON.stringify({...state,exportedAt:new Date().toISOString()},null,2);
}
const iso=s=>typeof s==='string' && s.length<=40 && Number.isFinite(Date.parse(s));
const obj=x=>x!==null && typeof x==='object' && !Array.isArray(x);
const validText=(x,max)=>typeof x==='string' && x.length<=max;
export function importProgress(text,{curriculum=CURRICULUM,migrations=MIGRATIONS}={}){
  if(typeof text!=='string'||new TextEncoder().encode(text).length>MAX_BYTES)throw Error('File is too large. The maximum progress file size is 2 MB.');
  let raw; try{raw=JSON.parse(text);}catch{throw Error('This is not valid JSON. Choose a Nyayas progress file.');}
  if(!obj(raw)||raw.format!=='nyayas-progress'||raw.schemaVersion!==SCHEMA)throw Error('Unsupported progress-file format or version.');
  raw=migrateProgress(raw,curriculum,migrations);
  if(!obj(raw.learner)||!validText(raw.learner.firstName,60)||!raw.learner.firstName.trim()||!validText(raw.seed,100)||!iso(raw.startedAt)||!['diagnostic','summary','practice'].includes(raw.phase)||!Number.isInteger(raw.diagnosticIndex)||raw.diagnosticIndex<0||raw.diagnosticIndex>diagnosticIds.length||!Array.isArray(raw.attempts)||raw.attempts.length>MAX_ATTEMPTS||!validText(raw.draft,500)||typeof raw.answered!=='boolean'||!(raw.focus===null||skills.some(s=>s.id===raw.focus)))throw Error('The progress file contains invalid session data.');
  const attempts=raw.attempts.map(a=>{
    if(!obj(a)||typeof a.id!=='string'||!Object.hasOwn(byId,a.id)||!['diagnostic','practice'].includes(a.mode)||!validText(a.answer,500)||!levels.includes(a.verdict)||!iso(a.at))throw Error('The progress history is invalid.');
    // Keep the recorded result. Re-grading here would reject a learner's file
    // whenever an accepted answer or grading rule is corrected.
    if(a.assisted!==undefined && (typeof a.assisted!=='boolean'||a.mode!=='practice'))throw Error('Invalid hint history.');
    return {id:a.id,mode:a.mode,answer:a.answer,verdict:a.verdict,...(a.assisted?{assisted:true}:{}),at:a.at};
  });
  const diag=attempts.filter(a=>a.mode==='diagnostic');
  if(diag.some((a,i)=>a.id!==diagnosticIds[i])||attempts.some((a,i)=>a.mode==='diagnostic'&& attempts.slice(0,i).some(x=>x.mode==='practice')))throw Error('Invalid diagnostic sequence.');
  if(raw.phase==='diagnostic'){
    if(raw.diagnosticIndex>=diagnosticIds.length||raw.currentId!==diagnosticIds[raw.diagnosticIndex]||diag.length!==raw.diagnosticIndex+(raw.answered?1:0)||attempts.length!==diag.length)throw Error('Invalid diagnostic position.');
  }else if(raw.diagnosticIndex!==diagnosticIds.length||diag.length!==diagnosticIds.length)throw Error('Incomplete diagnostic history.');
  if(raw.phase==='summary'?(raw.currentId!==null||raw.answered||attempts.length!==diag.length):typeof raw.currentId!=='string'||!Object.hasOwn(byId,raw.currentId))throw Error('Invalid current exercise.');
  if(raw.answered && (attempts.at(-1)?.id!==raw.currentId||attempts.at(-1)?.answer!==raw.draft))throw Error('Invalid saved answer.');
  const lessonPending=raw.lessonPending??(raw.phase==='practice'&&!raw.answered&&!raw.draft.trim());
  const hintUsed=raw.hintUsed??false;
  if(typeof lessonPending!=='boolean'||typeof hintUsed!=='boolean'||(lessonPending&&(raw.phase!=='practice'||raw.answered))||(hintUsed&&raw.phase!=='practice')||(raw.answered&&hintUsed!==Boolean(attempts.at(-1)?.assisted)))throw Error('Invalid lesson or hint position.');
  return {format:'nyayas-progress',schemaVersion:SCHEMA,curriculumVersion:curriculum,learner:{firstName:raw.learner.firstName.trim()},seed:raw.seed,startedAt:raw.startedAt,phase:raw.phase,diagnosticIndex:raw.diagnosticIndex,attempts,currentId:raw.currentId,draft:raw.draft,answered:raw.answered,focus:raw.focus,lessonPending,hintUsed};
}
export function encouragement(state){
  const a=state.attempts.at(-1);
  const name=state.learner.firstName;
  if(a?.verdict==='correct')return 'Zvakanaka, '+name+'! Well done.';
  if(a?.verdict==='self')return 'Thank you, '+name+'. Your self-review is recorded separately.';
  if(a?.verdict==='partial')return 'You are getting there, '+name+'.';
  if(a?.verdict==='missed')return 'Not quite, '+name+'.';
  return 'Keep going, '+name+'. Every attempt helps us find what to practise.';
}
