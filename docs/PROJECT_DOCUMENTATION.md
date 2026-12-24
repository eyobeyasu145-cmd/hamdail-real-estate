# Hamdail Real Estate Management System — Project Documentation

**DIRE DAWA UNIVERSITY INSTITUTE OF TECHNOLOGY**  
**SCHOOL OF COMPUTING — DEPARTMENT OF COMPUTER SCIENCE**

**Group Members**
| No. | Full Name | Student ID |
| --- | --- | --- |
| 1 | ABDUSELAM YAYA | 1502255 |
| 2 | EYOB EYASU | 1501113 |
| 3 | HILINA BELETE | 1501265 |
| 4 | MAHLET FIKRE | 1501384 |
| 5 | TSELOT HAYLEMARIAM | 1501719 |

Submitted to the **School of Computing, Dire Dawa University Institute of Technology**, in partial fulfillment of the requirements for the award of the degree of **Bachelor of Science in Computer Science**.

**Advisor:** Mr. Sufian  
**Location:** Dire Dawa, Ethiopia  
**Date:** June 8, 2026

---

## Acronyms

- **API:** Application Programming Interface
- **CORS:** Cross-Origin Resource Sharing
- **CRUD:** Create, Read, Update, Delete
- **CSR:** Client-Side Rendering
- **CSS:** Cascading Style Sheets
- **DBMS:** Database Management System
- **ERD:** Entity-Relationship Diagram
- **ETB:** Ethiopian Birr
- **HMAC:** Hash-based Message Authentication Code
- **HTML:** HyperText Markup Language
- **HTTPS / TLS:** HyperText Transfer Protocol Secure / Transport Layer Security
- **JWT:** JSON Web Token
- **ORM:** Object-Relational Mapping
- **PERN:** PostgreSQL, Express.js, React.js, Node.js
- **RBAC:** Role-Based Access Control
- **REST:** Representational State Transfer
- **SDLC:** Software Development Life Cycle
- **SPA:** Single-Page Application
- **SQL:** Structured Query Language
- **UI / UX:** User Interface / User Experience
- **UML:** Unified Modeling Language
- **UUID:** Universally Unique Identifier
- **VAT:** Value-Added Tax (15% standard rate in Ethiopia)

---

# CHAPTER ONE: INTRODUCTION

## 1.1 Overview
Digital technology improves operational efficiency, record accuracy, and service delivery across the real estate sector. Traditional manual property tracking causes slow updates, duplicated records, and delays in responding to buyers and tenants.

The **Hamdail Real Estate Management System** is a centralized, responsive **PERN-stack web application** (PostgreSQL, Express.js, React.js, Node.js) built for Hamdail Real Estate in Dire Dawa, Ethiopia. It enables visitors and registered users to browse and filter verified properties, submit rental applications and inquiries, schedule viewing appointments, report maintenance issues on active leases, and complete transactions online through **Chapa** (with 15% VAT calculation and server-side verification) or via an offline/demo admin approval workflow.

## 1.2 Background of the Project
Hamdail Real Estate operates in Dire Dawa, Ethiopia, serving residential and commercial property clients. Previously, property information was shared via a static online directory listing on Businesses.et alongside manual paper and informal digital records. As Dire Dawa grows, managing listings, customer inquiries, leases, appointments, and payments across disconnected channels creates delays, inconsistent pricing, and poor visibility for staff and clients.

## 1.3 Statement of the Problem
- **Manual and Inconsistent Record-Keeping:** Physical property logs are slow to update and prone to loss or duplication.
- **Outdated Online Presence:** Static directory listings lack real-time availability status, structured filtering, or photo galleries.
- **Slow Property Discovery:** Customers cannot filter homes by listing type, property category, bedrooms, furnishing, neighborhood, or price in ETB.
- **Uncoordinated Inquiries & Viewings:** Handling inquiries, viewing appointments, and rental applications manually causes delays and scheduling conflicts.
- **Lack of Structured Payment Tracking:** Without a digital checkout and audit trail, tracking property payments, 15% VAT breakdowns, and listing reservations is error-prone.

## 1.4 Objectives of the Project

### 1.4.1 General Objective
To design, implement, and test a centralized, responsive web-based **Real Estate Management System** for Hamdail Real Estate in Dire Dawa, Ethiopia, automating property management, tenant workflows, viewing appointments, and Chapa payment processing.

### 1.4.2 Specific Objectives
1. Analyze Hamdail Real Estate's existing manual and directory-based workflow to derive clear functional and non-functional requirements.
2. Design a modular three-tier PERN architecture with a normalized PostgreSQL schema managed through Prisma ORM using UUID primary keys.
3. Implement secure authentication and RBAC for four real-world roles: **Buyer/Tenant (`buyer`)**, **Property Owner (`seller`)**, **Real Estate Agent (`agent`)**, and **Administrator (`admin`)**, including email verification and password reset.
4. Build property listing management (CRUD) with multi-category media uploads (exterior, interior, floor plans, video), ownership document submission, and admin verification before publishing.
5. Provide fast property browsing and multi-criteria filtering (sale/rent, type, bedrooms, furnishing, neighborhood, max price) with English/Amharic UI support and light/dark themes.
6. Implement tenant lifecycle workflows: rental applications, lease creation, lease renewal requests, maintenance requests, viewing appointments, and notifications.
7. Integrate **Chapa Payment Gateway** checkout with server-side 15% VAT calculation, HTTPS redirect validation, transaction verification, HMAC-SHA256 webhook reconciliation, and an offline/demo admin approval fallback.
8. Build a consistent, responsive frontend using **React.js and Bootstrap 5.3** with automated backend unit tests covering pricing, validation, authentication security, Chapa services, and tenant workflows.

## 1.5 Scope and Limitations

### 1.5.1 Scope of the Project
- **Authentication & RBAC:** Public buyer/tenant registration with unique username, email verification link, 6-digit password reset code, JWT authentication, bcrypt hashing, and admin/owner/agent provisioning.
- **Property Management & Verification:** Owners/agents submit multi-step listings with photos and ownership documents; admins approve or unpublish listings before public visibility.
- **Search & Discovery:** Public browsing, neighborhood search in Dire Dawa, sorting, multi-criteria filtering, and detailed property views.
- **Tenant & Lease Workflows:** Rental applications, admin-issued leases, lease renewals, monthly demo rent review requests, maintenance requests on active leases, viewing appointments, and in-app status notifications.
- **Payments:** **Chapa** hosted checkout (`ETB`, 15% VAT, server-side verify + webhook signature verification, atomic property status update to `sold`/`rented`) plus an offline/demo admin approval fallback when paying offline or without gateway keys.
- **Admin Operations:** Dashboard KPIs, user account management (create employee agents, activate/deactivate, delete), contact inbox review, property verification, payment request review, and tenant request review.
- **Bilingual & Theme Support:** English and Amharic (`EN` / `አማርኛ`) navigation and key dashboards, plus Bootstrap 5.3 light/dark mode (`data-bs-theme`).

### 1.5.2 Limitations of the Project
- **No Native Mobile Application:** Delivered as a mobile-responsive web application accessible via standard browsers; no standalone Android/iOS binary.
- **No Interactive GIS Map Engine:** Latitude/longitude fields are stored optionally, but interactive polygon maps, proximity search, and live GPS routing are outside this release.
- **No Automated Government Title Verification or E-Signatures:** Ownership documents are uploaded and reviewed manually by administrators; legally binding contracts are signed physically.
- **Single-Gateway Online Payments:** Online checkout uses **Chapa** only (which itself supports CBE, Telebirr, Awash, Abyssinia, and cards on Chapa's hosted page). Direct bank-specific APIs and automated multi-party split commissions are future work.
- **No Dedicated Contractor Portal:** Tenants submit maintenance requests and administrators track/resolve them (`pending` → `in_progress` → `resolved` / `rejected`), without a separate external contractor role.
- **In-App Notifications & Local Uploads:** Request status updates are shown in-app alongside SMTP auth/payment emails. Uploaded files are stored locally under `uploads/` in development and should use persistent object storage in production.

## 1.6 Significance of the Project
- Improves property visibility with verified listings, structured details, and categorized photos.
- Centralizes user, property, lease, maintenance, appointment, and payment records in PostgreSQL.
- Adds transparent ETB pricing with explicit 15% VAT breakdowns and auditable transaction references.
- Reduces manual workload and prevents double-reservation of listings using transactional database updates.
- Supports local accessibility with bilingual English/Amharic UI and mobile-first Bootstrap 5.3 layouts.

## 1.7 Beneficiaries
- **Buyers & Tenants (`buyer`):** Browse verified listings, submit rental applications, book viewings, track leases/maintenance, and pay via Chapa or request offline approval.
- **Property Owners (`seller`) & Agents (`agent`):** Submit and manage property listings, track views and payment history, and monitor listing status.
- **Administrators (`admin`):** Verify listings, manage user/agent accounts, review rental applications, create leases, resolve maintenance requests, and approve offline requests.
- **Future Developers & Researchers:** Clean modular PERN + Prisma codebase and documented API for academic and commercial extension.

## 1.8 Methodology
- **Data Gathering:** Interviews, workflow observation, document review, review of the existing Businesses.et directory listing, and literature review.
- **SDLC Model:** **Agile** (iterative 2–4 week sprints covering planning, implementation, testing, and advisor feedback).

### 1.8.1 Software Tools and Technologies
| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React 19, Vite, **Bootstrap 5.3**, React Router, React Icons | Responsive SPA, native light/dark theme (`data-bs-theme`), offcanvas dashboard navigation |
| Backend | Node.js, Express 5 | Stateless REST API, JWT auth, rate limiting, Multer file uploads |
| Database | PostgreSQL (Neon), Prisma ORM 7 | Relational data persistence with UUID keys and SQL migrations |
| Payments | **Chapa API v1** (with HMAC-SHA256 webhooks) | Online ETB checkout with 15% VAT calculation and server-side verification |
| Email | Nodemailer (SMTP) | Verification links, password-reset codes, admin payment alerts |
| Security | bcryptjs, jsonwebtoken, express-rate-limit | Password hashing, session invalidation (`tokenVersion`), brute-force protection |
| Tooling | VS Code, Git/GitHub, Postman, Node Test Runner | Development, version control, API testing, automated unit tests |

### 1.8.2 Hardware Requirements
- **Development Workstation:** Intel Core i5+ (i7 recommended), 8 GB+ RAM (16 GB recommended), 256 GB+ SSD.
- **Client Testing Device:** Desktop/laptop and smartphone with modern Chrome, Edge, or Firefox browser.

## 1.9 Feasibility Study
- **Economic:** Built on open-source technologies (React, Bootstrap, Node.js, Express, PostgreSQL, Prisma) with zero mandatory license fees.
- **Technical:** Well-supported, modular PERN stack hosted on cloud PostgreSQL (Neon) and standard Node hosting (e.g., Railway/Render + Vercel/Netlify).
- **Operational:** Simple, consistent Bootstrap 5.3 UI across all four user roles, reducing training time and eliminating paper tracking errors.

## 1.10 Project Budget Plan
| Category | Item | Quantity | Unit Price (ETB) | Total (ETB) |
| --- | --- | --- | ---: | ---: |
| Hardware | Development Laptop | 1 | Existing (Free) | 0 |
| Hardware | Internet Package | 1 Year | 10,000 | 10,000 |
| Supplies | A4 Paper | 1 Dozen | 1,000 | 1,000 |
| Supplies | Pens | 1 Package | 300 | 300 |
| Documentation | Proposal Printing | 20 Pages | 10 | 200 |
| Documentation | Final Report Publishing | 1 | 3,000 | 3,000 |
| Software | VS Code, Git, PostgreSQL, Draw.io | — | Free | 0 |
| Others | Transportation | — | 1,500 | 1,500 |
| Others | Promotion / Testing | — | 2,000 | 2,000 |
| Others | Contingency | — | 1,000 | 1,000 |
| **Total** | | | | **19,000** |

---

# CHAPTER TWO: REQUIREMENT ELICITATION

## 2.1 Overview of Existing System
Hamdail Real Estate currently maintains basic visibility through a Businesses.et directory listing while performing most operations—recording property details, answering buyer questions, tracking rentals, and scheduling viewings—manually via paper and ad-hoc digital files.

## 2.2 Alternative Solutions Considered
1. **Standalone Desktop Application:** Rejected—limits access to a single office PC and cannot serve online buyers.
2. **Native Mobile Application Only:** Rejected—higher development/maintenance cost and less convenient for admin table management.
3. **Complex Distributed Microservices:** Rejected—over-engineered for a single-agency real estate team in Dire Dawa.
4. **Responsive Web-Based Application (Preferred):** Accessible on desktop and mobile browsers, centralizes data in PostgreSQL, supports instant updates, and minimizes cost.

## 2.3 Preferred Solution Summary
A **centralized, responsive PERN web application** styled with **Bootstrap 5.3** for four clear user roles (`buyer`, `seller`, `agent`, `admin`) with verified property listings, tenant lifecycle workflows, viewing appointments, contact inbox, and **Chapa** payment gateway integration plus offline approval fallback.

## 2.4 Essential Domain Roles (Simplified CRC Summary)
| Class / Entity | Responsibilities | Collaborators |
| --- | --- | --- |
| **User (`buyer` / `seller` / `agent` / `admin`)** | Authenticate, manage profile, perform role-authorized actions | Property, RentalApplication, Lease, Payment, TenantAppointment |
| **Property** | Store listing details, location, pricing, status, verification state, media & ownership docs | User, PropertyMedia, PropertyDocument, PropertyVerification |
| **RentalApplication & Lease** | Track rental applications and convert approved ones into active leases | User, Property, LeaseRenewalRequest, RentPaymentRequest, MaintenanceRequest |
| **Payment** | Record Chapa or offline approval requests with subtotal, 15% VAT, total, and status | User, Property |
| **TenantAppointment** | Track property viewing or lease-related appointment requests | User, Property, Lease |
| **ContactMessage** | Store inquiries submitted via the public contact form | Admin |

---

# CHAPTER THREE: SYSTEM ANALYSIS

## 3.1 System Requirements

### 3.1.1 Functional Requirements
- **FR-01 Authentication & Account Lifecycle:** Public buyer registration with unique username, email verification link (10-minute TTL, hashed), login with email or username, 6-digit password reset code, and JWT session invalidation on password reset (`tokenVersion`).
- **FR-02 Role-Based Access Control (RBAC):** Enforce permissions for `buyer`, `seller` (Owner), `agent`, and `admin` across both API middleware and React routes.
- **FR-03 Property Management & Verification:** Owners, agents, and admins create, edit, and delete listings with categorized photos, floor plans, optional video, and ownership documents. Listings require admin verification before appearing publicly.
- **FR-04 Search, Filter & Property Details:** Public visitors and logged-in users search and filter verified properties by sale/rent, property type, bedrooms, furnishing, Dire Dawa neighborhood, and max price (ETB).
- **FR-05 Rental Applications & Lease Management:** Buyers/tenants apply for rental listings; admins approve/reject applications and create leases with start/end dates, monthly rent, and due day (1–28). Tenants can request lease renewals.
- **FR-06 Viewing Appointments:** Buyers/tenants request viewings for rental properties or lease appointments; admins confirm, reject, complete, or cancel appointments.
- **FR-07 Maintenance Requests:** Tenants on active leases submit maintenance issues (`title`, `description`); admins update status (`in_progress`, `resolved`, `rejected`).
- **FR-08 Chapa Payment Integration & Offline Fallback:**
  - `GET /api/payments/config` exposes whether Chapa is configured, VAT rate (`15%`), and currency (`ETB`).
  - `POST /api/payments/initialize` computes subtotal + 15% VAT server-side, creates a pending `Payment`, and redirects to Chapa's verified HTTPS checkout URL.
  - `POST /api/payments/verify` and `POST /api/payments/webhook` (HMAC-SHA256 verified) validate amount, currency, and `tx_ref`, then atomically mark the payment `succeeded` and property `sold`/`rented`.
  - `POST /api/payments/request` provides an offline/demo admin approval fallback that reserves the property as `pending` until an admin approves or rejects it.
- **FR-09 Contact Form & Admin Inbox:** Visitors and users submit contact messages stored in PostgreSQL and reviewed by admins.
- **FR-10 Admin Management:** Admins view platform statistics, create employee agent accounts, toggle user active/inactive status, delete eligible users, verify/unpublish properties, and review payment/tenant requests.

### 3.1.2 Non-Functional Requirements
- **Usability:** Consistent, mobile-first **Bootstrap 5.3** interface with unified offcanvas dashboard sidebar, English/Amharic toggle, and light/dark mode (`data-bs-theme`).
- **Security:** bcrypt (cost 12) password hashing, keyed hashes for auth tokens/codes, JWT verification with `tokenVersion`, rate-limited auth endpoints, CORS allowlist, HTTPS-only Chapa checkout URL validation, and constant-time HMAC-SHA256 webhook verification.
- **Performance:** Non-blocking Express 5 API, Prisma connection pooling via Neon, indexed PostgreSQL queries, and optimized Vite production bundling.
- **Reliability & Integrity:** Transactional updates (`prisma.$transaction`) prevent double-booking or conflicting property status updates during payment review/verification.
- **Maintainability:** Clear separation of routes, middleware, services, utils, and Bootstrap React components, backed by automated Node unit tests.

## 3.2 System Use Case Diagram

```mermaid
flowchart LR
  Visitor(["Public Visitor"])
  Buyer(["Buyer / Tenant"])
  Seller(["Owner / Agent"])
  Admin(["Administrator"])

  subgraph System["Hamdail Real Estate Management System"]
    UC1(["Search & Filter Properties"])
    UC2(["View Property Details"])
    UC3(["Submit Contact Inquiry"])
    UC4(["Register, Verify Email & Login"])
    UC5(["Apply for Rental"])
    UC6(["Book Viewing Appointment"])
    UC7(["Pay via Chapa / Request Approval"])
    UC8(["Submit Maintenance / Renewal"])
    UC9(["Manage Own Listings (CRUD)"])
    UC10(["View Payment History"])
    UC11(["Verify / Unpublish Listings"])
    UC12(["Manage Users & Create Agents"])
    UC13(["Review Applications & Create Leases"])
    UC14(["Review Offline Payment Requests"])
    UC15(["Manage Maintenance & Appointments"])
  end

  Visitor --> UC1
  Visitor --> UC2
  Visitor --> UC3
  Visitor --> UC4

  Buyer --> UC1
  Buyer --> UC2
  Buyer --> UC5
  Buyer --> UC6
  Buyer --> UC7
  Buyer --> UC8
  Buyer --> UC10

  Seller --> UC4
  Seller --> UC9
  Seller --> UC10

  Admin --> UC4
  Admin --> UC11
  Admin --> UC12
  Admin --> UC13
  Admin --> UC14
  Admin --> UC15
```

## 3.3 Key Sequence Diagram — Chapa Payment Checkout & Verification

```mermaid
sequenceDiagram
  actor Buyer as Buyer / Tenant
  participant UI as React Checkout UI
  participant API as Express Payment API
  participant DB as PostgreSQL (Prisma)
  participant Chapa as Chapa API v1

  Buyer->>UI: Open /payment/checkout/:id
  UI->>API: GET /api/payments/config
  API-->>UI: { chapaEnabled, vatRatePercent: 15, currency: "ETB" }

  Buyer->>UI: Click "Pay with Chapa"
  UI->>API: POST /api/payments/initialize { propertyId }
  API->>DB: Verify property is verified & available; create pending Payment (subtotal + 15% VAT)
  API->>Chapa: POST /v1/transaction/initialize (Bearer CHAPA_SECRET_KEY)
  Chapa-->>API: { status: "success", data: { checkout_url } }
  API-->>UI: { checkoutUrl, txRef }
  UI->>Chapa: Redirect browser to Chapa HTTPS checkout

  Chapa-->>API: POST /api/payments/webhook (HMAC Chapa-Signature)
  Chapa-->>UI: Redirect to /payment/return?tx_ref=property-...
  UI->>API: POST /api/payments/verify { tx_ref }
  API->>Chapa: GET /v1/transaction/verify/:tx_ref
  Chapa-->>API: { status: "success", amount, currency: "ETB", tx_ref }
  API->>DB: Transaction: Payment=succeeded, Property=sold/rented
  API-->>UI: Verified payment summary (subtotal, VAT, total)
```

## 3.4 Key State Diagrams

### Property Status Lifecycle
```mermaid
stateDiagram-v2
  [*] --> active: Admin verifies listing
  active --> sale: Listed for sale
  active --> rent: Listed for rent
  sale --> pending: Offline approval request submitted
  rent --> pending: Offline approval request submitted
  pending --> sold: Admin approves sale request
  pending --> rented: Admin approves rent request
  pending --> sale: Admin rejects / Chapa fails
  pending --> rent: Admin rejects / Chapa fails
  sale --> sold: Chapa payment verified
  rent --> rented: Chapa payment verified
```

### Payment Status Lifecycle
```mermaid
stateDiagram-v2
  [*] --> pending: Chapa initialized
  pending --> succeeded: Verified by Chapa / webhook
  pending --> failed: Cancelled, rejected, or init error
  [*] --> awaiting_approval: Offline / demo request submitted
  awaiting_approval --> approved: Admin approves
  awaiting_approval --> rejected: Admin rejects
  awaiting_approval --> failed: Admin notification email failed
```

---

# CHAPTER FOUR: SYSTEM DESIGN

## 4.1 Design Goals
- **Usability:** Uniform Bootstrap 5.3 component system (cards, badges, alerts, offcanvas sidebar, responsive tables, and forms) across all pages.
- **Performance:** Vite-bundled React 19 CSR frontend, stateless Express 5 API, pooled Neon PostgreSQL connections, and indexed foreign/status keys.
- **Security:** TLS 1.3 in transit, bcrypt cost-12 password hashes, keyed HMAC hashes for auth codes, JWT with `tokenVersion`, Chapa secret confined strictly to backend env, HTTPS domain allowlist on Chapa `checkout_url`, and HMAC-SHA256 webhook verification.
- **Maintainability:** Modular folder structure (`routes/`, `middleware/`, `services/`, `utils/`, `components/`, `pages/`).

## 4.2 Three-Tier PERN Architecture

```mermaid
flowchart TB
  subgraph Client["Presentation Tier (Browser)"]
    React["React 19 + Vite SPA\nBootstrap 5.3 (Light/Dark + EN/AM)"]
  end

  subgraph Server["Application Tier (Node.js / Express 5)"]
    API["REST API + JWT/RBAC Middleware\nAuth · Properties · Tenants · Payments · Admin · Contact"]
    ChapaSvc["Chapa Service\n(Initialize / Verify / HMAC Webhook)"]
    EmailSvc["SMTP Email Service\n(Nodemailer)"]
  end

  subgraph Data["Data Tier"]
    PG[("PostgreSQL (Neon)\nManaged via Prisma ORM 7")]
    FS[("File Storage\n/uploads")]
  end

  ChapaExt["Chapa Payment Gateway\n(api.chapa.co/v1)"]

  React <-->|HTTPS / JSON| API
  API <--> PG
  API <--> FS
  API --> ChapaSvc
  ChapaSvc <-->|HTTPS| ChapaExt
  ChapaExt -->|Webhook| API
  API --> EmailSvc
```

## 4.3 Persistent Data Model (Aligned with `backend/prisma/schema.prisma`)

All primary keys use **PostgreSQL `UUID`**. User roles are stored in a **single `users` table** using the `user_role` enum (`buyer`, `seller`, `agent`, `admin`) rather than separate subclass tables.

| Table (`@@map`) | Key Columns | Purpose |
| --- | --- | --- |
| `users` | `id (UUID PK)`, `name`, `username (UQ)`, `email (UQ)`, `password_hash`, `role (enum)`, `status`, `email_verified`, `token_version` | All 4 user roles with auth and profile fields |
| `auth_codes` | `id (UUID PK)`, `user_id (FK)`, `purpose`, `code_hash`, `expires_at`, `attempts` | Keyed-hash email verification tokens & password reset codes |
| `properties` | `id (UUID PK)`, `title`, `price (Decimal)`, `city`, `area`, `property_type`, `status`, `listing_intent`, `is_verified`, `verification_status`, `seller_id (FK)` | Property listings and metadata |
| `property_media` | `id (UUID PK)`, `property_id (FK)`, `media_type`, `category`, `file_url`, `is_primary` | Categorized photos, floor plans, and videos |
| `property_rooms` | `id (UUID PK)`, `property_id (FK)`, `floor`, `room_type`, `room_name` | Optional per-floor room descriptions |
| `property_documents` | `id (UUID PK)`, `property_id (FK)`, `document_type`, `file_url`, `reference_number` | Identity, ownership, authorization, and company docs |
| `property_verifications` | `id (UUID PK)`, `property_id (UQ FK)`, `status`, `reviewer_id (FK)`, `decision`, `reason` | Admin verification review audit record |
| `payments` | `id (UUID PK)`, `tx_ref (UQ)`, `user_id (FK)`, `property_id (FK)`, `subtotal`, `vat_amount`, `amount`, `currency`, `status`, `payment_method (chapa \| demo_manual)`, `intent`, `previous_property_status` | Chapa & offline approval payment records with 15% VAT breakdown |
| `rental_applications` | `id (UUID PK)`, `tenant_id (FK)`, `property_id (FK)`, `status`, `reviewer_id (FK)`, `review_note` | Rental applications (unique per tenant/property) |
| `leases` | `id (UUID PK)`, `tenant_id (FK)`, `property_id (FK)`, `application_id (UQ FK)`, `start_date`, `end_date`, `monthly_rent`, `payment_due_day`, `status` | Active/expired/terminated leases created from approved applications |
| `lease_renewal_requests` | `id (UUID PK)`, `lease_id (FK)`, `requested_end_date`, `status`, `reviewer_id (FK)` | Tenant lease extension requests |
| `rent_payment_requests` | `id (UUID PK)`, `lease_id (FK)`, `tenant_id (FK)`, `period_key (YYYY-MM)`, `amount`, `due_date`, `status` | Monthly demo rent review records |
| `maintenance_requests` | `id (UUID PK)`, `lease_id (FK)`, `tenant_id (FK)`, `title`, `description`, `status`, `reviewer_id (FK)` | Maintenance issue tracking on active leases |
| `tenant_appointments` | `id (UUID PK)`, `tenant_id (FK)`, `property_id (FK?)`, `lease_id (FK?)`, `scheduled_at`, `purpose`, `status` | Viewing and lease-related appointments |
| `contact_messages` | `id (UUID PK)`, `name`, `email`, `phone`, `message`, `role`, `status` | Public contact form inbox |

## 4.4 Graphical User Interface Notes
Replace the old mockups in the Word/PDF report (Figures 4.13–4.23) with live screenshots of the unified **Bootstrap 5.3** interface:
- Landing Page (Dire Dawa search bar with Sale/Rent toggle, neighborhood & property type filters)
- Login / Register / Reset Password card (unified forest-green gradient backdrop)
- Tenant/Buyer Dashboard (summary KPIs, quick actions, My Tenancy panel, rental listings)
- Property Details page & unified Checkout page (Chapa + Offline Approval cards with 15% VAT summary)
- Payment Return page (verified Chapa breakdown / pending approval summary)
- Owner/Agent Dashboard & 6-step Add Property wizard
- Admin Dashboard, Manage Users, Property Management, Demo Payment Requests, Tenant Requests, and Contact Inbox

---

# CHAPTER FIVE: CONCLUSION AND RECOMMENDATIONS

## 5.1 Conclusion
The **Hamdail Real Estate Management System** delivers a centralized, responsive **PERN** web platform (PostgreSQL, Express.js, React.js, Node.js with Prisma ORM and **Bootstrap 5.3**) tailored for Dire Dawa, Ethiopia. It replaces manual record-keeping and static directory pages with verified property listings, RBAC for four user roles (`buyer`, `seller`, `agent`, `admin`), complete tenant lifecycle workflows, bilingual English/Amharic UI, and server-verified **Chapa** payment processing (with 15% VAT breakdown, webhook verification, and an offline/demo approval fallback).

## 5.2 Recommendations
1. **Interactive GIS Mapping:** Integrate Leaflet.js / OpenStreetMap using the existing optional `latitude` and `longitude` columns.
2. **Cloud Object Storage:** Move uploaded images, floor plans, and verification documents from local `uploads/` to persistent cloud storage (e.g., S3, Cloudinary, or Cloudflare R2).
3. **E-Signatures & PDF Lease Export:** Add downloadable PDF lease agreements and payment receipts, plus legally compliant electronic signatures.
4. **Progressive Web App (PWA):** Support offline viewing of assigned listings for field agents in areas with intermittent connectivity.
5. **Distributed Rate Limiting:** Replace in-memory rate-limit counters with Redis before scaling to multiple backend instances.
6. **Live Analytics & Split Payouts:** Expand historical pricing analytics and integrate Chapa subaccount split payouts between owners and agents.

---

# References

1. N. Naeem, "Digital real estate: A review of the technologies and tools transforming the industry and society," *Journal of Smart Environments*, 2023. Available: https://doi.org/10.1007/s44268-023-00016-0
2. K. E. Kendall and J. E. Kendall, *Systems Analysis and Design*, 10th ed. Pearson, 2019.
3. J. Highsmith, *Agile Software Development Ecosystems*. Boston, MA: Addison-Wesley, 2002.
4. S. Tilkov and S. Vinoski, "Node.js: Using JavaScript to build high-performance network programs," *IEEE Internet Computing*, vol. 14, no. 6, pp. 80–83, 2010.
5. D. Rosenberg and M. Stephens, *Use Case Driven Object Modeling with UML: Theory and Practice*. Berkeley, CA: Apress, 2007.
6. S. Chinna, *Full-Stack Web Development with React and Node.js: Building Scalable Web Applications*. Birmingham, UK: Packt Publishing, 2024.
7. H.-J. Schönig, *Mastering PostgreSQL 15: Advanced techniques to build and administer scalable and highly reliable database systems*. Birmingham, UK: Packt Publishing, 2023.
8. Chapa Financial Technologies, "Chapa API Documentation — Accept Payments & Webhooks." Available: https://developer.chapa.co/docs
