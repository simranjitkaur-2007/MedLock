# Ngrok Setup for Phone-to-Laptop Demo

Use this when you want to open HealthChain on your phone and connect to your laptop services over HTTPS.

## 1) Install and authenticate ngrok

On macOS:

```bash
brew install ngrok/ngrok/ngrok
ngrok config add-authtoken <YOUR_NGROK_AUTHTOKEN>
```

Get your token from [https://dashboard.ngrok.com/get-started/your-authtoken](https://dashboard.ngrok.com/get-started/your-authtoken).

## 2) Start local services on laptop

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend (Live Server or any static server on port 5500):

```bash
cd frontend
python3 -m http.server 5500
```

## 3) Create two ngrok tunnels

From project root:

```bash
ngrok start --config ./ngrok.yml.example --all
```

This creates:
- `https://<frontend-subdomain>.ngrok-free.app` -> `http://localhost:5500`
- `https://<api-subdomain>.ngrok-free.app` -> `http://localhost:5000`

## 4) Open on your phone

Use this URL format:

```text
https://<frontend-subdomain>.ngrok-free.app/?apiBase=https://<api-subdomain>.ngrok-free.app
```

The `apiBase` query param is saved in browser local storage by `frontend/app.js`, so your phone keeps using the API tunnel in later reloads.

## 5) Optional: clear saved API override

If you need to switch back to local defaults, run this in the browser console:

```js
localStorage.removeItem('healthchain_api_base');
location.reload();
```

## Troubleshooting

- Camera/API fails on phone: ensure both tunnel URLs are `https://`.
- CORS error: restart backend after code updates so ngrok origins are allowed.
- Tunnel URL changed: update the `apiBase` query param with the new backend URL.
- Mobile and laptop must both have internet access; same Wi-Fi is not required with ngrok.
