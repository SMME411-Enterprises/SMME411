# SMME411 Email Setup & GoDaddy Pro Plus SMTP Architecture

## Step 1: Email Accounts Setup

### 1.1 Required Email Addresses
| Priority | Email Address | Purpose | Type |
|---|---|---|---|
| **P0** | `admin@smme411.biz` | System admin, DMARC reports | Full mailbox |
| **P0** | `support@smme411.biz` | User support tickets | Full mailbox |
| **P0** | `noreply@smme411.biz` | Automated transactional emails | Forwarding alias → `admin@smme411.biz` |
| **P0** | `notifications@smme411.biz` | System notifications | Forwarding alias → `admin@smme411.biz` |
| **P1** | `verification@smme411.biz` | OTPs, verification codes | Forwarding alias → `admin@smme411.biz` |
| **P1** | `certificates@smme411.biz` | Certificate issuances | Forwarding alias → `admin@smme411.biz` |
| **P1** | `funding@smme411.biz` | Funding applications | Forwarding alias → `admin@smme411.biz` |
| **P1** | `onboarding@smme411.biz` | Welcome emails | Forwarding alias → `admin@smme411.biz` |
| **P1** | `billing@smme411.biz` | Invoices, receipts | Forwarding alias → `admin@smme411.biz` |
| **P2** | `partners@smme411.biz` | Partner communications | Full mailbox |
| **P2** | `team@smme411.biz` | Internal team | Full mailbox |

### 1.2 Setup Instructions
1. **Go to GoDaddy Email Admin Panel**
   - Create mailboxes: `admin@smme411.biz`, `support@smme411.biz`, `partners@smme411.biz`, `team@smme411.biz`.
2. **Configure Forwarding Aliases**
   - Under Settings → Aliases, point `noreply`, `notifications`, `verification`, `certificates`, `funding`, `onboarding`, and `billing` to `admin@smme411.biz`.

---

## Step 2: DNS Records Configuration

### 2.1 Authentication Records
- **SPF Record**:
  - Type: `TXT` | Host: `@` | Value: `v=spf1 include:secureserver.net -all` | TTL: `1 Hour`
- **DKIM Records**:
  - Configured in Email Admin → Email Deliverability → Manage.
- **DMARC Record**:
  - Type: `TXT` | Host: `_dmarc` | Value: `v=DMARC1; p=quarantine; pct=100; rua=mailto:admin@smme411.biz` | TTL: `1 Hour`

### 2.2 MX Records
- **MX Record**:
  - Type: `MX` | Priority: `0` | Host: `@` | Value: `smtp.secureserver.net`

---

## Step 3: SMTP Parameters
- Host: `smtpout.secureserver.net`
- Port: `587` (TLS / STARTTLS)
- Daily Limit: `500` emails/day (Safety buffer at `480`)
- Hourly Limit: `100` emails/hour (Safety buffer at `90`)
