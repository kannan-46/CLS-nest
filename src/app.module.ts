// src/app.module.ts
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GeminiModule } from './gemini/gemini.module';
import { RagModule } from './rag/rag.module';
import { OpensearchModule } from './opensearch/opensearch.module';
import { ConfigModule } from '@nestjs/config';


@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    GeminiModule,
    RagModule,
    OpensearchModule,

  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}