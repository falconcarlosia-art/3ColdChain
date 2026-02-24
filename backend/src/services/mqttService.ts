import mqtt from 'mqtt';
import { config } from '../config';
import { query } from '../models/db';
import { alertService } from './alertService';
import { wsService } from './websocketService';

interface GPSPayload {
  latitude: number;
  longitude: number;
  speed: number;
  heading?: number;
}

interface TransportTempPayload {
  temperature: number;
  humidity: number;
  door_open: boolean;
  battery_level: number;
}

interface ColdRoomPayload {
  temperature: number;
  humidity: number;
  door_open: boolean;
  door_open_duration: number;
  compressor_on: boolean;
  sensor_index: number;
}

class MQTTService {
  private client!: mqtt.MqttClient;

  connect() {
    this.client = mqtt.connect(config.mqtt.broker, {
      clientId: config.mqtt.clientId,
      clean: true,
      reconnectPeriod: 5000,
    });

    this.client.on('connect', () => {
      console.log('MQTT connected to broker:', config.mqtt.broker);
      this.subscribeToTopics();
    });

    this.client.on('message', (topic, payload) => {
      this.handleMessage(topic, payload.toString()).catch(err =>
        console.error('Error handling MQTT message:', topic, err)
      );
    });

    this.client.on('error', (err) => console.error('MQTT error:', err.message));
    this.client.on('offline', () => console.log('MQTT offline, reconnecting...'));
  }

  private subscribeToTopics() {
    const topics = [
      'transporte/+/gps',
      'transporte/+/temperatura',
      'almacen/+/camara/+/temperatura',
    ];
    topics.forEach(t => this.client.subscribe(t, (err) => {
      if (err) console.error('Subscribe error:', t, err);
    }));
    console.log('Subscribed to MQTT topics');
  }

  private async handleMessage(topic: string, payload: string) {
    const data = JSON.parse(payload);
    const parts = topic.split('/');

    if (parts[0] === 'transporte') {
      const unitId = parts[1];
      const msgType = parts[2];
      if (msgType === 'gps') await this.handleGPS(unitId, data as GPSPayload);
      else if (msgType === 'temperatura') await this.handleTransportTemp(unitId, data as TransportTempPayload);
    } else if (parts[0] === 'almacen') {
      const warehouseId = parts[1];
      const roomId = parts[3];
      await this.handleColdRoomTemp(warehouseId, roomId, data as ColdRoomPayload);
    }
  }

  private async handleGPS(unitId: string, data: GPSPayload) {
    await query(
      `INSERT INTO gps_readings (time, unit_id, latitude, longitude, speed, heading)
       VALUES (NOW(), $1, $2, $3, $4, $5)`,
      [unitId, data.latitude, data.longitude, data.speed, data.heading || 0]
    );
    wsService.emit('gps_update', { unitId, ...data, timestamp: new Date() });
  }

  private async handleTransportTemp(unitId: string, data: TransportTempPayload) {
    await query(
      `INSERT INTO transport_readings (time, unit_id, temperature, humidity, door_open, battery_level)
       VALUES (NOW(), $1, $2, $3, $4, $5)`,
      [unitId, data.temperature, data.humidity, data.door_open, data.battery_level]
    );

    const unit = await query('SELECT temp_min, temp_max, name FROM transport_units WHERE id = $1', [unitId]);
    if (unit.rows.length > 0) {
      const u = unit.rows[0];
      const tmin = parseFloat(u.temp_min);
      const tmax = parseFloat(u.temp_max);
      if (data.temperature < tmin || data.temperature > tmax) {
        await alertService.createAlert({
          type: 'temperature_excursion',
          severity: 'critical',
          sourceType: 'transport',
          sourceId: unitId,
          title: `Excursión de temperatura en ${unitId}`,
          description: `Temperatura ${data.temperature.toFixed(1)}°C fuera de rango [${tmin}°C, ${tmax}°C]`,
          value: data.temperature,
          threshold: data.temperature > tmax ? tmax : tmin,
        });
      }
      // Battery low alert
      if (data.battery_level < 20) {
        await alertService.createAlert({
          type: 'battery_low',
          severity: 'warning',
          sourceType: 'transport',
          sourceId: unitId,
          title: `Batería baja en ${unitId}`,
          description: `Nivel de batería: ${data.battery_level.toFixed(0)}%`,
          value: data.battery_level,
          threshold: 20,
        });
      }
    }

    wsService.emit('temperature_update', { unitId, ...data, timestamp: new Date() });
  }

  private async handleColdRoomTemp(warehouseId: string, roomId: string, data: ColdRoomPayload) {
    await query(
      `INSERT INTO cold_room_readings
       (time, room_id, temperature, humidity, door_open, door_open_duration, compressor_on, sensor_index)
       VALUES (NOW(), $1, $2, $3, $4, $5, $6, $7)`,
      [roomId, data.temperature, data.humidity, data.door_open,
       data.door_open_duration || 0, data.compressor_on, data.sensor_index || 0]
    );

    // Only check alerts for sensor_index 0 to avoid duplicate alerts
    if (data.sensor_index === 0) {
      const room = await query('SELECT temp_min, temp_max, name FROM cold_rooms WHERE id = $1', [roomId]);
      if (room.rows.length > 0) {
        const r = room.rows[0];
        const tmin = parseFloat(r.temp_min);
        const tmax = parseFloat(r.temp_max);
        if (data.temperature < tmin || data.temperature > tmax) {
          await alertService.createAlert({
            type: 'temperature_excursion',
            severity: 'critical',
            sourceType: 'cold_room',
            sourceId: roomId,
            title: `Excursión temperatura en ${r.name}`,
            description: `Temperatura ${data.temperature.toFixed(1)}°C fuera de rango [${tmin}°C, ${tmax}°C]`,
            value: data.temperature,
            threshold: data.temperature > tmax ? tmax : tmin,
          });
        }
        if (data.door_open && data.door_open_duration > 180) {
          await alertService.createAlert({
            type: 'door_open',
            severity: 'warning',
            sourceType: 'cold_room',
            sourceId: roomId,
            title: `Puerta abierta >3 min en ${r.name}`,
            description: `Puerta abierta por ${Math.round(data.door_open_duration / 60)} minutos`,
            value: data.door_open_duration,
            threshold: 180,
          });
        }
      }
    }

    wsService.emit('cold_room_update', { warehouseId, roomId, ...data, timestamp: new Date() });
  }

  publish(topic: string, payload: unknown) {
    this.client?.publish(topic, JSON.stringify(payload));
  }
}

export const mqttService = new MQTTService();
