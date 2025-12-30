# How to Run HotelOps on Any Computer (Windows/Mac/Linux)

This folder contains the complete source code. Because differents computers (Mac vs Windows) speak different languages, you cannot just copy-paste the `node_modules` folder.

Follow these steps when moving to a new computer:

## 1. Prerequisites
You must have **Node.js** installed on the new computer.
- Download it here: https://nodejs.org/ (Download the "LTS" version)
- Check if installed by typing in terminal: `node -v`

## 2. "Clean" the Project (Crucial Step!)
If you copied this folder from another computer, specific files might be broken.
1.  **Delete** the `node_modules` folder inside `backend`.
2.  **Delete** the `node_modules` folder inside `frontend`.
*(If they don't exist, that's fine)*

## 3. Install Dependencies
Open your terminal (Command Prompt on Windows, Terminal on Mac) and run:

**For the Backend:**
```bash
cd backend
npm install
npx prisma generate
cd ..
```

**For the Frontend:**
```bash
cd frontend
npm install
cd ..
```

## 4. Run the App

### 🍎 On Mac / Linux
Open terminal in this folder and run:
```bash
./start.sh
```
*(If it says "permission denied", run `chmod +x start.sh` first)*

### 🪟 On Windows
Double-click the **`start.bat`** file in this folder.
*OR*
Open Command Prompt and run:
```cmd
start.bat
```

---

## ⚠️ Troubleshooting Database Issues
If the app complains about the database (Prisma Client errors):
1.  Go to `backend` folder.
2.  Run: `npx prisma generate`
3.  Run: `npx prisma db push`
4.  Try starting again.
