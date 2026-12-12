# South African SMME Hub (SMME411) Platform User Manual

Welcome to the official SMME411 Platform User Manual. This document provides step-by-step operational procedures and guidelines for township entrepreneurs, micro-merchants, financial institutions, and regional compliance officers using the SMME411 ecosystem.

---

## Table of Contents
1. [Platform Overview & Core Architecture](#1-platform-overview--core-architecture)
2. [User Manual 1: D3 Trust Score Growth Analytics & Compliance Spikes](#2-user-manual-1-d3-trust-score-growth-analytics--compliance-spikes)
3. [User Manual 2: Corporate Compliance (CIPC, SARS & B-BBEE)](#3-user-manual-2-corporate-compliance-cipc-sars--b-bbee)
4. [User Manual 3: Financial Health, POS Trade & Open Banking](#4-user-manual-3-financial-health-pos-trade--open-banking)
5. [User Manual 4: SEFA Grants & Digital Accreditation Badges](#5-user-manual-4-sefa-grants--digital-accreditation-badges)
6. [User Manual 5: Platform URL Access & Backend Services](#6-user-manual-5-platform-url-access--backend-services)

---

## 1. Platform Overview & Core Architecture

SMME411 converts everyday informal and formal commerce operations across South African townships (Soweto, Gugulethu, Mitchells Plain, Khayelitsha, Tembisa) into verified digital creditworthiness signals.

Key rating tiers:
- **Registered User (Level 0)**: Basic contact & Smart ID details.
- **Identity & Business Verified (Levels 1-2)**: DHA Smart ID & CIPC Registration validated.
- **Bank & SARS Verified (Levels 3-4)**: Active SARS Tax Pin & 90-day cash flow bank statements parsed.
- **Funding & Certified Enterprise (Levels 5-7)**: SEFA micro-grant qualified and Gold/Elite Trust Accreditation issued.

---

## 2. User Manual 1: D3 Trust Score Growth Analytics & Compliance Spikes

### 2.1 Overview & D3 Visual Trajectory Engine
The D3 Trust Score Growth Analytics Dashboard visualizes the multi-month creditworthiness journey of your township enterprise. Rather than relying on static numerical scores, the engine plots dynamic curves (`d3.area()` and `d3.line()`) using D3.js vector graphics.

### 2.2 Accessing the Dashboard
- **Web Navigation**: Go to **Trust System** > **Trust Growth (D3 Analytics)** tab.
- **Direct URL**: Navigate to `/trust-growth` or `/trust-analytics`.

### 2.3 Understanding Graph Components
1. **Linear Growth Curve**: Smooth line representing steady credit accumulation over time.
2. **Routine Monthly Milestones (White Nodes)**: Incremental events such as monthly RICA phone validation, Lesaka POS terminal sync, or Nedbank open banking statement refresh.
3. **Compliance Spikes (Glowing Purple Callout Nodes)**: Instantaneous, high-impact credit boosts (+70 to +140 points) triggered by major compliance actions (e.g. CIPC annual return submission, SARS Tax Compliance Pin renewal, or SEFA micro-grant approval).
4. **Impact Delta Callouts**: Hovering or clicking on any node reveals the exact score jump, verification authority (e.g., CIPC BizPortal, SARS eFiling, DHA), and audit details.

### 2.4 Simulating Upcoming Compliance Actions
1. Click the **Simulate Compliance Spike** button in the header toolbar.
2. The D3 visual engine runs a live simulation, appending a new compliance event (e.g., *SARS Tax Compliance Pin Renewed*) and animating a score jump live on the vector curve.
3. Observe how your current score increases toward higher tier thresholds (e.g., Silver to Gold or Elite).

---

## 3. User Manual 2: Corporate Compliance (CIPC, SARS & B-BBEE)

### 3.1 CIPC Annual Return Filing
1. All Pty Ltd companies and Close Corporations must file annual returns within 30 days of registration anniversary.
2. Navigate to **Trust System** > **Corporate Compliance** > **CIPC Verification**.
3. Input Enterprise Number (e.g., `2023/485938/07`).
4. Upon CIPC confirmation, an automatic +120 point compliance spike is recorded on your D3 Trust Growth timeline.

### 3.2 SARS Tax Compliance Pin & EMP201 Payroll
1. Generate a Tax Compliance Status (TCS) Pin via SARS eFiling (`sarsefiling.co.za`).
2. Input your 6-character Tax Pin under **SARS Verification**.
3. Upon validation, a +110 point compliance spike is logged, unlocking government tender eligibility.

### 3.3 B-BBEE Level 1 EME Sworn Affidavit
1. Exempted Micro Enterprises (turnover < R10M) download the official dtic B-BBEE EME Affidavit.
2. Upload stamped affidavit to earn 135% procurement recognition.

---

## 4. User Manual 3: Financial Health, POS Trade & Open Banking

### 4.1 POS Trade Terminal Integration
1. Connect township merchant point-of-sale systems (Lesaka, Yoco, Netcash).
2. Daily sales volume logs contribute directly to the Operational DNA dimension (0-200 score).

### 4.2 90-Day Bank Statement Cash Flow Parsing
1. Upload PDF bank statements or authorize Open Banking API read-access (Nedbank, Standard Bank, Absa, FNB, Capitec).
2. The engine parses recurring income and expense stability, adding routine monthly milestone points.

---

## 5. User Manual 4: SEFA Grants & Digital Accreditation Badges

### 5.1 SEFA Micro-Finance Facility Application
1. Require Level 4+ Trust Score (Active CIPC, SARS Tax Pin, and 90-day cash flow history).
2. Navigate to **Funder Hub** > **SEFA Capital Hub**.
3. Submit application package for micro-loans (R50,000 to R250,000).

### 5.2 Verification Badges & Embeddable Seals
1. Under **Trust System** > **SMME Trust Badges**, download high-resolution PNG or SVG badges.
2. Embed the digital trust seal on your storefront, WhatsApp Business, or website for instant customer validation.

---

## 6. User Manual 5: Platform URL Access & Backend Services

### 6.1 Direct Platform Routing
Access core system subsystems using dedicated browser paths:
- **Main Home Portal**: `/`
- **D3 Trust Score Growth Analytics**: `/trust-growth` or `/trust-analytics`
- **SMME Knowledge Repository & Manuals**: `/knowledge`
- **Public SMME Verification Engine**: `/verify`
- **Funder & Investor Hub**: `/funder`
- **Municipal Permitting OS**: `/municipality`
- **WhatsApp OS Console**: `/whatsapp`

### 6.2 Backend System Services
Backend administrative tools and API gateways are strictly restricted and must be accessed directly via authenticated URLs:
- **Command Centre**: `/admin`
- **Automation Engine**: `/automations`
- **Central API Gateway**: `/gateway`
- **Obsidian Admin Hub**: `/admin/obsidian`

---
*Document Version: 2.5.0 — SMME411 Platform Operations & Compliance Office*
