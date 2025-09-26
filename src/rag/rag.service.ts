import { Injectable, Logger } from '@nestjs/common';
import { GeminiService } from 'src/gemini/gemini.service';
import { OpensearchService } from 'src/opensearch/opensearch.service';

@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);

  constructor(
    private readonly openSearchService: OpensearchService,
    private readonly gemini: GeminiService,
  ) {}

  async processDocumentBatch(fileName: string, chunks: string[]) {
    this.logger.log(`Processing batch of ${chunks.length} chunks for ${fileName}`);
    for (const chunk of chunks) {
      const embedding = await this.gemini.getGeminiEmbedding(chunk);
      await this.openSearchService.indexDocument(fileName, chunk, embedding);
    }
    this.logger.log(`Successfully indexed batch for ${fileName}`);
  }

  async askQuestion(question: string, fileName: string) {
    const userIntent = await this.gemini.detectUserIntent(question);

    if (userIntent === 'general_question') {
        this.logger.log('Detected general question. Answering directly.');
        const response = await this.gemini.getGeminiCompletion(question, "No document context provided.");
        return { answer: response.text, success: true };
    }

    this.logger.log(`Searching for context for question about ${fileName}`);
    const queryEmbedding = await this.gemini.getGeminiEmbedding(question);
    const searchResults = await this.openSearchService.search(queryEmbedding, fileName);

    if (!searchResults || searchResults.length === 0) {
      this.logger.warn('No relevant documents found in OpenSearch.');
      return { answer: "Sorry, I couldn't find any information about that in the document.", success: false };
    }
    
    const context = searchResults.map((hit: any) => hit._source.text).join('\n\n---\n\n');
    
    this.logger.log('Found context. Generating completion...');
    const response = await this.gemini.getGeminiCompletion(question, context);

    return { answer: response.text, success: true };
  }
}