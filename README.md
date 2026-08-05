# FlowMind AI System Setup Guide

This guide details the step-by-step process for setting up and running the complete **FlowMind AI** system from a fresh clone or zip export.

The system relies on a dual-stack architecture:
- **Frontend**: Vite + React + TypeScript + TailwindCSS
- **Backend**: FastAPI + Pydantic + Uvicorn + Python 3.10+
- **Database & Auth**: Supabase

---

## 1. Prerequisites

Make sure you have the following installed on your machine:
- **Node.js**: `v18+` recommended
- **Python**: `v3.10+` recommended
- **uv** or **pip**: for Python package management

---

## 2. Environment Variables

Create a `.env` file in the root directory (where `package.json` is located). You will need your Supabase keys and a Groq API key (for AI features).

```env
VITE_SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
SUPABASE_SERVICE_ROLE_KEY="YOUR_SUPABASE_SERVICE_ROLE_KEY"
GROQ_API_KEY="YOUR_GROQ_API_KEY"
```

---

## 3. Database Setup (Supabase)

You must run the provided SQL scripts in your Supabase SQL Editor to set up the database schema and secure Row-Level Security (RLS) policies:

1. Go to the **SQL Editor** in your Supabase dashboard.
2. Open and run `supabase/migrations/20260728181354_create_flowmind_schema.sql` to create all required tables (`forms`, `fields`, `submissions`, `workflows`, `tasks`, `users`).
3. Open and run `supabase_rls_policies.sql` to enforce user isolation and security rules.

---

## 4. Install Dependencies

You need to install dependencies for both the frontend and the backend.

### Frontend (React / Vite)
Run the following in the root directory:

```bash
npm install
```

### Backend (Python / FastAPI)
We recommend using a virtual environment. You can use `uv` or standard `python -m venv`.

#### Using `uv`:
```bash
uv venv
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

# Install requirements
uv pip install -r requirements.txt
```

#### Using standard `pip`:
```bash
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
```

---

## 5. Running the System

You will need to run two separate terminal windows—one for the frontend and one for the backend.

### Terminal 1: Start the FastAPI Backend
Ensure your virtual environment is activated, then run:

```bash
uvicorn backend.main:app --reload
```
- **Backend API**: `http://localhost:8000`
- **Interactive Swagger Docs**: `http://localhost:8000/docs`

### Terminal 2: Start the React Frontend
In the root directory, run:

```bash
npm run dev
```
- **Frontend App**: `http://localhost:5173`

---

> [!TIP]
> **Authentication Flow**  
> When you open the frontend, you will be prompted to Sign In or Sign Up. Once authenticated, JWT tokens are automatically passed securely from the React client to your FastAPI backend to authorize database transactions!
