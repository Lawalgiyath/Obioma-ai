import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "@/components/Brand";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Obioma stores client measurements locally on your device.",
};

export default function PrivacyPage() {
  return (
    <>
      <header className="site-nav" style={{ position: "static" }}>
        <Link href="/" aria-label="Obioma home">
          <Brand />
        </Link>
        <Link href="/app" className="btn btn-dark btn-sm">
          Open workshop
        </Link>
      </header>

      <main id="main" style={{ maxWidth: 720, margin: "0 auto", padding: "48px 24px 96px" }}>
        <Link href="/" className="btn btn-ghost btn-sm" style={{ marginLeft: -12, marginBottom: 16 }}>
          <ArrowLeft size={16} strokeWidth={1.5} />
          Back to Obioma
        </Link>

        <h1 style={{ fontSize: 32, lineHeight: 1.15, letterSpacing: "-0.02em" }}>Privacy and local data</h1>
        <p style={{ marginTop: 12, color: "var(--text-3)", fontSize: 14 }}>Last updated December 2026</p>

        <div style={{ display: "grid", gap: 24, marginTop: 32, color: "var(--text-2)", lineHeight: "25px" }}>
          <section>
            <h2 style={{ fontSize: 18, color: "var(--text)", marginBottom: 8 }}>Measurements stay on your device</h2>
            <p>
              Client names, phone numbers, notes and body measurements entered in Obioma are saved in your browser&apos;s local storage so the workshop continues to work without mobile data. They are not uploaded to a remote server during 2D pattern drafting or yardage layout.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, color: "var(--text)", marginBottom: 8 }}>Fabric photos in 3D studio</h2>
            <p>
              When you choose a fabric photo from your phone or computer to preview it on the garment silhouette, the image stays inside your browser session and is discarded when you close or reload the tab.
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, color: "var(--text)", marginBottom: 8 }}>Backups and deletion</h2>
            <p>
              You can export your entire client book as a JSON file or clear all saved records from your device at any time in{" "}
              <Link href="/app/settings" className="link">
                Settings
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 style={{ fontSize: 18, color: "var(--text)", marginBottom: 8 }}>Cloud rendering when enabled</h2>
            <p>
              Optional cloud services such as headless Blender cloth simulation and workshop background removal will send only the specific pattern SVG or garment photo you submit for that job, and will always require your explicit action before using a cloud credit.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
