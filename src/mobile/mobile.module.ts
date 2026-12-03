import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../prisma/prisma.module';
import { MobileController } from './mobile.controller';
import { RegistrationController } from './registration.controller';
import { StoreWebhookController } from './store-webhook.controller';
import { AccessService } from './access.service';
import { WelcomeWorker } from './welcome.worker';

@Global()
@Module({
  imports: [
    PrismaModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: '1h' },
    }),
  ],
  controllers: [
    MobileController,
    RegistrationController,
    StoreWebhookController,
  ],
  providers: [AccessService, WelcomeWorker],
  exports: [AccessService],
})
export class MobileModule {}
