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

test('explicit hint toggles panel and records only reveals, without rebuilding answer',async()=>{
  const {bindHint}=await import('../public/answer-input.mjs');
  const panel={hidden:true},events={},attrs={};
  const button={textContent:'Need a hint?',addEventListener(k,v){events[k]=v;},setAttribute(k,v){attrs[k]=v;}};
  let reveals=0;
  bindHint(button,panel,()=>reveals++);
  events.click();assert.equal(panel.hidden,false);assert.equal(attrs['aria-expanded'],'true');assert.equal(reveals,1);
  events.click();assert.equal(panel.hidden,true);assert.equal(attrs['aria-expanded'],'false');assert.equal(reveals,1);
  events.click();assert.equal(panel.hidden,false);assert.equal(reveals,2);
});
