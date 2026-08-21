# 🚀 AccessFlow

> **Turn messy access requests into approved, logged actions — with Notion as the control room.**

**AccessFlow** is an AI-powered approval and request-management system designed for colleges, offices, corporate front desks, and small agencies.

Instead of handling requests through WhatsApp, emails, forms, and manually maintained spreadsheets, AccessFlow creates a structured workflow where **AI understands the request, a human makes the final decision, the requester receives the result, and every step is automatically logged.**

---

## 🎯 The Problem

Access requests are often handled through informal channels such as WhatsApp, email, Google Forms, and spreadsheets.

This creates several problems:

* Requests can be missed or forgotten.
* Staff manually read and route requests.
* Important information may be missing.
* Follow-ups are difficult.
* There is no reliable record of who approved what and when.
* Manual tracking becomes difficult as request volume increases.

AccessFlow solves this by bringing the entire request-to-decision process into one controlled workflow.

---

## 💡 Our Solution

AccessFlow follows a simple human-in-the-loop workflow:

```text
┌──────────────────┐
│   USER REQUEST   │
└────────┬─────────┘
         ↓
┌──────────────────┐
│    AI ENGINE     │
│ Reads & Sorts    │
└────────┬─────────┘
         ↓
┌──────────────────┐
│    FIRESTORE     │
│  Live App Data   │
└────────┬─────────┘
         ↓
┌──────────────────┐
│     NOTION       │
│ Human Approval   │
└────────┬─────────┘
         ↓
┌──────────────────┐
│      RESEND      │
│ Email Result     │
└────────┬─────────┘
         ↓
┌──────────────────┐
│   AUDIT / LOG    │
│ Permanent Record │
└──────────────────┘
```

The AI assists with understanding and routing, but **the final approval decision remains with an authorized human administrator.**

---

# ✨ Key Features

## 1. 📝 Plain-Text Request Intake

Users don't need complicated forms or dropdowns.

They can simply describe what they need in natural language.

Example:

> "I need temporary access to Lab 3 for equipment testing tomorrow."

The AI extracts structured information such as:

* Requester
* Purpose
* Area
* Urgency
* Responsible department

---

## 2. 🤖 AI-Powered Request Routing

The AI analyzes each request and determines where it should go.

Example:

```text
Guest Wi-Fi Request
        ↓
AI Analysis
        ↓
IT Department
        ↓
Approval Queue
```

This reduces manual sorting and helps administrators focus on decisions instead of reading every request from scratch.

---

## 3. ⚠️ Intelligent "Needs Review"

AccessFlow does not blindly trust an uncertain AI decision.

If important information is missing or the AI has low confidence, the request is flagged:

```text
⚠️ NEEDS REVIEW
```

Example:

```text
Request:
"I need the building key."

AI Confidence:
42%

Status:
Needs Review
```

An administrator can then investigate the request before taking action.

---

## 4. 👤 Human-in-the-Loop Approval

AI does **not** make the final approval decision.

An authorized administrator can:

```text
        AI Recommendation
               ↓
        Human Administrator
          ↙          ↘
      APPROVE       REJECT
```

This provides automation while keeping important decisions under human control.

---

# 🔐 Admin Access

The following sections are protected by an admin passcode:

### ✅ Approvals Queue

Used by administrators to:

* View incoming requests
* Review AI summaries
* Check urgency
* Approve requests
* Reject requests
* Handle requests marked **Needs Review**

### 📋 Run Log & Audit

Used by administrators to:

* View request history
* Track approval decisions
* Review timestamps
* Check logged actions
* Maintain an audit trail

### Demo Access

For the hackathon/demo environment:

```text
Passcode: @admin
```

> ⚠️ **Demo credential only:** This passcode is intended for demonstration purposes. It should be replaced with a secure authentication mechanism before production deployment.

---

# ⚡ 5. Real-Time Request Management

Firebase Firestore maintains the application's live request data.

When request statuses change, the application can reflect those changes in real time.

Example:

```text
Pending
   ↓
Approved
   ↓
Processing
   ↓
Fulfilled
```

or:

```text
Pending
   ↓
Rejected
```

---

# 📧 6. Real Email Notifications

Once an administrator makes a decision, the requester receives an email through **Resend**.

Example:

```text
Request: Guest Wi-Fi Access

Status: APPROVED

Your request has been approved.
```

This means the requester doesn't need to repeatedly contact the administration team for updates.

---

# 📚 7. Automatic Audit Trail

Every important step is recorded automatically in **Notion**.

The system records information such as:

```text
Request ID
Requester
Request
AI Summary
Department
Urgency
Decision
Approved / Rejected By
Timestamp
Status
```

This creates a permanent and traceable record instead of relying on manually updated spreadsheets.

---

# 🔄 Complete Request Lifecycle

```text
1. USER SUBMITS REQUEST
          ↓
2. AI ANALYZES REQUEST
          ↓
3. REQUEST IS ROUTED
          ↓
4. ADMIN REVIEWS REQUEST
          ↓
5. APPROVE / REJECT
          ↓
6. REQUESTER IS NOTIFIED
          ↓
7. ACTION IS LOGGED
          ↓
8. AUDIT RECORD IS STORED
```

---

# 🧪 Example Requests

AccessFlow can handle different types of requests:

1. Guest Wi-Fi access for an external auditor
2. Temporary server room access for maintenance
3. Building entry pass for a vendor
4. Finance shared-drive access
5. Temporary parking access
6. Laboratory access for equipment testing
7. VPN access for an external consultant
8. Employee ID card activation
9. CCTV monitoring room access
10. Visitor access for clients
11. Printer network access
12. Maintenance team access to a server room

---

# 🏗️ Technology Stack

| Technology             | Purpose                                  |
| ---------------------- | ---------------------------------------- |
| **Cloud App Platform** | Application build and hosting            |
| **AI Language Engine** | Request understanding and classification |
| **Firebase Firestore** | Live application data                    |
| **Notion API**         | Permanent records and audit logs         |
| **Resend**             | Email notifications                      |

---

# 🧩 Architecture

```text
                  ┌─────────────────┐
                  │      USER       │
                  │  Request Form   │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │    AI ENGINE    │
                  │ Analyze & Route │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │    FIRESTORE    │
                  │   Live Status   │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │     NOTION      │
                  │ Human Approval  │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │     RESEND      │
                  │ Email User      │
                  └────────┬────────┘
                           ↓
                  ┌─────────────────┐
                  │  AUDIT / LOG    │
                  │ Permanent Trace │
                  └─────────────────┘
```

---

# 🔒 Security Approach

AccessFlow follows a **human-in-the-loop** model.

### Key principles:

* AI assists but does not make the final decision.
* Administrative sections are protected.
* Uncertain requests are flagged for review.
* Decisions are recorded automatically.
* Requesters receive clear outcomes.

---

# 📊 Why AccessFlow?

### Before AccessFlow

```text
WhatsApp
   +
Email
   +
Google Forms
   +
Spreadsheet
   +
Manual Follow-up
```

### With AccessFlow

```text
             ACCESSFLOW
                 │
       ┌─────────┼─────────┐
       ↓         ↓         ↓
      AI      HUMAN     AUDIT
    ROUTING   APPROVAL    LOG
       │         │         │
       └─────────┼─────────┘
                 ↓
           REAL EMAIL
```

---

# 🌍 Who Can Use It?

AccessFlow is designed for organizations that repeatedly handle approval requests.

### 🎓 Colleges

* Lab access
* Visitor access
* Wi-Fi access
* Facility access

### 🏢 Corporate Offices

* Building access
* Server room access
* VPN access
* Vendor access

### 🏪 Small Agencies

* Client access
* Temporary permissions
* Equipment access
* Staff approvals

The same workflow can also be adapted to other repetitive approval processes.

---

# 📈 Impact

AccessFlow aims to:

* Reduce manual request handling
* Reduce missed requests
* Improve transparency
* Provide faster routing
* Maintain reliable audit records
* Keep humans in control of important decisions
* Make repetitive approval workflows easier to manage

---

# 🏆 What Makes AccessFlow Different?

### AI + Human + Audit

Most simple automation systems focus only on:

```text
Request → Decision
```

AccessFlow focuses on:

```text
Request
   ↓
AI Understanding
   ↓
Human Decision
   ↓
Notification
   ↓
Automatic Audit
```

The goal is not simply to automate approval.

> **The goal is to make every request understandable, accountable, and traceable.**

---

# 🚀 Project Status

### Working MVP

* ✅ Free-text request intake
* ✅ AI request analysis
* ✅ AI-based routing
* ✅ Urgency detection
* ✅ Confidence-based review
* ✅ Approval queue
* ✅ Human approval/rejection
* ✅ Admin-protected areas
* ✅ Firestore live data
* ✅ Notion audit logging
* ✅ Resend email notifications
* ✅ Request status tracking

---

# 👥 Team TechVed

**Galgotias University**

| Member             | Role        |
| ------------------ | ----------- |
| **Tanmay Kumar**   | Team Leader |
| **Shairaf Kausar** | Member      |
| **Shristi Pandey** | Member      |
| **Dibya Upadhyay** | Member      |

**Team ID:** `72CAC5E3B92F`

---

# 🎯 Hackathon

**AccessFlow**
*AI-Powered Approval & Request Management System*

Built for:

**Automate India 2026 · Notion Track**

---

# 📌 Final Thought

> **AccessFlow takes a request nobody wants to chase down and turns it into an approved, logged action.**

**AI reads it.
A person decides.
The system records everything.**

---

## 📄 License

Add your preferred open-source license here if you decide to publish AccessFlow as an open-source project.
