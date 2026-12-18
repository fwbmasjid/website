import React from "react";
import { Metadata } from "next";
import { FWB } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy for the Islamic Da’awa Center of Fort Walton Beach.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="page-enter" style={{ minHeight: "80vh", background: "#fdfdfd" }}>
      {/* Page Header */}
      <div
        style={{
          background: `linear-gradient(135deg,${FWB.primaryDark},${FWB.primary})`,
          padding: "80px 24px",
          textAlign: "center",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div className="geo-bg" style={{ position: "absolute", inset: 0, opacity: 0.35 }} />
        <div style={{ position: "relative" }}>
          <h1
            style={{
              fontFamily: "Georgia,serif",
              fontSize: "clamp(36px,5vw,48px)",
              fontWeight: 600,
              color: "#fff",
              marginBottom: 16,
            }}
          >
            Privacy Policy
          </h1>
          <p
            style={{
              fontSize: 15,
              color: "rgba(255,255,255,.85)",
              maxWidth: 600,
              margin: "0 auto",
              fontFamily: "Arial,Helvetica,sans-serif",
            }}
          >
            Last updated: December 17, 2026
          </p>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: 840, margin: "0 auto", padding: "64px 24px" }}>
        <div
          style={{
            fontFamily: "Arial,Helvetica,sans-serif",
            fontSize: 15,
            lineHeight: 1.8,
            color: FWB.text,
            display: "flex",
            flexDirection: "column",
            gap: 28,
          }}
        >
          <p>
            Welcome to the Islamic Da’awa Center of Fort Walton Beach (FWB). We respect your privacy and are committed to protecting any personal information that you may provide to us through our website. This Privacy Policy explains what information we may collect, how we use it, and your rights concerning that information.
          </p>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              1. Information We Collect
            </h2>
            <p style={{ marginBottom: 12 }}>
              We may collect personal information that you voluntarily provide to us when you:
            </p>
            <ul style={{ paddingLeft: 24, display: "flex", flexDirection: "column", gap: 8, color: FWB.textMuted }}>
              <li><strong>Contact Us:</strong> If you email or call the masjid directly, the staff may receive your contact information and message.</li>
              <li><strong>Make a Donation:</strong> The donation preview does not collect payment or card details. The live ConnectMazjid portal and any configured Stripe Payment Links are operated by their respective payment service providers.</li>
              <li><strong>Sponsor an Iftar:</strong> We collect your name, phone number, and reservation details so FWB staff can coordinate your sponsorship.</li>
              <li><strong>Site access:</strong> The site uses Cloudflare for hosting and security; the embedded ConnectMazjid widgets may process browser information under their own privacy policies.</li>
            </ul>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              2. How We Use Your Information
            </h2>
            <p style={{ marginBottom: 12 }}>
              The information we collect is used in the following ways:
            </p>
            <ul style={{ paddingLeft: 24, display: "flex", flexDirection: "column", gap: 8, color: FWB.textMuted }}>
              <li>To respond to your inquiries or support requests.</li>
              <li>To coordinate donations received through the payment providers.</li>
              <li>To coordinate iftar sponsorships and respond to community inquiries.</li>
              <li>To improve our website's functionality and user experience.</li>
            </ul>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              3. Information Sharing and Disclosure
            </h2>
            <p>
              We do <strong>not</strong> sell, rent, or trade your personal information to third parties. We may share your information only with trusted third-party service providers (like our payment processor) strictly for the purpose of facilitating our services. We may also disclose information if required by law or to protect the safety and rights of our community.
            </p>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              4. Data Security
            </h2>
            <p>
              We implement reasonable security measures to maintain the safety of your personal information. However, please be aware that no method of transmission over the internet or method of electronic storage is 100% secure.
            </p>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              5. Third-Party Links
            </h2>
            <p>
              Our website may contain links to external sites (such as our social media pages or third-party fundraising campaigns). We are not responsible for the privacy practices or the content of these external websites.
            </p>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              6. Changes to This Privacy Policy
            </h2>
            <p>
              We may update our Privacy Policy from time to time. Any changes will be posted on this page with an updated "Last Updated" date. We encourage you to review this policy periodically.
            </p>
          </div>

          <div>
            <h2 style={{ fontFamily: "Georgia,serif", fontSize: 28, fontWeight: 600, color: FWB.primaryDark, marginBottom: 16 }}>
              7. Contact Us
            </h2>
            <p>
              If you have any questions or concerns about this Privacy Policy or our data practices, please contact us at:
            </p>
            <div style={{ marginTop: 12, padding: 20, background: FWB.bgCard, border: `1px solid ${FWB.border}`, borderRadius: 8 }}>
              <strong>Islamic Da’awa Center of Fort Walton Beach</strong><br/>
              300 South Ave<br/>
              Fort Walton Beach, FL 32547<br/>
              <br/>
              <a href="/contact" style={{ color: FWB.primary, textDecoration: "none", fontWeight: 500 }}>Go to Contact Page →</a>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
