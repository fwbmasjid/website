import "server-only";
import { donationMessage,staffEmail,validEmail } from "./email-content";
import { donationReference, isDonationSession } from "./stripe-data";
import { ledger,stripeConfig } from "./stripe-server";
import { store } from "./store";
import { sendTransactionalEmail,transactionalEmailReady } from "./transactional-email";

// Call only after signature/account verification and successful ledger ingestion.
// A paid gift must be scoped to the masjid ledger, not merely to the Stripe account.
export async function emailPaidDonation(event:{type:string;created:number;data:{object:Record<string,any>}}){
  if(!stripeConfig().live||!transactionalEmailReady()||Date.now()/1000-event.created>3*86400)return;
  const object=event.data.object;
  if(!object.livemode||typeof object.id!=="string")return;
  let recipient:unknown,name:unknown;
  if((event.type==="checkout.session.completed"||event.type==="checkout.session.async_payment_succeeded")&&
      object.mode==="payment"&&object.payment_status==="paid"&&isDonationSession(object)&&/^cs_[A-Za-z0-9_]+$/.test(object.id)){
    recipient=object.customer_details?.email;
    name=object.customer_details?.name;
  }else if(event.type==="invoice.paid"&&/^in_[A-Za-z0-9_]+$/.test(object.id)){
    recipient=object.customer_email;
    name=object.customer_name;
  }else return;
  if(!validEmail(recipient))return;
  const db=ledger();
  const gift=await db.getGift(object.id);
  if(!gift||gift.status!=="paid"||await db.emailedGift(gift.id))return;
  const settings=await store.getSettings(true);
  const message=donationMessage(recipient,gift.amount,gift.currency,gift.kind,staffEmail(settings.email),{
    name, reference:donationReference(gift.id), campaignSlug:gift.campaignSlug,
    paidAt:gift.kind==="monthly"&&Number.isSafeInteger(object.status_transitions?.paid_at)&&object.status_transitions.paid_at>0
      ?object.status_transitions.paid_at:event.created,
  });
  if(!message)return;
  await sendTransactionalEmail(message,"donation-thanks/"+gift.id);
  await db.markEmailedGift(gift.id);
}
