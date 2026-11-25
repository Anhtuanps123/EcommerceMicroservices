import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import {
  BadRequestException,
  Controller,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import {
  allowedImageTypes,
  maxImageCount,
  maxImageSize,
  uploadDirectory,
} from './media.constants.js';

const extensionByType: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

@Controller('media')
export class MediaController {
  @Post('images')
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FilesInterceptor('files', maxImageCount, {
      storage: diskStorage({
        destination: uploadDirectory(),
        filename: (_req, file, callback) =>
          callback(
            null,
            `${randomUUID()}${extensionByType[file.mimetype] ?? extname(file.originalname).toLowerCase()}`,
          ),
      }),
      limits: { fileSize: maxImageSize, files: maxImageCount },
      fileFilter: (_req, file, callback) =>
        allowedImageTypes.has(file.mimetype)
          ? callback(null, true)
          : callback(
              new BadRequestException('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP'),
              false,
            ),
    }),
  )
  upload(
    @UploadedFiles() files: Array<{ filename: string }> | undefined,
    @Req() req: { protocol: string; get(name: string): string | undefined },
  ) {
    if (!files?.length) throw new BadRequestException('Chọn ít nhất 1 ảnh');
    const configuredBase = process.env.PUBLIC_API_URL?.replace(/\/$/, '');
    const base = configuredBase ?? `${req.protocol}://${req.get('host')}`;
    return { urls: files.map((file) => `${base}/uploads/${file.filename}`) };
  }
}
