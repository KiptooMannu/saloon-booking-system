# Connecting SalonFlow to WhatsApp via OpenWA

SalonFlow integrates with [rmyndharis/OpenWA](https://github.com/rmyndharis/OpenWA), an open-source WhatsApp API gateway.

Studio WhatsApp Number: **`+254113897004`** (OpenWA JID: `254113897004@c.us`)

## 1. Run OpenWA

Clone and start OpenWA on a VPS, Railway/Fly/Render, or locally with Docker:

```bash
git clone https://github.com/rmyndharis/OpenWA.git
cd OpenWA
docker compose up -d
```

Open the OpenWA dashboard (default `http://localhost:2785`), create a session, and scan the QR code using WhatsApp on **`+254113897004`**.

> **Note**: OpenWA uses unofficial WhatsApp clients (`whatsapp-web.js` / `baileys`). Follow OpenWA's safe-sending guidelines: warm up the number, avoid bulk cold messaging, and prefer `whatsapp-web.js` for lower ban risk.

## 2. Configure Render / Backend Environment Variables

Set these on your Spring Boot backend (never commit real API keys to git):

```env
OPENWA_BASE_URL=https://your-openwa-host.example.com
OPENWA_API_KEY=your-openwa-api-key
OPENWA_SESSION_ID=your-active-session-uuid
OPENWA_ADMIN_PHONE=+254113897004
```

Optional webhook URL in OpenWA dashboard:

```text
https://saloon-booking-system-ndps.onrender.com/api/whatsapp/webhook
```

## 3. What SalonFlow Automates via OpenWA

- **New Booking** -> Alerts **`+254113897004`** AND sends the client their booking reference, total price, **50% booking fee deposit**, and remaining balance.
- **Deposit Verified & Confirmed** -> Sends instant WhatsApp confirmation to the client.
- **New Open Enquiry** -> Alerts **`+254113897004`** immediately so the Studio Owner can respond.
- **Admin → Business Settings** -> Displays live OpenWA status and a **Send Test WhatsApp Message** button.
- **Admin → Inbox & Chat** -> Lets Admin send direct WhatsApp messages to clients with a phone number.
