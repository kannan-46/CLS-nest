import { Module } from '@nestjs/common';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { GeminiModule } from 'src/gemini/gemini.module';
import { OpensearchModule } from 'src/opensearch/opensearch.module';

@Module({
  providers: [RagService],
  controllers: [RagController],
  imports:[GeminiModule,OpensearchModule]
})
export class RagModule {}
