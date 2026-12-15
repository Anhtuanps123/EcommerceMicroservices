import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { EventsModule } from './events/events.module.js';
import { OrderModule } from './order/order.module.js';
import { VoucherModule } from './voucher/voucher.module.js';
import { ReviewModule } from './review/review.module.js';
import { ReturnModule } from './return/return.module.js';
import { PaymentModule } from './payment/payment.module.js';
import { RecommendationModule } from './recommendation/recommendation.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProductModule } from './product/product.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProductModule,
    EventsModule,
    CartModule,
    RecommendationModule,
    OrderModule,
    VoucherModule,
    ReviewModule,
    ReturnModule,
    PaymentModule,
    // Observe (observe.nestjs.com): chỉ bật khi có OBSERVE_APP_KEY + OBSERVE_APP_SECRET
    ...(process.env.OBSERVE_APP_KEY && process.env.OBSERVE_APP_SECRET
      ? [
          ObserveModule.forRoot({
            appKey: process.env.OBSERVE_APP_KEY,
            appSecret: process.env.OBSERVE_APP_SECRET,
            serviceId: 'order-service',
          }),
        ]
      : []),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
