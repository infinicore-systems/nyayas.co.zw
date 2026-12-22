import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,exerciseHint} from '../public/lessons.mjs';
import {skills,questions} from '../public/curriculum.mjs';
test('all nine skills teach with contrasting examples before exercises',()=>{
  for(const s of skills){
    const l=lessons[s.id];assert.ok(l.goal&&l.intro&&l.takeaway);
    assert.ok(l.examples.length>=3);
    for(const ex of l.examples)assert.ok(ex.sh&&ex.en&&ex.parts.length);
  }
});
test('every exercise has a non-empty relevant hint',()=>{
  for(const q of questions)assert.ok(exerciseHint(q).trim().length>20,q.id);
});
