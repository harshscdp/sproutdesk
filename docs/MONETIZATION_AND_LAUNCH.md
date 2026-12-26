# SproutDesk Monetization, Legal, and Launch Playbook

## 1. Zero-Fixed-Cost Hosting and Split Open-Core Delivery

* **Dev previews only:** Vercel Hobby (`veil-db8c`, strictly non-commercial).
* **Commercial production ($0/mo):** **Cloudflare Pages** (commercial-allowed, unlimited static requests).
* **Protected Pro asset delivery ($0/mo):** Keep the core app MIT-licensed on GitHub, mark all original artwork All Rights Reserved (`ASSETS_LICENSE.md`), and store Lifetime Pro biome sprite sheets, OKLab LUTs, and extra audio loops privately in **Cloudflare R2** (10 GB-month storage, 1M Class A ops, 10M Class B reads, $0 egress free tier; SproutDesk's full Pro catalog is under 0.05 GB).
* **License verification flow:**
  1. Client activates a buyer's license key via Dodo Payments' public endpoint `POST https://live.dodopayments.com/licenses/activate` (returns an `lki_` instance ID; configure `No expiration`, `activations_limit: 5`).
  2. Client requests Pro packs from `/api/pro-manifest` on a **Cloudflare Worker** (100,000 req/day free), which verifies `POST https://live.dodopayments.com/licenses/validate` server-side before streaming signed/proxied R2 assets into local `CacheStorage` for permanent offline use.

## 2. Pricing and Merchant of Record Strategy (India + Global)

* **Target Lifetime Pro Price:** **$15 Founding / $19 Standard** globally, **₹349–₹499** in India (never price below $9 global or ₹199 India, where fixed cent fees and FX charges erode margin).
* **Primary MoR (v1.0): Dodo Payments**
  * Onboards Indian sole proprietors without upfront GSTIN under **Individual KYC** (government photo ID + live selfie + personal Indian bank account matching legal name + PAN).
  * Remits global VAT/GST/sales tax in 190+ regions and supports **India UPI and RuPay** in INR.
  * Approves free shared subdomains (`sproutdesk.pages.dev`, scoped strictly to that subdomain) after **Website Verification** (24-72 business hours; requires live HTTPS site with visible pricing, Terms, Privacy, Refund policy, and Contact email in footer).
  * **Fee and payout discipline:** Localized Pricing carries a merchant-absorbed 4% FX fee under $500 (so keep India at ₹349–₹499, ~12.9%–14.3% all-in drag). Dodo discontinued its native INR payout wallet and pays twice monthly (4th and 18th) in USD/EUR/GBP with a $5 fee under $1,000—raise payout threshold to **>= $1,000** once sales scale so payouts settle cleanly with zero small-payout fee.
* **Phase 2 Backup MoRs:** **Creem.io** (3.9% + $0.40 flat, $25 dispute fee, requires custom domain and branded support email) and **Polar.sh** (Starter 5% + $0.50 + 1.5% non-US for orgs created May 27, 2026+, $15 dispute fee, Stripe Connect Express India payouts).
* **Do NOT use:** Lemon Squeezy (closed to new stores Nov 16, 2026; shutting down March 31, 2027).
* **Razorpay (Phase 2 domestic optional):** Payment gateway (~2.36% all-in), NOT an MoR—only consider if India INR volume dominates and GST invoicing is handled directly.

## 3. Domain, Branded Email, Analytics, and Feedback ($0 Stack)

* **Domain:** Start on `sproutdesk.pages.dev` (or claim a Year-1 free `.me` via GitHub Student Developer Pack, setting a Day-330 reminder before Namecheap's $23.98/yr renewal to migrate to a flat **$11.81/yr Porkbun `.com`** once funded by sales).
* **Branded support email (`support@yourdomain`):** **Cloudflare Email Routing** (free inbound forwarding to Gmail, unaffected by Gmail's Jan 2027 POP/Gmailify deprecation) + Gmail "Send mail as" via **Brevo** (300 emails/day free SMTP with DKIM/DMARC) or **Resend** (3,000/mo free).
* **Analytics and feedback:** **Cloudflare Web Analytics** (free, cookieless, zero IP/UA fingerprinting) + **Tally.so** (unlimited free feedback forms).

## 4. Compliance Guardrails (India + EU)

* **India DPDP Rules 2025 (`G.S.R. 846(E)`):** Full enforcement begins **May 13, 2027** (statutory maximum penalties up to ₹200–₹250 crore), banning tracking/behavioral monitoring of under-18 users and requiring verifiable parental consent for minors' personal data. SproutDesk's zero-account, zero-tracking, browser-local free app avoids collecting minor PII altogether; Dodo handles billing data as MoR, and checkout includes a clear 18+ / parental-permission notice plus a standalone `/privacy` page.
* **India FY 2026-27 Income Tax (Income-tax Act, 2025, effective Apr 1, 2026):** Presumptive taxation moved from 44AD/44ADA into **Section 58** (6% digital business receipts vs. 50% listed professions); **Section 156** rebate (replacing 87A) provides nil tax up to ₹12 lakh taxable income under the New Tax Regime. Confirm Business vs. Profession ITR-4 classification with a Chartered Accountant as revenue grows.
* **GST and Export Archival:** Mandatory GST registration triggers above ₹20 lakh aggregate annual turnover (zero-rated exports count toward the ceiling). Once registered, file **Form GST RFD-11 (LUT)** before April 1 of each financial year. From Sale #1, archive every Dodo payout invoice, order country log, bank credit statement, and **e-FIRA**.
* **EU DSA Chrome Web Store Warning:** Monetizing a Chrome Web Store extension triggers EU **Trader** verification, which publicly displays your legal name, physical street address, and SMS phone number on the store listing. Stay web-first (Cloudflare Pages + $0 Microsoft Edge Add-ons + itch.io) until revenue pays for a commercial mailing address or Digital PO Box.

## 5. Anti-Ban Community Launch Matrix (Verified Dec 2026)

Never post identical links across multiple subreddits in one day. Space launches across weeks and follow each room's exact moderation policy.

| Channel | Status | Rule and Approach |
| :--- | :--- | :--- |
| `r/ADHD`, `r/InternetIsBeautiful`, `r/productivity`, `r/UPSC`, `r/JEE`, `r/somethingimade`, `r/selfpromotion` | **HARD BAN - DO NOT POST** | `r/ADHD` Rule 8 = zero-exception permanent ban; `r/InternetIsBeautiful` bans basic timers and freemium apps; `r/productivity` and `r/UPSC` ban self-promo; `r/somethingimade` bans software; `r/selfpromotion` is banned (404). |
| `r/ProductivityApps` | **STRICTLY GATED** | Earn `>= 10` helpful sub karma first, max 1x/month, explicit anti-vibe-code scrutiny. Lead with local-first architecture and honest Free vs. Pro table. |
| `r/CozyGamers` | **STRICTLY GATED** | Weekly Self-Promo Thread only (1 comment/week). Drop a crisp 15s pixel windowsill day-to-night clip. |
| `r/cozygames` | **STRICTLY GATED** | Mandatory AI disclosure + build-time disclosure; desktop companion apps capped at 1 post ever once fully released. |
| `r/developersIndia`, `r/JEENEETards` | **PARTICIPATE FIRST** | Contribute genuinely first; zero cold pitches. |
| **Show HN**, `r/SideProject`, `r/coolgithubprojects`, **Peerlist Launchpad**, **itch.io**, **Edge Add-ons** | **SAFE HIGH-LEVERAGE** | Launch on Show HN only once live, interactive, zero-signup, and non-trivial (highlight OKLab LUT, integer scaling, Safari ITP/PiP defenses). Ship HTML5 web build on itch.io and $0 companion on Edge Add-ons. Treat Product Hunt as a low-stress weekend bonus (<= 5 hrs prep). |
| **Honest `/vs` SEO Pages**, **Instagram Reels + Carousels**, **YouTube Shorts**, **Pinterest Static Pins** | **COMPOUNDING ENGINES** | Publish honest comparison pages (`/vs/forest-without-subscription`, `/vs/desktop-focus-friend`, `/vs/free-flocus-alternative`, `/vs/yeolpumta-without-burnout`) that explicitly state when the rival is better. Post 2 Reels + 2 Carousels/week on Instagram, demo Shorts on YouTube, and vertical `1000x1500` static desk-setup pins on Pinterest. |

## 6. Traffic Math (70% Global $19 / 30% India ₹349 = ~₹1,215 Blended Net)

| Monthly Net Target | Sales / Month | Cold Social (0.5% CVR) | Organic Indie Median (1.2% CVR) | High-Intent `/vs` SEO (2.5% CVR) |
| :--- | ---: | :--- | :--- | :--- |
| ₹25,000 / mo | 21 | 140 visitors/day | 58 visitors/day | 28 visitors/day |
| ₹50,000 / mo | 42 | 280 visitors/day | 117 visitors/day | 56 visitors/day |
| ₹1,00,000 / mo | 83 | 553 visitors/day | 231 visitors/day | 111 visitors/day |
