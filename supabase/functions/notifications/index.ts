import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
const env=(k:string)=>Deno.env.get(k)||'';
Deno.serve(async req=>{
 if(req.method!=='POST'||!env('NOTIFICATION_CRON_SECRET')||req.headers.get('x-cron-secret')!==env('NOTIFICATION_CRON_SECRET'))return new Response('Unauthorized',{status:401});
 const db=createClient(env('SUPABASE_URL'),env('SUPABASE_SERVICE_ROLE_KEY'));
 const queued=await db.rpc('enqueue_notifications');if(queued.error)return new Response('Queue failed',{status:500});
 await db.from('notification_deliveries').update({status:'failed',last_error:'Retry limit reached'}).eq('status','sending').gte('attempts',5).lte('next_attempt',new Date().toISOString());
 const {data,error}=await db.rpc('claim_notification_deliveries');if(error)return new Response('Claim failed',{status:500});
 for(const job of data??[]){let status='sent',last_error:null|string=null;
 try{
 const [p,n,u]=await Promise.all([db.from('notification_preferences').select('*').eq('user_id',job.user_id).single(),db.from('notifications').select('*').eq('id',job.notification_id).single(),db.auth.admin.getUserById(job.user_id)]);
 if(p.error||n.error||u.error)throw Error('Record lookup failed');
 if(!p.data[n.data.kind]||!p.data[job.channel+'_enabled']){status='cancelled';}
 else if(job.channel==='email'){
 if(!env('RESEND_API_KEY')||!env('NOTIFICATION_FROM'))throw Error('Email not configured');
 const user=u.data.user;if(!user?.email||!user.email_confirmed_at){status='cancelled';}else{
 const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env('RESEND_API_KEY'),'Content-Type':'application/json','Idempotency-Key':job.id},body:JSON.stringify({from:env('NOTIFICATION_FROM'),to:[user.email],subject:'Digital Saathi notification',text:'You have a new notification. Open Digital Saathi to view it.'}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('Email provider HTTP '+r.status);}
 }else{
 const s=await db.from('notification_subscriptions').select('subscription').eq('id',job.target).eq('user_id',job.user_id).maybeSingle();if(s.error)throw Error('Subscription lookup failed');if(!s.data){status='cancelled';}else{
 const endpoint=new URL(s.data.subscription.endpoint);if(endpoint.protocol!=='https:'||!['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','notify.windows.com'].some(h=>endpoint.hostname===h||endpoint.hostname.endsWith('.'+h)))throw Error('Unsupported push endpoint');
 webpush.setVapidDetails(env('VAPID_SUBJECT'),env('VAPID_PUBLIC_KEY'),env('VAPID_PRIVATE_KEY'));
 try{await webpush.sendNotification(s.data.subscription,JSON.stringify({id:job.notification_id}),{TTL:3600,timeout:15000});}catch(e){if([404,410].includes((e as {statusCode:number}).statusCode)){await db.from('notification_subscriptions').delete().eq('id',job.target);status='cancelled';}else throw Error('Push provider failed');}
 }}
 }catch(e){status=job.attempts>=5?'failed':'pending';last_error=e instanceof Error?e.message.slice(0,100):'Delivery failed';}
 const result=await db.from('notification_deliveries').update({status,last_error,next_attempt:new Date(Date.now()+Math.min(60,2**job.attempts)*60000).toISOString()}).eq('id',job.id).eq('attempts',job.attempts);if(result.error)console.error('Delivery status update failed');
 }
 return Response.json({processed:data?.length??0});
});
