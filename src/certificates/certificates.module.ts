import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CertificateController } from './certificates.controller';
import { CertificateService } from './certificates.service';

@Module({
  imports: [PrismaModule],
  controllers: [CertificateController],
  providers: [CertificateService],
})
export class CertificateModule {}
