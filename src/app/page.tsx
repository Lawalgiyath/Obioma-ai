import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Box,
  Check,
  ImageMinus,
  Layers,
  PenTool,
  Printer,
  Scissors,
  WifiOff,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import LandingPreview from "@/components/LandingPreview";
import PatternSvg from "@/components/PatternSvg";
import { draftBlouseAndGown, layoutOnFabric } from "@/lib/draft";
import { SAMPLE_MEASUREMENTS } from "@/lib/types";

export default function HomePage() {
  const sampleDraft = draftBlouseAndGown(SAMPLE_MEASUREMENTS, { skirt: true, sleeve: true });
  const sampleLayout = layoutOnFabric(sampleDraft.pieces, 45, 0.5);

  return (
    <>
      <header className="site-nav">
        <Link href="/" aria-label="Obioma home">
          <Brand />
        </Link>
        <nav className="site-nav-links" aria-label="Primary">
          <a href="#how-it-works">How it works</a>
          <a href="#modules">Modules</a>
          <a href="#pricing">Pricing</a>
        </nav>
        <div className="site-nav-right">
          <Link href="/sign-in" style={{ color: "var(--text-2)" }}>
            Sign in
          </Link>
          <Link href="/app" className="btn btn-dark btn-sm">
            Open workshop
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-h">
          <div className="hero-scene" aria-hidden="true">
            <Image
              src="/hero-workshop.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              quality={85}
            />
          </div>

          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-kicker fade-up">
                <span>Offline pattern drafting for tailors</span>
              </div>
              <h1 id="hero-h" className="fade-up d1">
                Measurements in, cutting guide out
              </h1>
              <p className="hero-sub fade-up d2">
                Record women&apos;s and men&apos;s measurements once, draft bodice, corset, senator or trouser blocks with chalk-on-cloth marks, track orders and balances, and work alongside Master Cutter AI
              </p>
              <div className="hero-actions fade-up d2">
                <Link href="/app/pattern" className="btn btn-primary btn-lg">
                  Draft a pattern
                  <ArrowRight size={16} strokeWidth={1.5} />
                </Link>
                <Link href="/app/client" className="btn btn-secondary btn-lg">
                  Add a client
                </Link>
              </div>
            </div>

            <div className="hero-preview fade-up d2">
              <LandingPreview />
            </div>
          </div>
        </section>

        <div className="tape" aria-hidden="true" />

        <section id="how-it-works" className="section" aria-labelledby="how-h">
          <div className="section-head">
            <h2 id="how-h">Built around how a workshop actually cuts</h2>
            <p>
              No subscription wall before your first cut, and no waiting on weak network signals in the middle of a fitting
            </p>
          </div>

          <div className="steps">
            <div className="step">
              <span className="mono">01</span>
              <h3>Record measurements in local terms</h3>
              <p>
                Capture shoulder, bust, shoulder to underbust, waist, hip, blouse length and gown length in inches or centimetres. Profiles stay on your device.
              </p>
            </div>
            <div className="step">
              <span className="mono">02</span>
              <h3>Draft the block automatically</h3>
              <p>
                Obioma computes darts, armhole depth, sleeve cap and seam allowance locally in the browser, then arranges every piece on 36″, 45″ or 60″ folded fabric.
              </p>
            </div>
            <div className="step">
              <span className="mono">03</span>
              <h3>Print tiled A4 or export true-size SVG</h3>
              <p>
                Print across standard A4 sheets with a 2″ calibration square and ¼″ overlap, or take a 1:1 SVG straight to a wide-format plotter.
              </p>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }} aria-labelledby="nest-h">
          <div className="split">
            <div>
              <h2 id="nest-h" style={{ fontSize: 36, lineHeight: 1.12, letterSpacing: "-0.02em" }}>
                Know the yardage before you buy the Ankara
              </h2>
              <p style={{ marginTop: 16, fontSize: 16, lineHeight: "26px", color: "var(--text-2)" }}>
                Switch between 36″, 45″ wax print and 60″ widths. Folded pieces lock to the fold edge and remaining pieces pack beside them to cut down offcuts.
              </p>
              <ul className="bullet-list">
                <li>
                  <WifiOff size={16} strokeWidth={1.5} />
                  <span>
                    <strong>Works offline first.</strong> Client records and pattern drafting run locally on the device and install as a lightweight web app.
                  </span>
                </li>
                <li>
                  <Scissors size={16} strokeWidth={1.5} />
                  <span>
                    <strong>Clear seam allowance.</strong> Solid chalk line for stitching, shaded outer edge for cutting, with grainlines and fold marks included.
                  </span>
                </li>
                <li>
                  <Printer size={16} strokeWidth={1.5} />
                  <span>
                    <strong>Standard A4 or Letter.</strong> Every print carries row and column numbers plus a 2″ × 2″ tape-check box on sheet one.
                  </span>
                </li>
              </ul>
            </div>

            <div className="fabric-card">
              <div className="kraft" style={{ maxHeight: 460 }}>
                <PatternSvg
                  placements={sampleLayout.placements}
                  width={sampleLayout.usableWidth}
                  height={sampleLayout.length}
                  unit="in"
                  seam={0.5}
                  mode="fabric"
                  title="Sample auto-nest cutting layout on 45 inch folded fabric"
                />
              </div>
              <div className="fabric-stats">
                <div>
                  <div className="label">Fabric needed</div>
                  <div className="value mono">{sampleLayout.yards.toFixed(2)} yd</div>
                </div>
                <div>
                  <div className="label">Folded width</div>
                  <div className="value mono">22.5″</div>
                </div>
                <div>
                  <div className="label">Layout used</div>
                  <div className="value mono">{Math.round(sampleLayout.efficiency * 100)}%</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="modules" className="section" style={{ paddingTop: 0 }} aria-labelledby="mod-h">
          <div className="section-head">
            <h2 id="mod-h">Five modules, rolled out from the cutting table up</h2>
            <p>
              Local drafting and fabric layout run on your device today. Heavy 3D cloth physics and photo rendering run on cloud nodes so older phones stay fast.
            </p>
          </div>

          <div className="modules">
            <div className="module wide">
              <div className="module-top">
                <Scissors size={18} strokeWidth={1.5} />
                <span className="status live">Live offline</span>
              </div>
              <h3>Pattern drafting and freehand chalk guide</h3>
              <p>
                Women&apos;s bodice, princess-seam corset, sleeve and six-pieces skirt plus men&apos;s senator top and fitted trouser blocks — with folded-fabric auto-nesting, 1:1 tiled printing and chalk-on-cloth cutting divisions.
              </p>
            </div>

            <div className="module wide">
              <div className="module-top">
                <PenTool size={18} strokeWidth={1.5} />
                <span className="status live">Live with cloud sync</span>
              </div>
              <h3>Master Cutter AI, orders and client book</h3>
              <p>
                Context-aware tailoring assistant that sees your active client and pattern to spot fit traps, parse raw WhatsApp measurements, log orders with deposits and balances, and draft client receipts.
              </p>
            </div>

            <div className="module">
              <div className="module-top">
                <Layers size={18} strokeWidth={1.5} />
                <span className="status live">Preview live</span>
              </div>
              <h3>3D virtual modeling and try-on</h3>
              <p>
                Adjust body proportions and height to match each customer, then test local Ankara, Adire or your own fabric photo directly on the silhouette.
              </p>
            </div>

            <div className="module">
              <div className="module-top">
                <Box size={18} strokeWidth={1.5} />
                <span className="status">Cloud beta</span>
              </div>
              <h3>3D fabric simulation and digital sewing</h3>
              <p>
                Headless Blender cloth physics in the cloud for silk, cotton and heavy wax prints, beamed back as a lightweight 360° view to save data.
              </p>
            </div>

            <div className="module">
              <div className="module-top">
                <ImageMinus size={18} strokeWidth={1.5} />
                <span className="status">Cloud beta</span>
              </div>
              <h3>Photo studio and fabric texturing</h3>
              <p>
                Strip cluttered workshop backgrounds for client photos and turn raw smartphone textile shots into seamless repeating fabric tiles.
              </p>
            </div>
          </div>
        </section>

        <section id="pricing" className="section" style={{ paddingTop: 0 }} aria-labelledby="price-h">
          <div className="section-head">
            <h2 id="price-h">Free on the cutting table, pay only for cloud compute</h2>
            <p>
              Modelled on open tools like Blender: the drafting core stays free so every workshop can adopt it without friction
            </p>
          </div>

          <div className="pricing">
            <div className="plan lead">
              <h3>Workshop core</h3>
              <div className="price mono">₦0</div>
              <div className="price-note">Free forever, works offline</div>
              <ul>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Unlimited 2D pattern drafts and yardage layouts</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Offline client measurement book and JSON backup</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>True-size SVG downloads and tiled A4 printing</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>2D croquis sketchpad and proportion preview</span>
                </li>
              </ul>
              <div style={{ marginTop: 28 }}>
                <Link href="/app" className="btn btn-primary" style={{ width: "100%" }}>
                  Open workshop
                </Link>
              </div>
            </div>

            <div className="plan">
              <h3>Cloud compute</h3>
              <div className="price">5 credits</div>
              <div className="price-note">Free every month, top up as needed</div>
              <ul>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Blender 3D cloth drape and 360° client views</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Workshop background removal for social posts</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Local Naira top-up packs via Paystack and Flutterwave</span>
                </li>
              </ul>
              <div style={{ marginTop: 28 }}>
                <Link href="/app/studio" className="btn btn-secondary" style={{ width: "100%" }}>
                  Preview 3D studio
                </Link>
              </div>
            </div>

            <div className="plan">
              <h3>Obioma asset market</h3>
              <div className="price mono">20% fee</div>
              <div className="price-note">Creators keep 80% of every sale</div>
              <ul>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Sell graded Agbada, corset and gown blocks</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Publish seamless Ankara and lace textile packs</span>
                </li>
                <li>
                  <Check size={16} strokeWidth={1.5} />
                  <span>Opening alongside guild rollouts in Lagos</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 0 }}>
          <div className="cta-band">
            <div>
              <h2>Start drafting on your next order</h2>
              <p>No account required to draft patterns or store measurements on your device</p>
            </div>
            <Link href="/app/pattern" className="btn btn-light btn-lg">
              Open pattern workspace
              <ArrowRight size={16} strokeWidth={1.5} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div>
          <Brand />
        </div>
        <nav aria-label="Footer">
          <Link href="/app">Workshop</Link>
          <Link href="/app/pattern">Pattern drafting</Link>
          <Link href="/app/studio">3D studio</Link>
          <Link href="/privacy">Privacy</Link>
        </nav>
      </footer>
    </>
  );
}
