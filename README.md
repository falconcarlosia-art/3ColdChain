# ColdChain Monitor - Plataforma IIoT para Cadena de Frio

Plataforma web IIoT completa para monitoreo de cadena de frio en logistica de alimentos.

## Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React/TS)                  │
│    Leaflet Maps + Recharts + Socket.io + Tailwind CSS   │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP REST + WebSocket
┌────────────────────────▼────────────────────────────────┐
│                   Backend (Express/TS)                  │
│         REST API + Socket.io + MQTT Subscriber          │
└──────┬─────────────────────┬───────────────────────────┘
       │ PostgreSQL           │ MQTT
┌──────▼──────────┐  ┌───────▼──────────────────────────┐
│ TimescaleDB     │  │     Mosquitto MQTT Broker         │
│ (series tiempo) │  │  (IoT device communication)       │
└─────────────────┘  └───────▲──────────────────────────┘
                             │ MQTT Publish
                    ┌────────┴────────────────────────────┐
                    │     Simulador IoT (Node.js/TS)      │
                    │  5 camiones + 6 camaras frigorificas │
                    └─────────────────────────────────────┘
```

## Modulos

| Modulo | Descripcion |
|--------|-------------|
| **Mapa en Vivo** | Rastreo GPS en tiempo real, geofencing, estado de temperatura por color |
| **Almacenes** | Dashboard de camaras frigorificas, heatmap de sensores, historial |
| **Cadena de Frio** | Registro de excursiones, acciones correctivas, rangos por producto |
| **Alertas** | Sistema multinivel (Operador→Supervisor→Gerente), escalamiento automatico |
| **Cumplimiento HACCP** | Checklist digital PCC, trazabilidad, exportacion PDF/CSV |
| **Reportes** | KPIs, graficas de cumplimiento, score por unidad/conductor |

## Inicio Rapido

### Con Docker (recomendado)

```bash
# Clonar y levantar todo
docker-compose up -d

# Ver logs
docker-compose logs -f

# Acceder
# Frontend:  http://localhost:3000
# Backend:   http://localhost:3001
# MQTT:      mqtt://localhost:1883
```

### Credenciales de Demo

| Usuario | Email | Contrasena | Acceso |
|---------|-------|-----------|--------|
| Admin | admin@coldchain.com | coldchain2024 | Todo |
| Calidad | calidad@coldchain.com | coldchain2024 | Dashboards, reportes |
| Almacen | almacen1@coldchain.com | coldchain2024 | Su almacen |
| Conductor | conductor1@coldchain.com | coldchain2024 | Su unidad |

### Desarrollo Local

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Simulador:**
```bash
cd simulator
npm install
npm run dev
```

**Base de datos:**
```bash
docker-compose up postgres mosquitto -d
```

## Topicos MQTT

| Topico | Descripcion | Frecuencia |
|--------|-------------|------------|
| `transporte/{id}/gps` | Coordenadas GPS + velocidad | 30s |
| `transporte/{id}/temperatura` | Temp, humedad, puerta, bateria | 30s |
| `almacen/{id}/camara/{id}/temperatura` | Lecturas por sensor | 10s |

## Variables de Entorno

Ver `.env.example` para configuracion completa.

## Tecnologias

- **Frontend**: React 18, TypeScript, Tailwind CSS, Leaflet.js, Recharts, Socket.io-client, Zustand
- **Backend**: Node.js, Express, TypeScript, MQTT.js, Socket.io, pg
- **Base de datos**: PostgreSQL 15 + TimescaleDB (series de tiempo, vistas materializadas)
- **IoT**: Eclipse Mosquitto MQTT Broker v2
- **Infra**: Docker Compose, Nginx

## Estructura del Proyecto

```
3ColdChain/
├── docker-compose.yml
├── .env.example
├── frontend/          # React + TypeScript + Vite
│   ├── src/
│   │   ├── pages/     # MapPage, WarehousePage, AlertsPage, ...
│   │   ├── components/ # Layout, Map, Charts...
│   │   ├── store/     # Zustand global state
│   │   ├── hooks/     # useWebSocket
│   │   ├── services/  # API client (axios)
│   │   └── types/     # TypeScript interfaces
├── backend/           # Express + TypeScript
│   └── src/
│       ├── routes/    # auth, units, warehouses, alerts, ...
│       ├── services/  # mqttService, alertService, wsService
│       ├── middleware/ # JWT auth
│       └── models/    # PostgreSQL pool
├── simulator/         # Simulador IoT Node.js
│   └── src/
│       ├── truckSimulator.ts   # 5 camiones en rutas BA
│       ├── warehouseSimulator.ts # 6 camaras frigorificas
│       └── routes.ts           # Coordenadas reales Buenos Aires
├── db/
│   └── init/          # Schema SQL + datos de demo
└── mosquitto/
    └── config/        # Configuracion MQTT broker
```
