import mqtt from 'mqtt';
import type { TruckRoute } from './routes';

interface TruckState {
  currentWaypointIdx: number;
  progress: number;
  temperature: number;
  humidity: number;
  doorOpen: boolean;
  doorOpenTime: number;
  batteryLevel: number;
  isAtStop: boolean;
  stopTimeRemaining: number;
  excursionActive: boolean;
  excursionTimer: number;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function noise(range: number): number {
  return (Math.random() - 0.5) * range * 2;
}

export class TruckSimulator {
  private state: TruckState;
  private intervalId?: ReturnType<typeof setInterval>;

  constructor(private route: TruckRoute, private mqttClient: mqtt.MqttClient) {
    // Start trucks at different points in their routes
    const startIdx = Math.floor(Math.random() * route.waypoints.length);
    this.state = {
      currentWaypointIdx: startIdx,
      progress: Math.random(),
      temperature: route.tempSetpoint + noise(0.5),
      humidity: 65 + Math.random() * 20,
      doorOpen: false,
      doorOpenTime: 0,
      batteryLevel: 75 + Math.random() * 25,
      isAtStop: Math.random() < 0.3,
      stopTimeRemaining: Math.random() * route.waypoints[startIdx].stopDuration,
      excursionActive: false,
      excursionTimer: 0,
    };
  }

  start(intervalMs = 5000) {
    this.intervalId = setInterval(() => this.tick(intervalMs / 1000), intervalMs);
    console.log(`[${this.route.id}] Simulator started - ${this.route.name}`);
  }

  stop() {
    if (this.intervalId) clearInterval(this.intervalId);
  }

  private tick(deltaSeconds: number) {
    const s = this.state;

    if (s.isAtStop) {
      s.stopTimeRemaining -= deltaSeconds;

      // Simulate door opening at delivery stops
      if (s.stopTimeRemaining > 60 && !s.doorOpen && Math.random() < 0.2 * deltaSeconds / 30) {
        s.doorOpen = true;
        s.doorOpenTime = 0;
      }

      if (s.doorOpen) {
        s.doorOpenTime += deltaSeconds;
        // Temperature rises ~2°C when door is open for 5 minutes
        s.temperature += 0.4 / 300 * deltaSeconds * (0.5 + Math.random());

        if (s.doorOpenTime > 90 + Math.random() * 210) {
          s.doorOpen = false;
        }
      } else {
        // Compressor pulls temperature back toward setpoint
        s.temperature = lerp(s.temperature, this.route.tempSetpoint, 0.03 * deltaSeconds);
      }

      if (s.stopTimeRemaining <= 0) {
        s.isAtStop = false;
        const nextIdx = (s.currentWaypointIdx + 1) % this.route.waypoints.length;
        s.currentWaypointIdx = nextIdx;
        s.progress = 0;
        if (nextIdx === 0) {
          console.log(`[${this.route.id}] Route completed, restarting`);
        }
      }
    } else {
      // Moving: update position
      const speedKmh = 60 + Math.random() * 40;
      const distKm = speedKmh * deltaSeconds / 3600;

      const prevIdx = s.currentWaypointIdx === 0
        ? this.route.waypoints.length - 1
        : s.currentWaypointIdx - 1;
      const fromWp = this.route.waypoints[prevIdx];
      const toWp = this.route.waypoints[s.currentWaypointIdx];

      const latDiff = (toWp.lat - fromWp.lat) * 111;
      const lngDiff = (toWp.lng - fromWp.lng) * 111 * Math.cos(fromWp.lat * Math.PI / 180);
      const totalDistKm = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff);

      s.progress += distKm / Math.max(totalDistKm, 0.1);

      // Normal temperature oscillation while moving
      s.temperature = this.route.tempSetpoint + noise(0.3);

      if (s.progress >= 1) {
        s.progress = 0;
        s.isAtStop = true;
        s.stopTimeRemaining = toWp.stopDuration + Math.random() * 300;
        console.log(`[${this.route.id}] Arrived at ${toWp.name}`);
      }
    }

    // Random excursion (avg every ~4 hours)
    if (!s.excursionActive && Math.random() < deltaSeconds / 14400) {
      s.excursionActive = true;
      s.excursionTimer = 0;
      console.warn(`[${this.route.id}] EXCURSION started!`);
    }

    if (s.excursionActive) {
      s.excursionTimer += deltaSeconds;
      s.temperature += 0.5 * deltaSeconds / 60; // rises ~0.5°C/min
      if (s.excursionTimer > 600 + Math.random() * 900) {
        s.excursionActive = false;
        s.temperature = this.route.tempSetpoint;
        console.log(`[${this.route.id}] Excursion ended`);
      }
    }

    // Battery drain
    s.batteryLevel = Math.max(5, s.batteryLevel - 0.0005 * deltaSeconds);

    // Calculate current position
    const prevIdx = s.currentWaypointIdx === 0
      ? this.route.waypoints.length - 1
      : s.currentWaypointIdx - 1;
    const fromWp = this.route.waypoints[prevIdx];
    const toWp = this.route.waypoints[s.currentWaypointIdx];
    const t = s.isAtStop ? 0 : Math.min(s.progress, 1);

    const lat = lerp(fromWp.lat, toWp.lat, t) + noise(0.0001);
    const lng = lerp(fromWp.lng, toWp.lng, t) + noise(0.0001);
    const speed = s.isAtStop ? 0 : 60 + Math.random() * 40;

    // Publish GPS
    this.mqttClient.publish(`transporte/${this.route.id}/gps`, JSON.stringify({
      latitude: parseFloat(lat.toFixed(6)),
      longitude: parseFloat(lng.toFixed(6)),
      speed: parseFloat(speed.toFixed(1)),
      heading: Math.random() * 360,
      timestamp: new Date().toISOString(),
    }));

    // Publish temperature
    this.mqttClient.publish(`transporte/${this.route.id}/temperatura`, JSON.stringify({
      temperature: parseFloat(s.temperature.toFixed(2)),
      humidity: parseFloat((s.humidity + noise(2)).toFixed(1)),
      door_open: s.doorOpen,
      door_open_duration: s.doorOpen ? Math.round(s.doorOpenTime) : 0,
      battery_level: parseFloat(s.batteryLevel.toFixed(1)),
      timestamp: new Date().toISOString(),
    }));
  }
}
