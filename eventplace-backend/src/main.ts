import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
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
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
