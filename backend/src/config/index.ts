import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3001'),
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'coldchain',
    user: process.env.DB_USER || 'coldchain',
    password: process.env.DB_PASSWORD || 'coldchain_secret',
  },
  mqtt: {
    broker: process.env.MQTT_BROKER || 'mqtt://localhost:1883',
    clientId: 'coldchain-backend',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'coldchain_jwt_secret_2024',
    expiresIn: '24h',
  },
};
