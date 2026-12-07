import { INestApplication, ValidationPipe } from '@nestjs/common';

// Configuração comum ao servidor e aos testes de ponta a ponta.
export function configureApp(app: INestApplication) {
  app.useGlobalPipes(
    // transform: o corpo vira a classe do DTO, então os decorators de
    // conversão rodam e as datas chegam como Date, e não como texto.
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.enableCors({
    origin: process.env.API_FRONTEND_URL,
  });
}
