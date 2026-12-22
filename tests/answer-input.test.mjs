import {test} from 'node:test';
import assert from 'node:assert/strict';
import {focusCurrentView,bindAnswerInput} from '../public/answer-input.mjs';

function fixture(options={}) {
  const doc={activeElement:null};
  const events={};
  const field={ownerDocument:doc,disabled:false,readOnly:false,value:'',
    focus(){doc.activeElement=this;},addEventListener(type,fn){events[type]=fn;},...options};
  const main={querySelector(selector){assert.equal(selector,'#answer');return field;},focus(){doc.activeElement=this;}};
  return {doc,events,field,main};
}

test('written question receives focus when opened or advanced',()=>{
  const {doc,field,main}=fixture();
  doc.activeElement=main;
  focusCurrentView(main);
  assert.equal(doc.activeElement,field);
});

test('tap restores focus and typing, composition and paste update the complete draft',()=>{
  const {doc,events,field,main}=fixture();let draft='';
  bindAnswerInput(field,value=>{draft=value;});
  doc.activeElement=main;
  events.click();
  assert.equal(doc.activeElement,field);
  field.value='Ndinoda';events.input();assert.equal(draft,'Ndinoda');
  field.value='Ndinoda kuti titaure';events.input();assert.equal(draft,'Ndinoda kuti titaure');
});

test('checked answers remain read-only, and non-text questions focus the page',()=>{
  for(const options of [{readOnly:true},{disabled:true}]){
    const {doc,events,field,main}=fixture(options);
    bindAnswerInput(field,()=>assert.fail('Checked answers cannot change'));
    focusCurrentView(main);
    assert.equal(doc.activeElement,main);
    assert.deepEqual(events,{});
  }
  const {doc,main}=fixture();
  main.querySelector=()=>null;
  focusCurrentView(main);
  assert.equal(doc.activeElement,main);
});
