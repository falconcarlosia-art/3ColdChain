import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { config } from './config';
import { wsService } from './services/websocketService';
import { mqttService } from './services/mqttService';
import authRouter from './routes/auth';
import unitsRouter from './routes/units';
import warehousesRouter from './routes/warehouses';
import alertsRouter from './routes/alerts';
import excursionsRouter from './routes/excursions';
import reportsRouter from './routes/reports';

const app = express();
const server = createServer(app);

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
app.use(compression());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/health', (_, res) => res.json({
  status: 'ok',
  timestamp: new Date(),
  uptime: process.uptime(),
}));

// API Routes
app.use('/api/auth', authRouter);
app.use('/api/units', unitsRouter);
app.use('/api/warehouses', warehousesRouter);
app.use('/api/alerts', alertsRouter);
app.use('/api/excursions', excursionsRouter);
app.use('/api/reports', reportsRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize WebSocket
wsService.init(server);

// Start server
server.listen(config.port, () => {
  console.log(`\n🚀 ColdChain Backend running on port ${config.port}`);
  console.log(`   Environment: ${config.nodeEnv}`);
  console.log(`   Database: ${config.db.host}:${config.db.port}/${config.db.database}`);
  console.log(`   MQTT Broker: ${config.mqtt.broker}\n`);

  // Connect to MQTT after startup
  setTimeout(() => {
    try {
      mqttService.connect();
    } catch (err) {
      console.error('Failed to connect to MQTT:', err);
    }
  }, 3000);
});

export default app;
