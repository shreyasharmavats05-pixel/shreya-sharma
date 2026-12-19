# Deploying SHRE' Candle Studio on Hostinger

This project is pre-configured for **Hostinger Node.js Web Apps (hPanel)** and **Hostinger VPS**.

## 1. Hostinger hPanel (Node.js Web App)
1. **Node.js Version**: Select **Node 20 LTS** or **Node 22 LTS** (`engines.node >= 20.0.0`).
2. **Build Command**:
   ```bash
   npm run build
   ```
   This builds the frontend into `dist/` and compiles the backend entry into `server.js`.
3. **Start Command / Entry File**:
   - **Start Command**: `npm start` (runs `node server.js`)
   - **Entry File** (if prompted): `server.js`
4. **Environment Variables** (in hPanel → Environment Variables):
   - `NODE_ENV=production`
   - `GEMINI_API_KEY=your_gemini_api_key`
   - `APP_URL=https://shop.shrescents.com`
   - `ADMIN_PASSCODE=your_studio_admin_passcode`
   - *(Optional)* `DATA_DIR=/absolute/path/to/persistent-data` if using automated Git deployments so `data/*.json` records are preserved across pulls.

## 2. Hostinger VPS (PM2 / Reverse Proxy)
1. Upload the repository or clone via Git.
2. Create a `.env` file based on `.env.example`.
3. Install dependencies, build, and start with PM2:
   ```bash
   npm install
   npm run build
   pm2 start server.js --name shre-candle-studio
   pm2 save
   ```
4. Point Nginx / LiteSpeed reverse proxy for `shop.shrescents.com` to `http://127.0.0.1:3000`.
