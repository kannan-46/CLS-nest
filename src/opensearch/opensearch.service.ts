import { Injectable, OnModuleInit } from '@nestjs/common';
import { Client } from '@opensearch-project/opensearch';
import { AwsSigv4Signer } from '@opensearch-project/opensearch/aws';
@Injectable()
export class OpensearchService implements OnModuleInit {
  private readonly client: Client;
  public readonly indexName = 'classory-index';

  constructor() {
    const node =
      process.env.OPENSEARCH_ENDPOINT! ||
      'https://yvav2hww5qurxogzv5fa.ap-south-1.aoss.amazonaws.com';
    if (!node) {
      throw new Error('OPENSEARCH_ENDPOINT environment variable is not set.');
    }
    if (
      !process.env.AWS_ACCESS_KEY_ID ||
      !process.env.AWS_SECRET_ACCESS_KEY ||
      !process.env.AWS_REGION
    ) {
      throw new Error(
        'Missing required AWS environment variables (KEY_ID, SECRET_KEY, REGION).',
      );
    }
    this.client = new Client({
      ...AwsSigv4Signer({
        region: process.env.AWS_REGION!,
        service: 'aoss',
        getCredentials: async () => ({
          accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
        }),
      }),
      node,
    });
  }

  async onModuleInit() {
    await this.createIndex();
  }

  private async createIndex() {
    const indexExists = await this.client.indices.exists({
      index: this.indexName,
    });

    if (!indexExists.body) {
      console.log(`Index ${this.indexName} does not exists. creating one...`);
      await this.client.indices.create({
        index: this.indexName,
        body: {
          settings: {
            'index.knn': true,
          },
          mappings: {
            properties: {
              embedding: {
                type: 'knn_vector',
                dimension: 768,
                method: {
                  name: 'hnsw',
                  engine: 'faiss',
                  parameters: {
                    ef_construction: 256,
                    m: 40,
                  },
                },
              },
              text: { type: 'text' },
              fileName: { type: 'keyword' },
            },
          },
        },
      });
      console.log(`Index ${this.indexName} created successfully`);
    } else {
      console.log(`Index ${this.indexName} already exists`);
    }
  }

  async indexDocument(fileName: string, text: string, embedding: number[]) {
    await this.client.index({
      index: this.indexName,
      body: {
        fileName,
        text,
        embedding,
      },
    });
  }

  async search(queryEmbedding: number[], fileName: string, size = 5) {
    const response = await this.client.search({
      index: this.indexName,
      body: {
        size,
        query: {
          bool: {
            must: [
              {
                knn: {
                  embedding: {
                    vector: queryEmbedding,
                    k: size,
                  },
                },
              },
            ],
            filter: [
              {
                term: {
                  fileName: fileName,
                },
              },
            ],
          },
        },
      },
    });
    return response.body.hits.hits;
  }
}
