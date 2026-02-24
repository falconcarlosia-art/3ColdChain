import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useStore } from '../store';
import toast from 'react-hot-toast';

export function useWebSocket() {
  const socketRef = useRef<Socket | null>(null);
  const token = useStore((s) => s.token);
  const { updateLiveGPS, updateLiveTemp, updateLiveColdRoom, addAlert } = useStore();

  useEffect(() => {
    if (!token) return;

    socketRef.current = io('/', {
      auth: { token },
      transports: ['websocket'],
      reconnectionAttempts: 5,
    });

    const socket = socketRef.current;

    socket.on('connect', () => console.log('WebSocket connected'));
    socket.on('disconnect', (reason) => console.log('WebSocket disconnected:', reason));
    socket.on('connect_error', (err) => console.error('WebSocket error:', err.message));

    socket.on('gps_update', (data: {
      unitId: string; latitude: number; longitude: number;
      speed: number; timestamp: string;
    }) => {
      updateLiveGPS(data.unitId, {
        lat: data.latitude,
        lng: data.longitude,
        speed: data.speed,
        timestamp: data.timestamp,
      });
    });

    socket.on('temperature_update', (data: {
      unitId: string; temperature: number; humidity: number;
      door_open: boolean; battery_level: number; timestamp: string;
    }) => {
      updateLiveTemp(data.unitId, {
        temperature: data.temperature,
        humidity: data.humidity,
        door_open: data.door_open,
        battery_level: data.battery_level,
        timestamp: data.timestamp,
      });
    });

    socket.on('cold_room_update', (data: {
      roomId: string; temperature: number; humidity: number;
      door_open: boolean; compressor_on: boolean;
      sensor_index: number; timestamp: string;
    }) => {
      updateLiveColdRoom(data.roomId, data);
    });

    socket.on('new_alert', (alert: any) => {
      addAlert(alert);
      if (alert.severity === 'critical') {
        toast.error(`ALERTA CRITICA: ${alert.title}`, { duration: 8000 });
        // Play alert sound using Web Audio API
        try {
          const ctx = new AudioContext();
          const createBeep = (freq: number, start: number, duration: number) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = freq;
            gain.gain.setValueAtTime(0.3, ctx.currentTime + start);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
            osc.start(ctx.currentTime + start);
            osc.stop(ctx.currentTime + start + duration);
          };
          createBeep(880, 0, 0.2);
          createBeep(660, 0.25, 0.2);
          createBeep(880, 0.5, 0.3);
        } catch {
          // AudioContext not available
        }
      } else if (alert.severity === 'warning') {
        toast(`Advertencia: ${alert.title}`, { icon: '⚠️', duration: 5000 });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [token]);

  return socketRef.current;
}
