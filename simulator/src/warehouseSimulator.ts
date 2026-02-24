import mqtt from 'mqtt';

interface ColdRoomConfig {
  id: string;
  warehouseId: string;
  tempSetpoint: number;
  tempMin: number;
  tempMax: number;
  sensorCount: number;
}

interface ColdRoomState {
  temperatures: number[];
  humidity: number;
  doorOpen: boolean;
  doorOpenTime: number;
  compressorOn: boolean;
  compressorTimer: number;
  excursionActive: boolean;
  excursionTimer: number;
}

const COLD_ROOMS: ColdRoomConfig[] = [
  { id: 'CAM-001', warehouseId: 'WH-001', tempSetpoint: -20, tempMin: -22, tempMax: -18, sensorCount: 6 },
  { id: 'CAM-002', warehouseId: 'WH-001', tempSetpoint: 5, tempMin: 2, tempMax: 8, sensorCount: 4 },
  { id: 'CAM-003', warehouseId: 'WH-001', tempSetpoint: 5, tempMin: 2, tempMax: 8, sensorCount: 6 },
  { id: 'CAM-004', warehouseId: 'WH-002', tempSetpoint: -20, tempMin: -22, tempMax: -18, sensorCount: 6 },
  { id: 'CAM-005', warehouseId: 'WH-002', tempSetpoint: 12, tempMin: 10, tempMax: 15, sensorCount: 4 },
  { id: 'CAM-006', warehouseId: 'WH-002', tempSetpoint: 5, tempMin: 2, tempMax: 8, sensorCount: 4 },
];

function noise(range: number): number {
  return (Math.random() - 0.5) * range * 2;
}

export class WarehouseSimulator {
  private states: Map<string, ColdRoomState> = new Map();
  private intervalId?: ReturnType<typeof setInterval>;

  constructor(private mqttClient: mqtt.MqttClient) {
    COLD_ROOMS.forEach(room => {
      this.states.set(room.id, {
        temperatures: Array.from({ length: room.sensorCount }, (_, i) =>
          room.tempSetpoint + noise(0.5) + (i % 2 === 0 ? 0.2 : -0.2)
        ),
        humidity: 60 + Math.random() * 25,
        doorOpen: false,
        doorOpenTime: 0,
        compressorOn: true,
        compressorTimer: Math.random() * 900, // Start at random point in cycle
        excursionActive: false,
        excursionTimer: 0,
      });
    });
  }

  start(intervalMs = 10000) {
    this.intervalId = setInterval(() => this.tick(intervalMs / 1000), intervalMs);
    console.log(`Warehouse simulator started for ${COLD_ROOMS.length} cold rooms`);
  }

  stop() {
    if (this.intervalId) clearInterval(this.intervalId);
  }

  private tick(deltaSeconds: number) {
    COLD_ROOMS.forEach(room => {
      const state = this.states.get(room.id)!;

      // Compressor cycle: on 15min (900s), off 5min (300s)
      state.compressorTimer += deltaSeconds;
      if (state.compressorOn && state.compressorTimer >= 900) {
        state.compressorOn = false;
        state.compressorTimer = 0;
        console.log(`[${room.id}] Compressor OFF`);
      } else if (!state.compressorOn && state.compressorTimer >= 300) {
        state.compressorOn = true;
        state.compressorTimer = 0;
        console.log(`[${room.id}] Compressor ON`);
      }

      // Random door openings (avg every 2 hours, 2-5 min duration)
      if (!state.doorOpen && Math.random() < deltaSeconds / 7200) {
        state.doorOpen = true;
        state.doorOpenTime = 0;
        console.log(`[${room.id}] Door OPENED`);
      }
      if (state.doorOpen) {
        state.doorOpenTime += deltaSeconds;
        if (state.doorOpenTime >= 120 + Math.random() * 180) {
          state.doorOpen = false;
          console.log(`[${room.id}] Door CLOSED after ${Math.round(state.doorOpenTime)}s`);
        }
      }

      // Random excursion simulation (avg every 8 hours)
      if (!state.excursionActive && Math.random() < deltaSeconds / 28800) {
        state.excursionActive = true;
        state.excursionTimer = 0;
        console.warn(`[${room.id}] EXCURSION started (simulated compressor fault)`);
      }
      if (state.excursionActive) {
        state.excursionTimer += deltaSeconds;
        if (state.excursionTimer >= 1200 + Math.random() * 1200) {
          state.excursionActive = false;
          state.excursionTimer = 0;
          console.log(`[${room.id}] Excursion ended, temperature recovering`);
        }
      }

      // Update each sensor temperature
      state.temperatures = state.temperatures.map((temp, sensorIdx) => {
        const spatialOffset = (sensorIdx % 2 === 0 ? 0.3 : -0.3) + (sensorIdx < 2 ? 0.5 : 0); // near door = warmer

        let target = room.tempSetpoint + spatialOffset;

        // Effects
        if (state.doorOpen) {
          const doorEffect = sensorIdx < 2 ? 4.0 : 1.5; // sensors near door heat up more
          target = room.tempSetpoint + doorEffect + spatialOffset;
        }
        if (!state.compressorOn) {
          target += 0.8; // slight rise when compressor off
        }
        if (state.excursionActive) {
          const riseRate = 3 + state.excursionTimer / 600; // progressive rise
          target = room.tempSetpoint + riseRate + spatialOffset;
        }

        // Compressor oscillation ±0.5°C
        const compOsc = state.compressorOn
          ? -0.3 * Math.sin(state.compressorTimer / 900 * Math.PI)
          : 0.4 * (state.compressorTimer / 300);

        // Slow thermal inertia + random noise
        const newTemp = temp * 0.92 + target * 0.08 + compOsc * 0.15 + noise(0.1);
        return parseFloat(newTemp.toFixed(3));
      });

      // Publish each sensor reading
      state.temperatures.forEach((temp, sensorIndex) => {
        this.mqttClient.publish(
          `almacen/${room.warehouseId}/camara/${room.id}/temperatura`,
          JSON.stringify({
            temperature: temp,
            humidity: parseFloat((state.humidity + noise(2)).toFixed(1)),
            door_open: state.doorOpen,
            door_open_duration: state.doorOpen ? Math.round(state.doorOpenTime) : 0,
            compressor_on: state.compressorOn,
            sensor_index: sensorIndex,
            timestamp: new Date().toISOString(),
          })
        );
      });
    });
  }
}
