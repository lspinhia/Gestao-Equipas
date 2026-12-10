# Multi-Computer Sync Guide (GitHub + Supabase)

This document explains how to keep both **source code** and **live app data** synchronized across computers for **Gestão de Pessoas**.

## Overview

- **Code Sync (Git + GitHub):** `https://github.com/lspinhia/Gestao-Equipas` (`main` branch)
- **Live Data Sync (Supabase):** Project **Gestão Equipas** (`https://nkfketgqbpuzurbdwfqg.supabase.co`), already pre-configured in `js/config.js`.

---

## 1. One-Time Setup on the Other Computer

1. **Install Git** (if not already installed).
2. **Configure your Git identity and defaults** (uses your GitHub noreply email to match GitHub's email privacy protection and avoid `GH007` push rejections):

   ```powershell
   git config --global user.name "Luís Filipe Pereira dos Santos Pinheiro"
   git config --global user.email "289028264+lspinhia@users.noreply.github.com"
   git config --global init.defaultBranch main
   git config --global pull.rebase false
   ```

3. **Replace the old non-Git folder with a GitHub clone:**
   - Rename your existing project folder on that PC to `Planificação Recursos (backup)` (keep it temporarily in case you have uncopied local edits or browser backups).
   - Open PowerShell in the parent folder and clone the repository:

     ```powershell
     git clone https://github.com/lspinhia/Gestao-Equipas.git "Planificação Recursos"
     ```

   - Sign in to GitHub when **Git Credential Manager** prompts.

---

## 2. Everyday Code Sync Routine (Both Computers)

- **Before you start working:**

  ```powershell
  git pull
  ```

- **When you finish working:**

  ```powershell
  git add -A
  git commit -m "Describe your change"
  git push
  ```

---

## 3. Supabase Live Data Sync

Code sync via GitHub does not automatically sync browser `localStorage` data. Supabase handles live database sync across machines:

1. **First-time activation:**
   - Open `index.html` (or the desktop app) and click **Entrar na Cloud**.
   - Create your account (the first authenticated user is automatically promoted to **Coordenador**; confirm your email if Supabase sends a confirmation link).
2. **Migrating existing local browser data (if applicable):**
   - If you previously entered real data in your other PC's browser, open **Definições & Cloud → Exportar Backup JSON** on that PC to save a backup.
   - Import the JSON backup in **Definições & Cloud** while signed in, then click **Enviar Dados Locais para Cloud**.
3. **Connecting the second computer:**
   - Open `index.html` (or the desktop app), click **Entrar na Cloud**, and sign in with the same account.
   - Team members, absences, coverage rules, and settings will sync automatically in real time.

---

## 4. Troubleshooting

- **`GH007: Your push would publish a private email address`:**
  Make sure your commit author email is set to the GitHub noreply address:

  ```powershell
  git config --global user.email "289028264+lspinhia@users.noreply.github.com"
  ```

  If a local commit already contains your personal email, amend it before pushing:

  ```powershell
  git commit --amend --reset-author --no-edit
  ```

- **`fatal: detected dubious ownership in repository` (on external or shared drives):**
  Mark the folder as a safe directory for Git:

  ```powershell
  git config --global --add safe.directory "G:/Pessoais/AI/Apps/Planificação Recursos"
  ```
