import { Heart, ShieldCheck, ArrowRight } from "lucide-react";
import Link from "next/link";

type MonthlyGift = { amount: number; url: string };

export default function DonateClient({oneTime, monthly, legacyMonthly}: {
  oneTime?: string;
  monthly: MonthlyGift[];
  legacyMonthly?: string;
}) {
  const available = !!oneTime || monthly.length > 0 || !!legacyMonthly;
  return <div className="donation-form">
    <div className="donation-title"><Heart size={25} aria-hidden="true"/><h2>Make a donation</h2></div>
    {!available && <p>Online donations are temporarily unavailable. <Link className="quiet-link" href="/contact">Contact the masjid</Link> about giving in person.</p>}
    {oneTime && <section className="donation-option" aria-labelledby="one-time-title">
      <h3 id="one-time-title">One-time gift</h3>
      <p>Give any amount to support the masjid. Choose the amount on the secure Stripe checkout.</p>
      <a className="fwb-button solid full" href={oneTime}>Make a one-time donation <ArrowRight size={18} aria-hidden="true"/></a>
    </section>}
    {(monthly.length > 0 || legacyMonthly) && <section className="donation-option" aria-labelledby="monthly-title">
      <h3 id="monthly-title">Give monthly</h3>
      <p>Support the masjid throughout the year with a recurring donation, billed automatically each month.</p>
      {monthly.length > 0 ? <div className="monthly-gifts">
        {monthly.map(({amount,url})=><a className="monthly-gift" key={amount} href={url} aria-label={`Donate $${amount} every month`}>
          <strong>${amount}</strong><span>per month</span><ArrowRight size={16} aria-hidden="true"/>
        </a>)}
      </div> : <a className="fwb-button solid full" href={legacyMonthly}>Continue to monthly checkout <ArrowRight size={18} aria-hidden="true"/></a>}
      <p className="small">To change or cancel monthly giving, <Link className="quiet-link" href="/contact">contact the masjid</Link>.</p>
    </section>}
    {available && <p className="small secure-note"><ShieldCheck size={19} aria-hidden="true"/> Payment details are entered on Stripe, not on this website.</p>}
  </div>;
}
