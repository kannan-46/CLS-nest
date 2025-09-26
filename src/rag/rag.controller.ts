import {
  Controller,
  Post,
  Body,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RagService } from './rag.service';

class AskQuestionDto {
  question: string;
  fileName: string;
}

class ProcessBatchDto {
  fileName: string;
  chunks: string[];
}

@Controller('api')
export class RagController {
  private readonly logger = new Logger(RagController.name);

  constructor(private readonly ragService: RagService) {}

  @Post('process-batch')
  async processBatch(@Body() body: ProcessBatchDto) {
    const { fileName, chunks } = body;
    if (!fileName || !chunks || chunks.length === 0) {
      throw new BadRequestException('Invalid batch data');
    }
    try {
      await this.ragService.processDocumentBatch(fileName, chunks);
      return { success: true, message: 'Batch processed successfully' };
    } catch (error) {
      this.logger.error('Failed to process batch', error.stack);
      throw new InternalServerErrorException('Could not process document batch');
    }
  }

  @Post('ask')
  async askQuestion(@Body() body: AskQuestionDto) {
    const { question, fileName } = body;
    if (!question || !fileName) {
      throw new BadRequestException('Question and fileName are required');
    }
    try {
      const result = await this.ragService.askQuestion(question, fileName);
      return result;
    } catch (error) {
      this.logger.error('Failed to answer question', error.stack);
      throw new InternalServerErrorException('Could not answer question');
    }
  }
}