# HotelOps Deployment Guide 🚀

To host your full-stack application online, you cannot use Netlify for everything because Netlify is primarily for **Frontends** (Visuals). Your app has a **Backend** (Server) and a **Database** (Data) which require different homes.

Here is the industry-standard "Student Stack" (Free Tier Friendly):
1.  **Frontend**: **Netlify** (Hosts the React website)
2.  **Backend**: **Render** (Hosts the Node.js server)
3.  **Database**: **Neon** (Hosts the PostgreSQL database)

---

## 🛑 STEP 1: PREPARE THE DATABASE (Neon.tech)
*SQLite (the file you have now) generally deletes itself on cloud servers. We must use PostgreSQL.*

1.  Go to [Neon.tech](https://neon.tech) and sign up (Free).
2.  Create a Project called `hotelops`.
3.  Copy the **Connection String** (it looks like `postgres://user:pass@ep-xyz.aws.neon.tech/neondb...`).
4.  Open your project code (VS Code recommended):
    -   Go to `backend/prisma/schema.prisma`.
    -   Change `provider = "sqlite"` to `provider = "postgresql"`.
    -   Go to `backend/.env`.
    -   Replace `DATABASE_URL` with your new Neon connection string.
5.  Run this command in your `backend` terminal to set up the cloud database:
    ```bash
    npx prisma db push
    ```

---

## ⚙️ STEP 2: DEPLOY BACKEND (Render.com)

1.  Go to [Render.com](https://render.com) and sign up.
2.  Click **New +** -> **Web Service**.
3.  Connect your GitHub repository (you will need to push your code to GitHub first).
    -   *If you haven't used GitHub:*
        -   Create a repo on GitHub.com.
        -   Run inside your project:
            ```bash
            git init
            git add .
            git commit -m "Initial commit"
            git remote add origin <your-github-repo-url>
            git push -u origin master
            ```
4.  **Render Settings**:
    -   **Root Directory**: `backend`
    -   **Build Command**: `npm install && npx prisma generate && npm run build`
    -   **Start Command**: `npm start`
5.  **Environment Variables** (Scroll down on Render page):
    -   Add `DATABASE_URL`: (Paste your Neon connection string)
    -   Add `JWT_SECRET`: (Make up a long secure password)
    -   Add `NODE_ENV`: `production`
6.  Click **Deploy**.
7.  Wait for it to finish. Use the URL Render gives you (e.g., `https://hotelops-backend.onrender.com`).
    -   *Save this URL, you need it for the frontend.*

---

## 🎨 STEP 3: DEPLOY FRONTEND (Netlify)

1.  Open your project code again.
2.  Find where the Frontend talks to the Backend.
    -   Likely in `frontend/src/api/` or `axios` config.
    -   Replace `http://localhost:3001` with your **Render Backend URL** (e.g., `https://hotelops-backend.onrender.com`).
3.  Open your terminal in the `frontend` folder:
    ```bash
    cd frontend
    npm run build
    ```
4.  This creates a `dist` folder.
5.  Go to [Netlify.com](https://netlify.com) and log in.
6.  Go to **Sites** -> **Add new site** -> **Deploy manually**.
7.  **Drag and drop** the `dist` folder from your computer into the Netlify page.
8.  **Done!** Netlify will give you a live URL (e.g., `https://hotelops.netlify.app`).

---

## 🔎 SUMMARY OF CHANGES YOU NEED TO MAKE to your code

If you upload the code exactly as it is now, it will fail because it is set up for your laptop ("localhost").

**1. backend/prisma/schema.prisma:**
```diff
- provider = "sqlite"
+ provider = "postgresql"
```

**2. backend/package.json (Ensure you have a build script):**
```json
"scripts": {
  "build": "tsc",
  "start": "node dist/server.js"
}
```

**3. frontend/src/config.ts (or wherever your API URL is):**
```javascript
// Change this:
export const API_URL = "http://localhost:3001/api/v1";
// To this (after you get your Render link):
export const API_URL = "https://your-app-name.onrender.com/api/v1";
```
