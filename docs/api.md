# SMME411 Platform API Reference

This document serves as the official API guide for developers and integrations with the SMME411 ecosystem. All requests require JSON payloads unless stated otherwise.

---

## 1. Compliance & Verification APIs

### 1.1 Manual Document Vetting
Submit CIPC registration documents or SARS tax clearance proofs for manual Zone Captain auditing.
- **Endpoint:** `POST /api/verify/manual`
- **Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "businessId": "b-gugulethu-trader",
    "type": "CIPC", // Options: "CIPC", "SARS"
    "documentUrl": "https://vault.smme411.biz/docs/proof_cipc_92734.pdf",
    "value": "2026/183749/07"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "message": "Manual CIPC document vetting audit successfully processed and authorized!",
    "type": "CIPC",
    "value": "2026/183749/07",
    "verifiedAt": "2026-06-28T06:50:00.000Z",
    "dbSynced": true,
    "auditLogs": [
      "Initializing manual CIPC verification audit...",
      "Validating POPI Act consent...",
      "Verifying entered reference ID with state registers..."
    ]
  }
  ```

### 1.2 Digital Certificate Validator
Validate any digital SMME411 compliance certificate or trust rating seal.
- **Endpoint:** `POST /api/verify`
- **Request Body:**
  ```json
  {
    "value": "SMME-VER-2026-001"
  }
  ```
- **Response:**
  ```json
  {
    "valid": true,
    "businessName": "Gugulethu Spaza Traders",
    "level": "SILVER",
    "trustScore": 785,
    "verificationId": "SMME-VER-2026-001",
    "location": "Gugulethu, Cape Town, ZA"
  }
  ```

---

## 2. Open Banking & Financial Trust APIs

### 2.1 Get Registered Accounts
- **Endpoint:** `GET /api/banking/accounts?businessId={id}`
- **Response:**
  ```json
  [
    {
      "id": "acc-17028374",
      "bank_name": "Standard Bank",
      "account_number": "10192837483",
      "verification_status": "verified",
      "is_primary": true
    }
  ]
  ```

### 2.2 Submit Bank Statement Verification
Upload bank statement records to instantly analyze cash flows, verify account ownership, and boost trust scores.
- **Endpoint:** `POST /api/banking/verify-document`
- **Request Body:**
  ```json
  {
    "businessId": "b-gugulethu-trader",
    "accountHolderName": "Sipho Khumalo",
    "bankName": "First National Bank",
    "accountNumber": "62938475839",
    "branchCode": "250655",
    "accountType": "business",
    "documentName": "fnb_statement_june.pdf"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "accountId": "acc-1283749",
    "message": "Secure bank statement verification completed.",
    "auditTrails": [
      "Parsing bank document structural watermarks... [DONE]",
      "Verifying South African bank digital signature hash... [DONE]",
      "Matching account owner name with CIPC records... [DONE]"
    ]
  }
  ```

---

## 3. Communication & Engagement APIs

### 3.1 Send Automated SMS (Africa's Talking Gateway)
Dispatches SMS via Africa's Talking API. If coordinates or parameters are missing, fails over to Sandbox simulator mode.
- **Endpoint:** `POST /api/sms`
- **Request Body:**
  ```json
  {
    "recipients": ["+27763243136"],
    "message": "Your spaza shop stock credit of R2,500 is approved! Access details on SMME411."
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "simulated": false,
    "data": {
      "SMSMessageData": {
        "Recipients": [
          { "number": "+27763243136", "status": "Success", "cost": "ZAR 0.15" }
        ]
      }
    }
  }
  ```

### 3.2 Scheduled Email Campaigns
- **Endpoint:** `POST /api/email/scheduled`
- **Request Body:**
  ```json
  {
    "recipients": ["thoko@gugutraders.co.za"],
    "subject": "Monthly BEE Compliance Reminder",
    "message": "Please update your B-BBEE affidavit for Q3.",
    "scheduledAt": "2026-07-01T08:00:00Z"
  }
  ```

---

## 4. Payment Integrations (Ozow & Paystack)

### 4.1 Initialize Ozow Direct EFT Payment
Generates secure direct EFT links for quick subscription purchases, hardware POS leases, or bulk wholesale orders.
- **Endpoint:** `POST /api/payments/ozow/initialize`
- **Request Body:**
  ```json
  {
    "amount": 499.00,
    "businessId": "b-gugulethu-trader"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "url": "https://pay.ozow.com/test-auth-9273fd74e"
  }
  ```
