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
    .replace(/\bi've\b/g,'i have').replace(/\bhe or she\b/g,'he/she').replace(/\bhim or her\b/g,'him/her').replace(/\bhis or her\b/g,'his/her')
    .replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();
}
const accepted=q=>[q.answer,...q.alternates].map(normalize);

// Every regular sentence the course can form, so that a wrong answer which is itself
// a known sentence can be explained: "You used u- (you). For we, use ti-."
// The person marker changes in the past: ndi- becomes nda-.
const marker=(p,m)=>kindOf(m)==='past'?p.past:p.prefix;
const kindOf=m=>m.pattern==='subject'?'general':m.pattern==='tense'?m.tense:m.pattern;
const kindNames={general:'the general present (-no-)',now:'an action happening now (-ri ku-)',future:'the future (-cha-)',past:'the past (-ka-)',negative:'something that is not so (ha- … -i)',wish:'wanting someone else to act (kuti … -e)',own:'wanting to do it yourself (Ndinoda ku-)'};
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
  if(!ok.person)notes.push(toShona?`You used ${marker(given,f)}- (${given.pronoun}). For ${p.pronoun}, use ${marker(p,m)}-.`:`The person is ${marker(p,m)}- (${p.pronoun}), not ${given.pronoun}.`);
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
    const start={now:p.present+' ku',future:p.prefix+'cha',past:p.past+'ka',negative:'ha'+p.prefix}[kind]??p.prefix+'no';
    if(kind!=='now' && n.startsWith(start+v.root) && !n.includes(' '))return {verdict:'partial',note:'You have the right person, time and verb. Check the ending: this form finishes in -'+(kind==='negative'?'i':'a')+'.'};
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
    return {verdict:'correct',note:q.meta?.person==='you'?'Correct. You used '+(q.meta.tense==='past'?'ma':'mu')+'-, the respectful or plural “you”. With one person you know well, use '+(q.meta.tense==='past'?'wa':'u')+'-.':'Correct. The answer below is another way to say it.'};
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
// Practice order. Everything here is worked out from the recorded answers, so a saved
// file needs no extra scheduling data. Gaps are counted in other questions, not days.
const RETRY_GAP=3, MAX_RETRY_GAP=24; // doubles each time the same question is missed again
const CONFIRM_GAPS=[10,30];          // after one, then two, independent correct answers
const STRONG_GAP=12;                 // rest before reviewing a strong skill; doubles as it holds
const OPEN_LIMIT=5;                  // returning questions in one skill before new ones pause
const TURN_LIMIT=20;                 // answers before trying another skill for a while
const skillOf=a=>byId[a.id].skill;
const independent=a=>a.verdict==='correct' && !a.assisted;
const practiced=state=>state.attempts.filter(a=>a.mode==='practice');
// Questions the learner missed, or needed a hint for, until answered three times
// independently. A self-reviewed answer settles the question.
function unsettled(practice){
  const items=new Map();
  practice.forEach((a,i)=>{
    const item=items.get(a.id);
    if(independent(a)){if(item){item.streak++;item.misses=0;item.last=i;if(item.streak>CONFIRM_GAPS.length)items.delete(a.id);}}
    else if(a.verdict==='self')items.delete(a.id);
    else items.set(a.id,{streak:0,misses:(item?.misses||0)+1,last:i});
  });
  return items;
}
function dueRetry(practice,inScope){
  const items=unsettled(practice), last=practice.at(-1);
  // Never two returning questions in a row: keep fresh examples coming.
  if(!last||unsettled(practice.slice(0,-1)).has(last.id))return null;
  let best=null;
  for(const [id,item] of items){
    const gap=item.streak?CONFIRM_GAPS[item.streak-1]:Math.min(RETRY_GAP*2**(item.misses-1),MAX_RETRY_GAP);
    const overdue=practice.length-1-item.last-gap;
    if(overdue>=0 && inScope(byId[id].skill) && (!best||overdue>best.overdue))best={id,overdue};
  }
  return best?.id??null;
}
// With several questions still returning and recent mistakes, go over those again
// before adding new ones: someone meeting every phrase for the first time would
// otherwise always be half wrong.
function consolidate(practice,skill){
  const open=[...unsettled(practice)].filter(([id])=>byId[id].skill===skill);
  const steady=practice.filter(a=>skillOf(a)===skill).slice(-4).every(independent);
  if(open.length<OPEN_LIMIT||steady)return null;
  return open.reduce((a,b)=>b[1].last<a[1].last?b:a)[0];
}
// How long the learner has been working on a skill, looking past single review questions.
function turnLength(practice,skill){
  let count=0;
  for(let i=practice.length-1;i>=0;i--){
    if(skillOf(practice[i])===skill)count++;
    else if(i===0||skillOf(practice[i-1])!==skill)break;
  }
  return count;
}
export function recommend(state){
  if(state.focus && skills.some(s=>s.id===state.focus))return state.focus;
  const stats=statistics(state), practice=practiced(state);
  // Stay with one skill until there is evidence of independent recovery. If the last
  // question only reviewed a strong skill, go back to the skill it interrupted.
  const open=state.phase==='practice' && state.currentId?[byId[state.currentId].skill]:[];
  const last=practice.at(-1);
  if(open.length && practice.length>1 && statistics({...state,attempts:state.attempts.slice(0,-1)})[skillOf(last)].mastered)open.unshift(skillOf(practice.at(-2)));
  const current=open.find(id=>!stats[id].mastered);
  const stalled=current && turnLength(practice,current)>=TURN_LIMIT;
  if(current && !stalled)return current;
  const ready=skills.filter(s=>!stats[s.id].mastered && s.id!==current);
  if(!ready.length)return current||skills.reduce((a,b)=>stats[a.id].practice<=stats[b.id].practice?a:b).id;
  const strongStart=id=>stats[id].mastered || (stats[id].diagnostic.length>0 && stats[id].diagnostic.every(a=>a.verdict==='correct'));
  const prerequisites={tense:['subject'],questions:['subject'],negative:['subject'],clause:['subject','negative','questions'],subjunctive:['subject'],object:['subject','tense'],noun:['subject']};
  const candidates=ready.filter(s=>(prerequisites[s.id]||[]).every(id=>strongStart(id)||stats[id].practice>=TURN_LIMIT));
  const choices=candidates.length?candidates:ready;
  // After a long turn without a breakthrough, a change helps: take the least practised skill.
  if(stalled)return choices.reduce((a,b)=>stats[a.id].practice<=stats[b.id].practice?a:b).id;
  // Foundational gaps first; then revisit diagnostic strengths to confirm them.
  return (choices.find(s=>!strongStart(s.id))||choices[0]).id;
}
function freshQuestion(state,skill){
  const last=practiced(state).filter(a=>skillOf(a)===skill).at(-1);
  let direction='sn-en';
  if(skill==='subject' && last && last.verdict!=='correct') direction='who';
  else if(last?.verdict==='correct' && byId[last.id].direction!=='en-sn') direction='en-sn';
  // Meet every sentence pattern of a skill early, such as past as well as future.
  const group=id=>byId[id].meta?.tense||byId[id].meta?.pattern||'phrase';
  const met=new Set(practiced(state).filter(a=>skillOf(a)===skill).map(a=>group(a.id)));
  const recent=new Set(state.attempts.slice(-12).map(a=>a.id));
  const all=questions.filter(q=>q.skill===skill), unseen=all.filter(q=>!recent.has(q.id));
  const matching=unseen.filter(q=>q.direction===direction), open=matching.length?matching:unseen;
  const unmet=open.filter(q=>!met.has(group(q.id))), pool=unmet.length?unmet:open;
  if(pool.length)return pick(pool,state.seed+'-'+state.attempts.length+'-'+skill+'-'+direction).id;
  // A small skill can run out: use the question that was seen longest ago.
  const seen=q=>state.attempts.findLastIndex(a=>a.id===q.id);
  return all.reduce((a,b)=>seen(b)<seen(a)?b:a).id;
}
export function nextQuestion(state){
  const skill=recommend(state), practice=practiced(state), stats=statistics(state);
  const allStrong=!state.focus && skills.every(s=>stats[s.id].mastered);
  const retry=dueRetry(practice,id=>allStrong||id===skill);
  if(retry)return retry;
  // While a new skill is being learned, slip in single questions from strong skills:
  // missed ones after two answers in the new skill, a check that others hold after four.
  const settled=n=>practice.length>=n && practice.slice(-n).every(a=>skillOf(a)===skill);
  if(!state.focus && !allStrong && settled(2)){
    const missed=dueRetry(practice,id=>stats[id].mastered);
    if(missed)return missed;
    const rest=id=>practice.length-1-practice.findLastIndex(a=>skillOf(a)===id);
    const rested=settled(4)?skills.filter(s=>stats[s.id].mastered && rest(s.id)>=STRONG_GAP*2**Math.min(stats[s.id].distinct-4,3)):[];
    if(rested.length)return freshQuestion(state,rested.reduce((a,b)=>rest(b.id)>rest(a.id)?b:a).id);
  }
  return (!stats[skill].mastered && consolidate(practice,skill)) || freshQuestion(state,skill);
}
// Why the current question is being asked again, so the page can say so.
export function reviewReason(state){
  if(state.phase!=='practice'||!state.currentId)return null;
  const before={...state,attempts:state.answered?state.attempts.slice(0,-1):state.attempts};
  if(unsettled(practiced(before)).has(state.currentId))return 'missed';
  return !state.focus && statistics(before)[byId[state.currentId].skill].mastered?'strong':null;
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
  let s={...state,draft:'',answered:false,hintUsed:false};
  if(focusComplete(s)){const {focusFrom,...rest}=s;s={...rest,focus:null};}
  const currentId=nextQuestion(s), skill=byId[currentId].skill;
  // Teach when a skill begins or is picked up again, not before a review question
  // or straight after one.
  const continuing=practiced(s).slice(-2).some(a=>skillOf(a)===skill);
  return {...s,currentId,lessonPending:!continuing && !statistics(s)[skill].mastered};
}
// A chosen skill has had its turn once it is strong and was practised since it was chosen,
// so choosing a skill that is already strong still gives a short set of questions.
function focusComplete(state){
  if(!state.focus||!statistics(state)[state.focus].mastered)return false;
  return state.attempts.slice(state.focusFrom??0).filter(a=>a.mode==='practice' && skillOf(a)===state.focus).length>=4;
}
export function beginPractice(state,focus=null){
  const {focusFrom,...rest}=state;
  const s={...rest,phase:'practice',focus,...(focus?{focusFrom:state.attempts.length}:{}),draft:'',answered:false,hintUsed:false,currentId:null};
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
  // Optional: files saved before this was recorded do not have it.
  if(raw.focusFrom!==undefined && (!Number.isInteger(raw.focusFrom)||raw.focusFrom<0||raw.focus===null))throw Error('Invalid chosen skill.');
  const focusFrom=raw.focusFrom===undefined?{}:{focusFrom:Math.min(raw.focusFrom,attempts.length)};
  return {format:'nyayas-progress',schemaVersion:SCHEMA,curriculumVersion:curriculum,learner:{firstName:raw.learner.firstName.trim()},seed:raw.seed,startedAt:raw.startedAt,phase:raw.phase,diagnosticIndex:raw.diagnosticIndex,attempts,currentId:raw.currentId,draft:raw.draft,answered:raw.answered,focus:raw.focus,...focusFrom,lessonPending,hintUsed};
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
