import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { type OnGatewayConnection, type OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { JwtPayload } from '@ecommerce/shared';

// Socket.IO: browser kết nối qua Gateway (CORS ở Gateway); client gửi token qua `auth.token` hoặc header Authorization, mỗi user join room `user:{id}`
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);
  @WebSocketServer() private readonly server: Server;

  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  // Verify JWT trước khi connect, sai → client nhận connect_error "Unauthorized"
  afterInit(server: Server) {
    server.use(async (socket, next) => {
      const token = socket.handshake.auth?.token ?? socket.handshake.headers.authorization?.replace(/^Bearer /, '');
      try {
        const payload = await this.jwt.verifyAsync<JwtPayload>(token);
        const response = await fetch(`${this.config.getOrThrow('AUTH_SERVICE_URL')}/auth/internal/session/${payload.sub}`, {
          headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
        });
        const session = response.ok ? ((await response.json()) as { sessionVersion: number; role: string } | null) : null;
        if (!session || session.sessionVersion !== payload.sessionVersion || session.role !== payload.role) throw new Error('Revoked token');
        socket.data.user = payload;
        next();
      } catch {
        next(new Error('Unauthorized'));
      }
    });
  }

  handleConnection(socket: Socket) {
    const user: JwtPayload = socket.data.user;
    void socket.join(`user:${user.sub}`);
    this.logger.log(`${user.email} connected`);
  }

  notify(userIds: string[], event: string, payload: object) {
    this.server.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
  }
}
