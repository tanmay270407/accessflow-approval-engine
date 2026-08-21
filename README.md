# AccessFlow

> **Turn messy access requests into approved, logged actions — with Notion as the control room.**

AccessFlow is an AI-powered approval and request-management system designed for colleges, offices, front desks, and small agencies.

Instead of handling access requests through WhatsApp, emails, forms, and manually maintained spreadsheets, AccessFlow creates a simple workflow where **AI reads and routes the request, a human makes the final decision, the requester receives an email, and every step is automatically logged.**

---

## 🚀 The Problem

Access requests are often handled through informal channels such as WhatsApp, email, Google Forms, and spreadsheets.

This creates problems:

* Requests can be missed or forgotten.
* Staff have to manually understand and route requests.
* Important information may be missing.
* There is no reliable record of who approved what and when.
* Following up becomes difficult as request volume increases.

AccessFlow addresses this gap with an AI-assisted, human-controlled workflow.

---

## 💡 Our Solution

AccessFlow follows one simple loop:

```text
User Request
     ↓
AI Reads & Sorts
     ↓
Live Firestore Data
     ↓
Human Approval
     ↓
Email Notification
     ↓
Automatic Notion Audit Log
```

The AI does not make the final approval decision. A person with access to the admin area approves or rejects the request.

---

## ✨ Key Features

### 1. Plain-Text Requests

Users don't need to navigate complicated dropdowns.

They can simply write what they need:

> "I need temporary access to Lab 3 for equipment testing tomorrow."

The AI extracts structured information such as:

* Requester
* Purpose
* Area
* Urgency
* Responsible department

### 2. AI-Powered Routing

The AI reads the request and determines who should handle it.

For example:

```text
Guest Wi-Fi Request
        ↓
AI Analysis
        ↓
IT Department
        ↓
Approval Queue
```

### 3. Confidence & Review

If the AI is uncertain, it does not silently guess.

Instead, the request is marked:

```text
⚠️ Needs Review
```

This allows an administrator to investigate requests containing missing or unclear information.

### 4. Human-in-the-Loop Approval

Only an authorized person can approve or reject a request.

```text
AI recommends
     ↓
Human decides
     ↓
Approved / Rejected
```

This keeps the final decision under human control.

### 5. Real-Time Application Data

Firebase Firestore keeps the application's live request data synchronized so the approval queue can reflect changes in real time.

### 6. Real Email Notifications

Once an approval decision is made, the requester receives an actual email through Resend.

```text
Request
   ↓
Approval
   ↓
Resend
   ↓
Requester Email
```

### 7. Automatic Audit Trail

Every important step is automatically written to Notion with a real timestamp.

This creates a permanent record of the request and its decision history.

---

## 🏗️ Architecture

AccessFlow uses the following technology flow:

| Component              | Purpose                             |
| ---------------------- | ----------------------------------- |
| **Cloud App Platform** | Application build and hosting       |
| **AI Language Engine** | Reads and structures requests       |
| **Firebase Firestore** | Live application data               |
| **Notion API**         | Permanent request and audit records |
| **Resend**             | Real email notifications            |

The architecture is described in the project pitch deck on page 4.

---

## 🔄 Request Lifecycle

A typical request moves through these stages:

```text
1. REQUEST
   User submits a free-text request

        ↓

2. AI ANALYSIS
   AI extracts purpose, area,
   urgency and routing information

        ↓

3. LIVE DATA
   Request appears in Firestore

        ↓

4. HUMAN REVIEW
   Authorized administrator
   approves or rejects

        ↓

5. NOTIFICATION
   Requester receives the result by email

        ↓

6. AUDIT
   Decision and timestamp are
   automatically recorded in Notion
```

---

## 🧪 Example Requests

AccessFlow can handle requests such as:

* Guest Wi-Fi access for an external auditor
* Temporary building entry for a vendor
* Server room access for maintenance
* Shared-drive access for a project
* Parking access for a visitor
* Laboratory access for equipment testing
* Temporary VPN access for a consultant
* Employee ID card activation
* Authorized CCTV room access
* Visitor access for clients
* Printer network access
* Maintenance-team access to a server room

---

## 🔐 Security & Control

AccessFlow follows a **human-in-the-loop** approach.

Important administrative functions are protected behind an admin passcode, while users can still submit requests freely.

The system also avoids silently approving uncertain AI decisions by flagging low-confidence requests for review.

---

## 📊 Impact

AccessFlow is designed for organizations that repeatedly handle similar approval workflows, including:

* Colleges
* Corporate front desks
* Small agencies
* Administrative teams

The same workflow can also be adapted beyond access requests to other repetitive approval processes.

---

## 🎯 Why AccessFlow?

AccessFlow is built around three principles:

**AI-assisted**
AI handles the repetitive reading and routing work.

**Human-controlled**
A person makes the final approval decision.

**Automatically documented**
The decision and its timestamp are permanently recorded.

> **AccessFlow doesn't just process a request — it turns it into an approved, logged action.**

---

## 👥 Team

**Team TechVed**
Galgotias University

* Tanmay Kumar — Team Leader
* Shairaf Kausar — Member
* Shristi Pandey — Member
* Dibya Upadhyay — Member

**Team ID:** `72CAC5E3B92F`

---

## 🏆 Project

**AccessFlow — AI-Powered Approval & Request Management**

Built for **Automate India 2026 · Notion Track**.

The project is presented as a working application rather than only a conceptual prototype.

---

## 📌 Project Status

**Working Prototype / MVP**

Core workflow implemented:

* ✅ Request intake
* ✅ AI request analysis
* ✅ Request routing
* ✅ Approval queue
* ✅ Human approval/rejection
* ✅ Real-time application data
* ✅ Email notification
* ✅ Notion audit logging
* ✅ Admin protection
* ✅ Needs Review handling

---

## 📄 License

Add your preferred open-source license here if you decide to publish AccessFlow as open source.
