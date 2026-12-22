import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,byId,skills,diagnosticIds,people,verbs,sentence} from '../public/curriculum.mjs';
import {newSession,submit,advance,beginPractice,exportProgress,importProgress,evaluate,statistics,markVariant,nextQuestion,normalize,MAX_BYTES} from '../public/engine.mjs';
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
 s=submit(s,byId[s.currentId].answer);assert.throws(()=>submit(s,'answer'),/already answered/);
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
 let s=beginPractice(assessed(),'subjunctive');s=submit(s,'unknown alternate');s=markVariant(s);
 assert.equal(s.attempts.at(-1).verdict,'self');assert.equal(statistics(s).subjunctive.self,1);assert.deepEqual(importProgress(exportProgress(s)),s);
});
test('reject corrupt, tampered, incompatible, oversized files',()=>{
 assert.throws(()=>importProgress('nope'));
 const s=newSession('A');
 assert.throws(()=>importProgress(JSON.stringify({...s,schemaVersion:99})));
 assert.throws(()=>importProgress(JSON.stringify({...s,currentId:'constructor'})));
 assert.throws(()=>importProgress(' '.repeat(MAX_BYTES+1)));
 let a=submit(s,'incorrect');a.attempts[0].verdict='correct';assert.throws(()=>importProgress(exportProgress(a)));
});
test('files exclude contact fields; extra imported fields sanitised',()=>{
 const s=newSession('Given');
 const imported=importProgress(JSON.stringify({...s,learner:{...s.learner,email:'test@example.invalid'},phone:'+26300000000'}));
 assert.equal(imported.learner.email,undefined);assert.equal(imported.phone,undefined);
});
test('adaptive sampling repeats neither recent IDs nor deterministic state mismatch',()=>{
 let s=beginPractice(assessed(),'subject');
 for(let i=0;i<30;i++){
  assert.equal(nextQuestion(s),nextQuestion(importProgress(exportProgress(s))));
  assert.ok(!s.attempts.slice(-12).some(a=>a.id===s.currentId));
  s=advance(submit(s,byId[s.currentId].answer));
 }
 assert.ok(statistics(s).subject.mastered);
});
test('sentence builder forms all supported regular combinations',()=>{
 for(const p of people)for(const v of verbs.slice(0,7))for(const t of ['general','now','future']){const x=sentence(p,v,t);assert.ok(x.sh&&x.en&&x.parts.length);}
 assert.equal(sentence(people.find(p=>p.id==='he'),verbs.find(v=>v.id==='bika'),'now').sh,'Ari kubika');
});
