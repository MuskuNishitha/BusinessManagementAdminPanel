# Business Manager Admin

Start the backend on port 5000 and create an administrator using the backend’s seed script.

From the repository root:

```powershell
Set-Location bm-admin
npm.cmd ci
npm.cmd run dev
```

Open `http://localhost:5173` and sign in with the administrator’s phone number and password. The app uses `http://localhost:5000/api` by default. To use another backend URL, set `VITE_API_URL` in `.env.local` before starting Vite.

Run `npm.cmd run lint` and `npm.cmd run build` to verify the app. Configure your web server to serve the built `index.html` for client-side routes if you host the production build.
