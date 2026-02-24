import mqtt from 'mqtt';
import dotenv from 'dotenv';
import { TruckSimulator } from './truckSimulator';
import { WarehouseSimulator } from './warehouseSimulator';
import { TRUCK_ROUTES } from './routes';

dotenv.config();

const MQTT_BROKER = process.env.MQTT_BROKER || 'mqtt://localhost:1883';
const SIMULATION_SPEED = parseFloat(process.env.SIMULATION_SPEED || '1');

console.log('\n🚛 ColdChain IoT Simulator Starting...');
console.log(`   MQTT Broker: ${MQTT_BROKER}`);
console.log(`   Simulation Speed: ${SIMULATION_SPEED}x`);
console.log(`   Trucks: ${TRUCK_ROUTES.length}`);
console.log(`   Cold Rooms: 6\n`);

const client = mqtt.connect(MQTT_BROKER, {
  clientId: `coldchain-simulator-${Date.now()}`,
  clean: true,
  reconnectPeriod: 5000,
  connectTimeout: 30000,
});

let truckSimulators: TruckSimulator[] = [];
let warehouseSim: WarehouseSimulator | null = null;

client.on('connect', () => {
  console.log('✅ Connected to MQTT broker\n');

  // GPS updates every 30s (real-time), faster in simulation
  const gpsInterval = Math.round(30000 / SIMULATION_SPEED);
  // Warehouse readings every 10s (real-time)
  const warehouseInterval = Math.round(10000 / SIMULATION_SPEED);

  truckSimulators = TRUCK_ROUTES.map(route => {
    const sim = new TruckSimulator(route, client);
    sim.start(gpsInterval);
    return sim;
  });

  warehouseSim = new WarehouseSimulator(client);
  warehouseSim.start(warehouseInterval);

  console.log(`\n✅ All simulators running`);
  console.log(`   GPS interval: ${gpsInterval}ms`);
  console.log(`   Warehouse interval: ${warehouseInterval}ms\n`);
});

client.on('error', (err) => {
  console.error('MQTT error:', err.message);
});

client.on('offline', () => {
  console.log('MQTT offline, reconnecting...');
});

client.on('reconnect', () => {
  console.log('MQTT reconnecting...');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down simulators...');
  truckSimulators.forEach(s => s.stop());
  warehouseSim?.stop();
  client.end();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nSIGTERM received, shutting down...');
  truckSimulators.forEach(s => s.stop());
  warehouseSim?.stop();
  client.end();
  process.exit(0);
});
