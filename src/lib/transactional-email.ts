import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { emailPayload, validEmail, type Message } from "./email-content";

function apiKey():string {
  try {
    const env=getCloudflareContext().env as CloudflareEnv & {RESEND_API_KEY?:string};
    return env.RESEND_API_KEY||"";
  } catch {
    return process.env.RESEND_API_KEY||"";
  }
}
export function transactionalEmailReady() { return /^re_[A-Za-z0-9_-]+$/.test(apiKey()); }

// Only server-side code can call this. Use stable, non-personal idempotency
// identifiers; never put email addresses, message contents or keys into logs.
export async function sendTransactionalEmail(message:Message,key:string) {
  const token=apiKey();
  if(!/^re_[A-Za-z0-9_-]+$/.test(token))throw new Error("Transactional email not configured");
  if(!validEmail(message.to)||(message.replyTo&&!validEmail(message.replyTo)))throw new Error("Invalid email address");
  if(!/^[A-Za-z0-9_/-]{1,256}$/.test(key))throw new Error("Invalid email identifier");
  const result=await fetch("https://api.resend.com/emails",{
    method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","Idempotency-Key":key},
    body:JSON.stringify(emailPayload(message)),cache:"no-store",signal:AbortSignal.timeout(7000),
  });
  if(!result.ok)throw new Error("Transactional email provider returned HTTP "+result.status);
  return true;
}
