import { authenticatedApiFetch,readApiJson } from '../../lib/authenticatedApiClient.js'
import { apiFetch } from '../../lib/apiClient.js'
export async function auditApi(body,scope='mine',{anonymous=false}={}){
 const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{}
 const send=anonymous&&body?.action==='submit'?apiFetch:authenticatedApiFetch
 return readApiJson(await send(`/api/experience-audit?scope=${scope}`,options),'체험 정보를 처리하지 못했습니다.')
}
export function trackExperienceEvent(eventType,fields={}){
 let visitorKey=null,analyticsConsent=false
 try{analyticsConsent=localStorage.getItem('experience.analyticsConsent')==='true';if(analyticsConsent){const expires=Number(localStorage.getItem('experience.visitorExpires'));if(!expires||expires<Date.now()){localStorage.removeItem('experience.visitorKey');localStorage.setItem('experience.visitorExpires',String(Date.now()+30*86400000))}visitorKey=localStorage.getItem('experience.visitorKey')||crypto.randomUUID();localStorage.setItem('experience.visitorKey',visitorKey)}}catch{/* Tracking must not block use. */}
 void fetch('/api/experience-audit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'track',eventType,eventId:crypto.randomUUID(),...fields,visitorKey,analyticsConsent}),keepalive:true}).catch(()=>{})
}
