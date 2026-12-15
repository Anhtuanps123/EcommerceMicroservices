import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { readFile, unlink } from 'node:fs/promises';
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
  // Mọi user đăng nhập (ảnh sản phẩm, chat, đánh giá); Gateway giới hạn MEDIA_UPLOAD_RATE_LIMIT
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
  async upload(
    @UploadedFiles() files: Array<{ filename: string; path: string; mimetype: string }> | undefined,
    @Req() req: { protocol: string; get(name: string): string | undefined },
  ) {
    if (!files?.length) throw new BadRequestException('Chọn ít nhất 1 ảnh');
    try {
      for (const file of files) {
        const bytes = (await readFile(file.path)).subarray(0, 12);
        const valid = file.mimetype === 'image/jpeg' ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
          : file.mimetype === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
          : file.mimetype === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
        if (!valid) throw new BadRequestException('Nội dung ảnh không khớp định dạng JPG, PNG hoặc WebP');
      }
    } catch (error) {
      await Promise.allSettled(files.map((file) => unlink(file.path)));
      throw error;
    }
    const configuredBase = process.env.PUBLIC_API_URL?.replace(/\/$/, '');
    const base = configuredBase ?? `${req.protocol}://${req.get('host')}`;
    return { urls: files.map((file) => `${base}/uploads/${file.filename}`) };
  }
}
