import test from 'node:test';
import assert from 'node:assert/strict';
import {makeHandler,verificationSettings} from '../netlify/functions/welcome-verify.mjs';
const preview={deploy:{context:'deploy-preview'}},prod={deploy:{context:'production'}},host='https://nyayas.co.zw',url=host+'/.netlify/functions/welcome-verify';
const blank=()=>undefined;
const env=k=>({TURNSTILE_SITE_KEY:'live-sitekey',TURNSTILE_SECRET_KEY:'live-secret'}[k]);
const post=(token='some-token',origin=host)=>new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({token})});
test('dummy credentials only on deploy previews; missing or partial settings fail closed',()=>{
  assert.equal(verificationSettings(preview,blank).mode,'test');
  assert.equal(verificationSettings(prod,blank),null);
  assert.equal(verificationSettings(preview,k=>k==='TURNSTILE_SITE_KEY'?'partial':undefined),null);
  assert.equal(verificationSettings(prod,k=>k==='TURNSTILE_SITE_KEY'?'1x00000000000000000000AA':'1x0000000000000000000000000000000AA'),null);
});
test('config exposes sitekey but never secret',async()=>{
  const h=makeHandler({getEnv:env});const r=await h(new Request(url),prod);assert.equal(r.status,200);const data=await r.json();assert.equal(data.mode,'live');assert.equal(data.sitekey,'live-sitekey');assert.ok(!JSON.stringify(data).includes('live-secret'));
});
test('valid live token requires provider success, action, hostname',async()=>{
  for(const [result,expected] of [[{success:true,action:'nyayas_welcome',hostname:'nyayas.co.zw'},true],[{success:true,action:'bad',hostname:'nyayas.co.zw'},false],[{success:true,action:'nyayas_welcome',hostname:'bad.example'},false],[{success:false},false]]){
    const h=makeHandler({getEnv:env,verifyFetch:async (target,options)=>{assert.equal(target,'https://challenges.cloudflare.com/turnstile/v0/siteverify');assert.equal(options.body.get('secret'),'live-secret');return Response.json(result);}});
    const r=await h(post(),prod);assert.equal((await r.json()).verified,expected);
  }
});
test('test mode still calls provider; provider failure does not unlock',async()=>{
  for(const success of [true,false]){
    const h=makeHandler({getEnv:blank,verifyFetch:async()=>Response.json({success,hostname:'example.com'})});
    const r=await h(post(),preview);assert.equal((await r.json()).verified,success);
  }
});
test('cross-origin, malformed, oversized, missing config and provider failure rejected',async()=>{
  const h=makeHandler({getEnv:env,verifyFetch:async()=>{throw Error('network');}});
  assert.equal((await h(post('token','https://bad.example'),prod)).status,403);
  assert.equal((await h(post(''),prod)).status,400);
  assert.equal((await h(post('x'.repeat(2049)),prod)).status,400);
  assert.equal((await h(post(),prod)).status,502);
  assert.equal((await makeHandler({getEnv:blank})(post(),prod)).status,503);
});
