# 🌍 NAMASTE Dual Coding – Healthcare Concept Mapping using FHIR & ICD-11

> A backend system that automates mapping between local medical terminology (NAMASTE codes) and global WHO ICD-11 codes using FHIR ConceptMap resources.

---

## 🧠 Overview

**NAMASTE Dual Coding** is a healthcare interoperability project built with **Node.js**, **Express**, and **MongoDB**, integrating with **WHO’s ICD-11 APIs** and **FHIR ConceptMap** standards.

It automates the process of linking **local health terminology** with **international coding standards**, which is essential for clinical data exchange, research, and interoperability across healthcare systems.

This project does **not** currently use AI or ML; it follows a deterministic approach using official WHO APIs and FHIR specifications.

---

## 🚀 Features

✅ **FHIR Integration** – Uses WHO ICD-11 and HAPI FHIR servers for concept mapping.  
✅ **ConceptMap Generation** – Automatically builds ConceptMap JSON objects following FHIR R4.  
✅ **MongoDB Storage** – Stores local NAMASTE codes and FHIR mapping IDs.  
✅ **Dual Coding Logic** – Links NAMASTE terms to both TM2 and MMS ICD-11 concepts.  
✅ **REST APIs** – Provides endpoints for search and mapping retrieval.

---

## 🧩 System Architecture

NAMASTE (Local DB)
│
▼
┌──────────────────────┐
│ Node.js + Express │
│ (Mapping Engine) │
└──────────────────────┘
│
▼
┌──────────────────────────────┐
│ WHO ICD-11 API (FHIR + TM2) │
└──────────────────────────────┘
│
▼
┌──────────────────────┐
│ HAPI FHIR Server │
│ (ConceptMap Store) │
└──────────────────────┘

---

## ⚙️ Tech Stack

| Layer             | Technology                           |
| ----------------- | ------------------------------------ |
| **Backend**       | Node.js, Express.js                  |
| **Database**      | MongoDB (Mongoose ORM)               |
| **External APIs** | WHO ICD-11 API (TM2 & MMS endpoints) |
| **FHIR Server**   | HAPI FHIR (Public Server)            |
| **Auth**          | OAuth2 (Client Credentials flow)     |
| **View Engine**   | EJS                                  |
| **Other**         | Axios, Method-Override, ejs-mate     |

---
