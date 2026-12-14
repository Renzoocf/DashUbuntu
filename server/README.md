# homelabr · Servidor Unificado (Dashboard + API Real + Gemini)

Este servidor sirve tanto la interfaz compilada (`dist/`) como la API real de métricas, servicios, archivos y agente Gemini en el **mismo puerto (`8080`)**, evitando problemas de CORS en iPhone y PC.

## Instalación en Ubuntu (`rennzo@homelabr`)

```bash
cd ~/DashUbuntu
git pull
npm install
npm run build

cd server
npm install
cp .env.example .env
nano .env # Agrega tu GEMINI_API_KEY
```

## Arrancar automáticamente al encender tu servidor (`systemd`)

Crea o actualiza `/etc/systemd/system/dashubuntu.service`:

```ini
[Unit]
Description=DashUbuntu Control Center & Gemini Agent
After=network-online.target tailscaled.service
Wants=network-online.target

[Service]
Type=simple
User=rennzo
WorkingDirectory=/home/rennzo/DashUbuntu/server
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Actívalo para que prenda siempre al encender tu Ubuntu:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now dashubuntu.service
```

Abre en tu navegador o iPhone 13 (con Tailscale encendido):
`http://100.120.33.124:8080`
