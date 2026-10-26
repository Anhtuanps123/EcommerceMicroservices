import { Logger } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

// 1 dòng log / request khi response xong: method path status thời gian ip user requestId
// x-request-id luôn tạo mới (không tin client), trả về client + forward xuống service để trace
// Không log query string (có thể chứa code/token OAuth)
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = performance.now();
  const requestId = randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('x-request-id', requestId);

  res.on('finish', () => {
    const message = `${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Math.round(performance.now() - start)}ms ip=${req.ip} user=${res.locals.userId ?? '-'} rid=${requestId}`;
    if (res.statusCode >= 500) logger.error(message);
    else if (res.statusCode >= 400) logger.warn(message);
    else logger.log(message);
  });
  next();
}
