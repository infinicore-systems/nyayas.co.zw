import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,byId,skills,diagnosticIds,people,verbs,sentence} from '../public/curriculum.mjs';
import {newSession,submit,advance,beginPractice,exportProgress,importProgress,evaluate,statistics,markVariant,nextQuestion,normalize,MAX_BYTES,startExercise,revealHint,placement,recommend} from '../public/engine.mjs';
function assessed(){let s=newSession('Test','seed-1');for(let i=0;i<diagnosticIds.length;i++){s=submit(s,byId[s.currentId].answer);s=advance(s);}return s;}
test('curriculum has unique IDs and both directions for every skill',()=>{
 assert.equal(new Set(questions.map(q=>q.id)).size,questions.length);
 assert.ok(questions.length>=400);
 for(const skill of skills){assert.ok(questions.some(q=>q.skill===skill.id&&q.direction==='sn-en'));assert.ok(questions.some(q=>q.skill===skill.id&&q.direction==='en-sn'));}
 for(const q of questions){assert.equal(evaluate(q,q.answer).verdict,'correct');assert.equal(typeof q.explain,'string');}
});
test('normalization supports punctuation, case and contractions',()=>{assert.equal(normalize("I DON'T know!"),'i do not know');assert.equal(evaluate(byId['know-no-r'],"I don't know.").verdict,'correct');});
test('save and resume exact unfinished position',()=>{
 let s=newSession('Liam','local');s.draft='What are you';
 assert.deepEqual(importProgress(exportProgress(s)),s);
 s=submit(s,'What are you doing?');assert.deepEqual(importProgress(exportProgress(s)),s);
 s=advance(s);assert.deepEqual(importProgress(exportProgress(s)),s);
});
test('all diagnostic to summary to practice',()=>{
 let s=assessed();assert.equal(s.phase,'summary');assert.equal(s.attempts.length,diagnosticIds.length);assert.deepEqual(importProgress(exportProgress(s)),s);
 s=beginPractice(s);assert.equal(s.phase,'practice');assert.ok(byId[s.currentId]);assert.deepEqual(importProgress(exportProgress(s)),s);
 assert.equal(s.lessonPending,true);s=startExercise(s);s=submit(s,byId[s.currentId].answer);assert.throws(()=>submit(s,'answer'),/already answered/);
 s=advance(s);assert.deepEqual(importProgress(exportProgress(s)),s);
});
test('targeted corrections isolate ending/person/verb, no automatic fuzzy correctness',()=>{
 const q=byId['wish-we-taura-p'];
 assert.equal(evaluate(q,'Ndinoda kuti titaura').verdict,'partial');
 assert.match(evaluate(q,'Ndinoda kuti utaure').note,/you/);
 assert.match(evaluate(q,'Ndinoda kuti tishande').note,/kutaura/);
 assert.equal(evaluate(q,'Ndinoda kuti titaure').verdict,'correct');
});
test('self-reviewed answers are not confirmed nor mastered',()=>{
 let s=startExercise(beginPractice(assessed(),'subjunctive'));s=submit(s,'unknown alternate');s=markVariant(s);
 assert.equal(s.attempts.at(-1).verdict,'self');assert.equal(statistics(s).subjunctive.self,1);assert.deepEqual(importProgress(exportProgress(s)),s);
});
test('reject corrupt, tampered, incompatible, oversized files',()=>{
 assert.throws(()=>importProgress('nope'));
 const s=newSession('A');
 assert.throws(()=>importProgress(JSON.stringify({...s,schemaVersion:99})));
 assert.throws(()=>importProgress(JSON.stringify({...s,currentId:'constructor'})));
 assert.throws(()=>importProgress(' '.repeat(MAX_BYTES+1)));
 const a=submit(s,'incorrect');a.attempts[0].verdict='excellent';assert.throws(()=>importProgress(exportProgress(a)));
});
test('files exclude contact fields; extra imported fields sanitised',()=>{
 const s=newSession('Given');
 const imported=importProgress(JSON.stringify({...s,learner:{...s.learner,email:'test@example.invalid'},phone:'+26300000000'}));
 assert.equal(imported.learner.email,undefined);assert.equal(imported.phone,undefined);
});
test('adaptive sampling repeats neither recent IDs nor deterministic state mismatch',()=>{
 let s=startExercise(beginPractice(assessed(),'subject'));
 for(let i=0;i<30;i++){
  assert.equal(nextQuestion(s),nextQuestion(importProgress(exportProgress(s))));
  assert.ok(!s.attempts.slice(-12).some(a=>a.id===s.currentId));
  s=startExercise(advance(submit(s,byId[s.currentId].answer)));
 }
 assert.ok(statistics(s).subject.mastered);
});
test('sentence builder forms all supported regular combinations',()=>{
 for(const p of people)for(const v of verbs.slice(0,7))for(const t of ['general','now','future']){const x=sentence(p,v,t);assert.ok(x.sh&&x.en&&x.parts.length);}
 assert.equal(sentence(people.find(p=>p.id==='he'),verbs.find(v=>v.id==='bika'),'now').sh,'Ari kubika');
});

function assessmentWith(n){
 let s=newSession('Test','seed-2');
 for(let i=0;i<diagnosticIds.length;i++){s=advance(submit(s,i<n?byId[s.currentId].answer:''));}
 return s;
}
test('placement bands are provisional, transparent and fixed after assessment',()=>{
 assert.equal(placement(newSession('A')).level,null);
 for(const [n,b] of [[0,'Foundation'],[3,'Foundation'],[4,'Pattern builder'],[7,'Pattern builder'],[8,'Extending understanding'],[11,'Extending understanding']]){
  const s=assessmentWith(n);assert.equal(placement(s).confirmed,n);assert.equal(placement(s).level.name,b);
  assert.equal(placement(startExercise(beginPractice(s))).level.name,b);
 }
});
test('teaches before practice, stays on foundational gap and switches with a lesson',()=>{
 let s=beginPractice(assessmentWith(0));
 assert.equal(byId[s.currentId].skill,'subject');assert.equal(s.lessonPending,true);
 assert.throws(()=>submit(s,'anything'),/lesson/);
 s=startExercise(s);assert.equal(s.lessonPending,false);
 for(let i=0;i<12&&byId[s.currentId].skill==='subject';i++){
   s=advance(submit(s,byId[s.currentId].answer));
 }
 assert.equal(statistics(s).subject.mastered,true);
 assert.equal(byId[s.currentId].skill,'tense');assert.equal(s.lessonPending,true);
 assert.deepEqual(importProgress(exportProgress(s)),s);
});
test('guided answers are correct but excluded from independent mastery',()=>{
 let s=startExercise(beginPractice(assessmentWith(0),'subject'));
 for(let i=0;i<6;i++){
   s=revealHint(s);
   assert.deepEqual(importProgress(exportProgress(s)),s);
   s=submit(s,byId[s.currentId].answer);
   assert.equal(s.attempts.at(-1).assisted,true);
   assert.deepEqual(importProgress(exportProgress(s)),s);
   s=advance(s);assert.equal(s.hintUsed,false);
 }
 const x=statistics(s).subject;assert.equal(x.assisted,6);assert.equal(x.distinct,0);assert.equal(x.mastered,false);
});
test('legacy JSON resumes as a lesson if at fresh practice; keeps unfinished drafts and answered feedback',()=>{
 let s=startExercise(beginPractice(assessmentWith(3),'tense'));
 const legacy=x=>{const {lessonPending,hintUsed,...old}=x;return JSON.stringify(old)};
 assert.equal(importProgress(legacy(s)).lessonPending,true);
 s.draft='We are';assert.equal(importProgress(legacy(s)).draft,'We are');assert.equal(importProgress(legacy(s)).lessonPending,false);
 s=submit(s,byId[s.currentId].answer);assert.deepEqual(importProgress(legacy(s)),s);
});
