import { createValidationPipe } from './common/validation';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: (
      process.env.CORS_ORIGINS || 'http://localhost:8081,http://127.0.0.1:8081'
    ).split(','),
  });

  app.useGlobalPipes(createValidationPipe());

  const config = new DocumentBuilder()
    .setTitle('Plataforma de Cursos API')
    .setDescription(
      [
        'API da plataforma de cursos com autenticação JWT.',
        '**Como acessar:** execute POST /auth/login e cole somente o access_token no botão Authorize. Para trocar de conta, remova o token anterior em Authorize e informe o novo.',
        '**ADMIN:** pode consultar todos os recursos e criar, editar e excluir registros.',
        '**USER:** pode consultar cursos e usar /learning para matricular-se, concluir aulas e emitir certificados próprios após concluir o curso. CRUDs de gestão e consultas de usuários continuam exclusivos de ADMIN (403).',
        'GET /auth/me permite conferir a conta e o perfil do token autorizado. O perfil é validado no banco a cada requisição.',
      ].join('\n\n'),
    )
    .setVersion('1.0')
    .addTag('users')
    .addTag('auth')
    .addBearerAuth(
      // Adiciona o campo de autenticação no Swagger
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        in: 'header',
      },
      'token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    customCss: `
      .swagger-ui .responses-table:not(.live-responses-table),
      .swagger-ui .responses-inner > div > h4:last-child {
        display: none;
      }
    `,
  });

  await app.listen(3000);
}
bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
