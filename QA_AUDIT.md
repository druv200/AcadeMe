# AcadeMe QA Audit

Date: 2026-12-04  
Automated suite: `server/test/qa.integration.test.js`  
Result: **50 / 50 passing**

## Baseline findings and fixes

| Priority | Finding | Resolution |
| --- | --- | --- |
| Critical | Importing `server.js` started a listener on port 5000, preventing isolated tests. | Split the Express application into `src/app.js`; `src/server.js` now only starts the listener. |
| Critical | Anyone could register as `Admin` or `Faculty`. | Public registration is restricted to `Applicant` and `Student`; sensitive APIs enforce server-side RBAC. |
| Critical | Google sign-in trusted decoded or user-supplied identity data. | The API now requires a Google ID credential, verifies it with Google, and checks issuer, audience, and verified email. |
| High | The WhatsApp webhook accepted a browser-controlled bypass header. | Removed the bypass. Every webhook request needs a correct HMAC signature. |
| High | PII, payment, operations, and ontology endpoints were broadly public. | Added Bearer authentication and role checks to protected routes. |
| High | Fee splits could differ from the invoice total and still create an order. | The service rejects any non-reconciling split. |
| High | Failed Razorpay calls could be represented with a fabricated order ID. | Production now fails closed; development returns an explicitly labelled demo order only. |
| Medium | Uploads accepted arbitrary file types. | Limited documents to PDF, JPEG, PNG, and WebP with a 10 MB single-file limit. |
| Medium | Blank OCR input defaulted to 85%, risking an unjustified admission outcome. | Blank extraction is now incomplete rather than assigned a fabricated score. |
| Medium | Sidebar contained four duplicate resize handles. | Reduced to one labelled resize control. |

## Fifty test cases

| ID | Area | Scenario | Expected result | Result |
| --- | --- | --- | --- | --- |
| QA-01 | Platform | Health endpoint | `200 HEALTHY` | Pass |
| QA-02 | Platform | Unknown API route | `404` | Pass |
| QA-03 | CORS | Configured app origin | Origin is allowed | Pass |
| QA-04 | CORS | Unknown origin | `403` | Pass |
| QA-05 | Auth | Applicant registration | Account and JWT created | Pass |
| QA-06 | Auth | Public Admin registration | Rejected | Pass |
| QA-07 | Auth | Duplicate email | `409 Conflict` | Pass |
| QA-08 | Auth | Invalid email | Validation error | Pass |
| QA-09 | Auth | Weak password | Validation error | Pass |
| QA-10 | Auth | Valid password login | JWT created | Pass |
| QA-11 | Auth | Invalid password login | `401` | Pass |
| QA-12 | Auth | Current user without token | `401` | Pass |
| QA-13 | Auth | Invalid JWT | `403` | Pass |
| QA-14 | Auth | Valid current-user token | Correct profile returned | Pass |
| QA-15 | RBAC | Applicant reads user directory | `403` | Pass |
| QA-16 | RBAC | Admin reads user directory | `200` | Pass |
| QA-17 | Google OAuth | Email-only body | Rejected | Pass |
| QA-18 | Google OAuth | Missing server Client ID | Safe configuration error | Pass |
| QA-19 | WhatsApp | Missing HMAC signature | `401` | Pass |
| QA-20 | WhatsApp | Retired demo-bypass header | Still rejected | Pass |
| QA-21 | WhatsApp | Valid HMAC webhook | Applicant event processed | Pass |
| QA-22 | WhatsApp | Valid envelope without messages | Safe `NO_MESSAGE` response | Pass |
| QA-23 | Admissions | Score above 100 | Validation error | Pass |
| QA-24 | Admissions | Valid direct application | Admission processed | Pass |
| QA-25 | Admissions | Anonymous applicant list | `401` | Pass |
| QA-26 | Admissions | Faculty applicant list | Records returned | Pass |
| QA-27 | Uploads | Missing document | `400` | Pass |
| QA-28 | Uploads | Text-file upload | Rejected | Pass |
| QA-29 | Agents | Anonymous matrix access | `401` | Pass |
| QA-30 | Agents | Authenticated matrix access | Six agents returned | Pass |
| QA-31 | Agents | Faculty enrollment run | Application processed | Pass |
| QA-32 | Agents | Applicant financial-aid run | `403` | Pass |
| QA-33 | Agents | Admin financial-aid run | Assessment returned | Pass |
| QA-34 | Agents | Faculty substitution run | Slot reallocated | Pass |
| QA-35 | Agents | Faculty syllabus run | Coverage record returned | Pass |
| QA-36 | Agents | Admin fee guardian run | Ledger scan completed | Pass |
| QA-37 | Finance | Anonymous invoice list | `401` | Pass |
| QA-38 | Finance | Negative invoice amount | Validation error | Pass |
| QA-39 | Finance | Valid invoice | Invoice created | Pass |
| QA-40 | Finance | Split total mismatch | `400` | Pass |
| QA-41 | Finance | Development payment flow | Explicit demo, not live payment | Pass |
| QA-42 | Finance | Settle unknown invoice | `404` | Pass |
| QA-43 | Finance | Settle existing invoice in development | Invoice marked settled | Pass |
| QA-44 | Timetable | Invalid day and period | Validation error | Pass |
| QA-45 | Timetable | Valid faculty slot | Slot created | Pass |
| QA-46 | Fleet | Valid bus registration | Bus created | Pass |
| QA-47 | Fleet | Duplicate bus ID | `409 Conflict` | Pass |
| QA-48 | Fleet | Invalid GPS range | Validation error | Pass |
| QA-49 | Ontology | Admin creates campus | Campus node created | Pass |
| QA-50 | Ontology | Admin role mutation | Role mutation committed | Pass |

## External integration checks still required

These are intentionally not simulated as successful real-world events. Complete them only after adding valid credentials in `server/.env`:

1. A genuine Google Identity credential whose audience matches `GOOGLE_CLIENT_ID`.
2. A Gemini request with `GEMINI_API_KEY` and an enabled model account.
3. A Razorpay sandbox order and a signed payment webhook.
4. A real Meta webhook challenge and signed inbound WhatsApp payload.
5. PostgreSQL persistence, migration, restart, and backup/recovery validation.
