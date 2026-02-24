import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config';

class WebSocketService {
  private io!: SocketIOServer;

  init(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: { origin: '*', methods: ['GET', 'POST'] },
    });

    this.io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      if (!token) return next(new Error('Authentication required'));
      try {
        jwt.verify(token, config.jwt.secret);
        next();
      } catch {
        next(new Error('Invalid token'));
      }
    });

    this.io.on('connection', (socket) => {
      console.log('WebSocket client connected:', socket.id);
      socket.on('disconnect', () => console.log('Client disconnected:', socket.id));
      socket.on('subscribe_unit', (unitId: string) => socket.join(`unit:${unitId}`));
      socket.on('subscribe_warehouse', (id: string) => socket.join(`warehouse:${id}`));
    });

    console.log('WebSocket service initialized');
  }

  emit(event: string, data: unknown) {
    if (this.io) this.io.emit(event, data);
  }

  emitToRoom(room: string, event: string, data: unknown) {
    if (this.io) this.io.to(room).emit(event, data);
  }
}

export const wsService = new WebSocketService();
