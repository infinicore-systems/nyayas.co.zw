// Public test credentials documented by Cloudflare; never use them in production.
const TEST_SITE = '1x00000000000000000000AA';
const TEST_SECRET = '1x0000000000000000000000000000000AA';
const ACTION = 'nyayas_welcome';
const json = (data, status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
export function verificationSettings(context, getEnv) {
  const sitekey=getEnv('TURNSTILE_SITE_KEY');
  const secret=getEnv('TURNSTILE_SECRET_KEY');
  const preview=context?.deploy?.context==='deploy-preview';
  // A partial configuration fails closed, as do dummy credentials on production.
  if(sitekey || secret){
    if(!sitekey || !secret || /^[123]x0{10}/.test(sitekey) || /^[123]x0{10}/.test(secret))return null;
    return {mode:'live',sitekey,secret};
  }
  return preview?{mode:'test',sitekey:TEST_SITE,secret:TEST_SECRET}:null;
}
export function makeHandler({getEnv,verifyFetch=fetch}) {
  return async (request,context) => {
    const settings=verificationSettings(context,getEnv);
    if(request.method==='GET')return json({mode:settings?.mode??'unconfigured',sitekey:settings?.sitekey??null,action:ACTION});
    if(request.method!=='POST')return json({verified:false},405);
    if(!settings)return json({verified:false},503);
    const url=new URL(request.url);
    if(request.headers.get('origin')!==url.origin)return json({verified:false},403);
    if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return json({verified:false},415);
    if(Number(request.headers.get('content-length'))>4096)return json({verified:false},413);
    let token;
    try{const body=await request.text();if(body.length>4096)return json({verified:false},413);({token}=JSON.parse(body));}catch{return json({verified:false},400);}
    if(typeof token!=='string'||!token.trim()||token.length>2048)return json({verified:false},400);
    try{
      const response=await verifyFetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:new URLSearchParams({secret:settings.secret,response:token}),signal:AbortSignal.timeout(8000)});
      if(!response.ok)return json({verified:false},502);
      const result=await response.json();
      // Dummy Siteverify responses intentionally have synthetic hostname/action.
      const verified=result.success===true&&(settings.mode==='test'||(result.action===ACTION&&String(result.hostname).toLowerCase()===url.hostname.toLowerCase()));
      return json({verified,mode:settings.mode},verified?200:403);
    }catch{return json({verified:false},502);}
  };
}
export default (request,context)=>makeHandler({getEnv:key=>Netlify.env.get(key)})(request,context);
