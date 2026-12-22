import test from 'node:test';
import assert from 'node:assert/strict';
import {byId,questions,shonaAlternates} from '../public/curriculum.mjs';
import {evaluate,normalize,newSession,submit,markVariant,statistics,exportProgress,importProgress} from '../public/engine.mjs';
const grade=(id,answer)=>evaluate(byId[id],answer);

test('an unrelated answer is never described as possibly valid',()=>{
  for(const q of questions)assert.equal(evaluate(q,'banana').verdict,'missed',q.id);
});
test('person, time and verb mistakes are named in both directions',()=>{
  const cases=[
    ['subject-we-shanda-p','Unoshanda',/u- \(you\).*ti-/],
    ['subject-we-shanda-p','Tichashanda',/future.*general present/],
    ['subject-we-shanda-p','Tinotaura',/kutaura.*kushanda/],
    ['subject-we-shanda-p','Tinoshandi',/ending/],
    ['subject-we-shanda-r','They work',/ti- \(we\), not they/],
    ['tense-future-we-shanda-r','We are working',/happening now.*future/],
    ['tense-now-we-shanda-r','We are talking',/kushanda \(work\), not speak/]
  ];
  for(const [id,answer,note] of cases){const r=grade(id,answer);assert.equal(r.verdict,'partial',answer);assert.match(r.note,note);}
  assert.equal(grade('subject-we-shanda-p','Vachataura').verdict,'missed');
});
test('no accepted answer to one regular sentence is marked right for a different one',()=>{
  const regular=questions.filter(q=>q.meta?.pattern&&q.direction==='en-sn');
  for(const q of regular)for(const other of regular){
    if(evaluate(q,other.answer).verdict!=='correct')continue;
    const same=q.meta.verb===other.meta.verb&&q.prompt.replace(' (plural)','')===other.prompt.replace(' (plural)','');
    assert.ok(same,q.prompt+' accepted '+other.answer);
  }
});
test('contractions and equivalent English wording are accepted',()=>{
  for(const [id,answer] of [['tense-now-we-shanda-r',"We're working"],['tense-now-he-shanda-r','He’s working'],['tense-future-we-shanda-r',"We'll work"],['tense-future-we-taura-r','we shall talk'],['tense-now-they-taura-r','They are talking'],['what-do-r',"What're you doing?"],['can-no-r','I can not']])assert.equal(grade(id,answer).verdict,'correct',answer);
  assert.equal(normalize('He or she won’t go'),'he/she will not go');
});
test('alternative Shona answers are accepted, with mu- explained',()=>{
  for(const [id,list] of Object.entries(shonaAlternates))for(const answer of list)assert.equal(grade(id+'-p',answer).verdict,'correct',answer);
  assert.match(grade('subject-you-shanda-p','Munoshanda').note,/respectful or plural/);
  assert.equal(grade('subject-youpl-shanda-p','Unoshanda').verdict,'partial');
});
test('close spellings and related wording are not called wrong',()=>{
  assert.equal(grade('know-no-p','Handizive').verdict,'partial');
  assert.equal(grade('repeat-r','Please repeat').verdict,'review');
  assert.equal(grade('my-dog-r',"I don't know").verdict,'skipped');
  assert.equal(grade('know-where-he-r',"I don't know").verdict,'review');
});
test('a learner can still record their own wording as valid, without it counting as confirmed',()=>{
  const s=markVariant(submit(newSession('Rudo','seed'),'banana'));
  assert.equal(s.attempts[0].verdict,'self');
  assert.equal(statistics(s).questions.correct,0);
  assert.deepEqual(importProgress(exportProgress(s)),s);
});
