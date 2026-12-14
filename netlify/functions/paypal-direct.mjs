import {createHmac,timingSafeEqual} from 'node:crypto';
import {json,required,paypalAccessToken,paypalBase} from './_shared.mjs';
const PLAN='P-37V3148205946180ENMPZHLQ';
const sign=id=>createHmac('sha256',required('PAYPAL_CLIENT_SECRET')).update('pinkpdf-direct:'+id).digest('hex');
function read(event){const v=(event.headers.cookie||event.headers.Cookie||'').match(/(?:^|;\s*)pinkpdf_sub=([^;]+)/)?.[1]||'';const [id,sig]=v.split('.');if(!/^I-[A-Z0-9]+$/i.test(id||'')||! /^[a-f0-9]{64}$/.test(sig||''))return null;return timingSafeEqual(Buffer.from(sig),Buffer.from(sign(id)))?id:null;}
async function api(path,method='GET',body){const token=await paypalAccessToken();const r=await fetch(paypalBase()+path,{method,headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});if(!r.ok)throw Error('PayPal request failed');return r.json();}
export async function handler(event){try{
if(required('PAYPAL_MODE').toLowerCase()!=='live')return json(503,{error:'Live payments are not configured.'});
const id=read(event);
if(event.httpMethod==='GET'){if(!id)return json(200,{status:'free',tier:'free'});const s=await api('/v1/billing/subscriptions/'+id);const active=s.plan_id===PLAN&&s.status==='ACTIVE'&&!!s.billing_info?.last_payment?.time;return json(200,{status:active?'active':String(s.status||'pending').toLowerCase(),tier:active?'premium':'free',approval_url:s.status==='APPROVAL_PENDING'?s.links?.find(l=>l.rel==='approve')?.href:undefined});}
if(event.httpMethod!=='POST')return json(405,{error:'Method not allowed'});
const site=new URL(required('SITE_URL')).origin;if(event.headers.origin!==site)return json(403,{error:'Invalid origin'});
if(id){const old=await api('/v1/billing/subscriptions/'+id);if(['ACTIVE','SUSPENDED','APPROVED','APPROVAL_PENDING'].includes(old.status)){const approval=old.links?.find(l=>l.rel==='approve')?.href;return approval&&old.status==='APPROVAL_PENDING'?json(200,{approval_url:approval}):json(409,{error:'An existing subscription is associated with this browser. Manage it in PayPal.'});}}
const s=await api('/v1/billing/subscriptions','POST',{plan_id:PLAN,application_context:{brand_name:'Pink PDF Plus',user_action:'SUBSCRIBE_NOW',return_url:site+'/account.html?subscription=success',cancel_url:site+'/account.html?subscription=cancelled'}});const approval=s.links?.find(l=>l.rel==='approve')?.href;if(!approval||!/^I-[A-Z0-9]+$/i.test(s.id))throw Error('Invalid PayPal response');const out=json(200,{approval_url:approval});out.headers['Set-Cookie']=`pinkpdf_sub=${s.id}.${sign(s.id)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=34560000`;return out;
}catch(e){return json(502,{error:'Unable to contact PayPal. Please try again.'});}}
