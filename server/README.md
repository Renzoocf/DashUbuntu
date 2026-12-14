# homelabr · Agente Backend con Gemini

Este servicio ligero corre directamente en tu **Ubuntu Server (`homelabr`)** y le da acceso a Gemini mediante **Function Calling** para inspeccionar logs, leer/editar archivos y ejecutar comandos cuando tú se lo pidas desde el Dashboard.

## Instalación en Ubuntu 26.10

```bash
cd server
npm install
cp .env.example .env
nano .env # Agrega tu GEMINI_API_KEY y verifica HOST=100.84.12.9
npm start
```

## Conectar con el Dashboard

1. Abre la pestaña **Gemini** en el dashboard.
2. Haz clic en el ícono de engranaje (`Configurar endpoint de backend`).
3. Ingresa la URL de tu servidor en Tailscale: `http://100.84.12.9:4500`.
4. ¡Listo! Si activas **Pedir confirmación**, el dashboard te mostrará cada comando antes de ejecutarlo. Si activas **Modo Autónomo**, lo ejecutará de inmediato.

## Ejecutar como servicio `systemd` (siempre activo)

Crea `/etc/systemd/system/homelabr-gemini.service`:

```ini
[Unit]
Description=homelabr Gemini Control Agent
After=network-online.target tailscaled.service

[Service]
Type=simple
User=tu_usuario
WorkingDirectory=/srv/homelabr/dashboard/server
ExecStart=/usr/bin/node index.js
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Luego habilítalo:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now homelabr-gemini.service
```
