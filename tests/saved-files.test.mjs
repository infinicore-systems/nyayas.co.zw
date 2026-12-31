import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {byId, CURRICULUM} from '../public/curriculum.mjs';
import {newSession, submit, advance, exportProgress, importProgress, evaluate, feedbackNote, statistics} from '../public/engine.mjs';
import {MIGRATIONS, migrateProgress} from '../public/migrations.mjs';

const fixtures=new URL('./fixtures/',import.meta.url);
const read=name=>readFileSync(new URL(name,fixtures),'utf8');
const released=readdirSync(fixtures).filter(name=>name.startsWith('v'));

test('files saved by every released version still open with nothing lost',()=>{
  assert.ok(released.length>=7);
  for(const name of released){
    const file=JSON.parse(read(name)), state=importProgress(read(name));
    assert.deepEqual(state.attempts,file.attempts,name);
    for(const key of ['phase','diagnosticIndex','currentId','draft','answered','seed','focus','focusFrom'])assert.equal(state[key],file[key],name+' '+key);
    assert.deepEqual(importProgress(exportProgress(state)),state,name);
  }
});

test('exercises from a released version exist, or a migration leads away from it',()=>{
  for(const name of readdirSync(fixtures).filter(n=>n.startsWith('exercise-ids-'))){
    const version=name.slice('exercise-ids-'.length,-'.json'.length);
    if(version!==CURRICULUM){assert.ok(MIGRATIONS.some(s=>s.from===version),version);continue;}
    const missing=JSON.parse(read(name)).filter(id=>!Object.hasOwn(byId,id));
    assert.deepEqual(missing,[],'Removing or renaming exercises needs a new curriculum version and a migration.');
  }
});

test('a result recorded under earlier grading rules is kept, with a matching explanation',()=>{
  // The recorded results differ from what today's rules give, as after a correction.
  const s=submit(newSession('Rudo','seed'),'What are you doing?');
  assert.equal(evaluate(byId[s.currentId],s.draft).verdict,'correct');
  const older={...s,attempts:[{...s.attempts[0],verdict:'review'}]};
  const state=importProgress(exportProgress(older));
  assert.equal(state.attempts[0].verdict,'review');
  assert.equal(statistics(state).questions.correct,0);
  assert.match(feedbackNote(byId[s.currentId],state.attempts[0]),/not confirmed when you answered/);
  assert.equal(advance(state).diagnosticIndex,1);
});

test('current results keep their specific explanation',()=>{
  const q=byId['wish-we-taura-p'], answer='Ndinoda kuti titaura';
  assert.match(feedbackNote(q,{answer,verdict:'partial'}),/-a changes to -e/);
  assert.match(feedbackNote(q,{answer,verdict:'self'}),/self-reviewed/);
});

test('files move through each curriculum version in turn',()=>{
  const rename=(from,to)=>file=>({...file,currentId:file.currentId===from?to:file.currentId,attempts:file.attempts.map(a=>a.id===from?{...a,id:to}:a)});
  const file=JSON.parse(read('v0.2.0-practice-feedback.json'));
  const latest=file.currentId;
  const old={...file,curriculumVersion:'A',currentId:'first',attempts:file.attempts.map(a=>a.id===latest?{...a,id:'first'}:a)};
  const migrations=[{from:'B',to:'C',migrate:rename('second',latest)},{from:'A',to:'B',migrate:rename('first','second')}];
  const state=importProgress(JSON.stringify(old),{curriculum:'C',migrations});
  assert.equal(state.curriculumVersion,'C');
  assert.equal(state.currentId,latest);
  assert.equal(state.attempts.length,file.attempts.length);
});

test('unknown versions and circular steps stop with a clear message',()=>{
  const file=JSON.stringify({...newSession('Rudo'),curriculumVersion:'2099.1.1'});
  assert.throws(()=>importProgress(file),/does not recognise/);
  const loop=[{from:'A',to:'B',migrate:x=>x},{from:'B',to:'A',migrate:x=>x}];
  assert.throws(()=>migrateProgress({curriculumVersion:'A'},'C',loop),/does not recognise/);
});
