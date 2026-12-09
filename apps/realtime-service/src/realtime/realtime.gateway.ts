import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { type OnGatewayConnection, type OnGatewayInit, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { callService, type JwtPayload } from '@ecommerce/shared';

// Socket.IO: browser kết nối qua Gateway (CORS ở Gateway); client gửi token qua `auth.token` hoặc header Authorization, mỗi user join room `user:{id}`
@WebSocketGateway()
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name);
  @WebSocketServer() private readonly server: Server;

  constructor(private readonly jwt: JwtService, private readonly config: ConfigService) {}

  // Verify JWT trước khi connect: token sai / thu hồi → connect_error "Unauthorized", Auth lỗi / treo → "Service unavailable" (client thử lại)
  afterInit(server: Server) {
    server.use(async (socket, next) => {
      const token = socket.handshake.auth?.token ?? socket.handshake.headers.authorization?.replace(/^Bearer /, '');
      const payload = await this.jwt.verifyAsync<JwtPayload>(token).catch(() => null);
      if (!payload) return next(new Error('Unauthorized'));
      const response = await callService(`${this.config.getOrThrow('AUTH_SERVICE_URL')}/auth/internal/session/${payload.sub}`, {
        service: 'auth', timeoutMs: 3_000, retries: 1, logger: this.logger,
        headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
      }).catch(() => null);
      const session = response?.ok ? await response.json().catch(() => undefined) as { sessionVersion: number; role: string } | null | undefined : undefined;
      if (session === undefined && response?.status !== 404) return next(new Error('Service unavailable'));
      if (!session || session.sessionVersion !== payload.sessionVersion || session.role !== payload.role) return next(new Error('Unauthorized'));
      socket.data.user = payload;
      socket.data.token = token;
      next();
    });
  }

  handleConnection(socket: Socket) {
    const user: JwtPayload = socket.data.user;
    void socket.join(`user:${user.sub}`);
    this.logger.log(`${user.email} connected`);
    const timer = setInterval(() => void this.revalidate(socket), 30_000);
    timer.unref();
    socket.once('disconnect', () => clearInterval(timer));
  }

  private async revalidate(socket: Socket) {
    if (!socket.connected) return;
    const payload = await this.jwt.verifyAsync<JwtPayload>(socket.data.token).catch(() => null);
    if (!payload) return void socket.disconnect(true);
    const response = await callService(`${this.config.getOrThrow('AUTH_SERVICE_URL')}/auth/internal/session/${payload.sub}`, {
      service: 'auth', timeoutMs: 3_000, retries: 1, logger: this.logger,
      headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
    }).catch(() => null);
    const session = response?.ok ? await response.json().catch(() => null) as { sessionVersion: number; role: string } | null : null;
    if (!session || session.sessionVersion !== payload.sessionVersion || session.role !== payload.role) socket.disconnect(true);
  }

  notify(userIds: string[], event: string, payload: object) {
    this.server.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
  }
}
