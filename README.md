# ENTERPRISE_AI_CHATBOT

## Requirements

- Node.js LTS with support for `--env-file` (Node.js 20.6 or newer)
- npm

## Install

```powershell
npm install
Copy-Item .env.example .env
```

Keep secret values empty until you configure them locally. Never commit `.env`.

## Run

```powershell
npm start
```

The server listens on `127.0.0.1:8000` by default. Configure `HOST` and `PORT`
in `.env` to change the bind address and port.

## Check

```powershell
npm run check
npm test
```

The health endpoint is available at `http://127.0.0.1:8000/health` and returns
`{"status":"ok"}`.
