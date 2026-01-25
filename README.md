# Telsem Security

Authorized Security Testing. Done Right.

Telsem Security is a lightweight security orchestration platform built for developers and security teams who care about speed, safety, and consent.

It combines a modern React-based interface with a strict backend enforcement layer to ensure that every scan is authenticated, authorized, and auditable.

Security testing should be powerful — but never reckless.
Telsem Security makes safe testing the default.

# What Problem Telsem Solves

Most security tools focus on what to scan, not whether they should.

Telsem Security is built around a core principle:

No consent. No scope. No scan.

The backend enforces authentication, scope, and access rules so that security testing stays ethical, legal, and controlled — without slowing developers down.

# Core Features
## Secure by Design

JWT-based authentication

Role-aware access control

Backend-enforced consent & scope

Audit-ready architecture

## Developer-Friendly UX

Clean React UI (pure CSS, no bloat)

Project-based scan workflow

Simple scan creation wizard

Fast navigation and minimal friction

## Actionable Results

Scan result viewer

Vulnerability summaries

Fix & Learn remediation panel

Structured data ready for reporting

## Product Architecture

Telsem Security follows a clear separation of responsibility:

Frontend → UX, visualization, workflow

Backend → Trust, rules, enforcement, and data integrity

The frontend never makes security decisions.
The backend always does.

# Tech Stack
Frontend

React

Vite

Pure CSS

Backend

Python

Flask

SQLAlchemy

JWT Authentication

SQLite (default)

# Repository Structure
Telsem-security/
├── frontend/        # React application
└── backend/         # Flask API & security logic

# Quick Start
Frontend
cd frontend
npm install
npm run dev


Runs at:

http://localhost:5173

Backend
cd backend
python -m venv venv
source venv/bin/activate   # Linux/macOS
pip install -r requirements.txt
python app.py


Runs at:

http://127.0.0.1:5000

# Security Philosophy

Telsem Security enforces:

### Authentication before action

### Authorization before execution

### Scope validation before scanning

### Backend control over all sensitive logic

This makes it suitable for:

Internal security teams

Educational security labs

Authorized penetration testing workflows

# Ethical Use Only

Telsem Security is designed exclusively for authorized security testing.

You must own the systems you scan or have explicit written permission.

Misuse of this software is strictly prohibited.

# Roadmap

Project-level consent management

Scan ownership & multi-tenant support

Audit logs & activity history

Advanced vulnerability analytics

Optional FastAPI migration

# Vision

We believe security tools should be:

Fast for developers

Strict about safety

Transparent by default

Telsem Security is a step toward responsible security automation.

# Contributing

We welcome contributions from developers and security researchers.
Open an issue or submit a pull request to get involved.