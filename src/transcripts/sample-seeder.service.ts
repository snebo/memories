import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SAMPLE_TRANSCRIPTS } from './samples/sample-transcripts';
import { TranscriptsService } from './transcripts.service';

/** Submits the sample transcripts at startup when SEED_SAMPLES=true. */
@Injectable()
export class SampleSeederService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SampleSeederService.name);

  constructor(
    private readonly transcripts: TranscriptsService,
    private readonly config: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.config.get<string>('SEED_SAMPLES') !== 'true') return;

    // Safe on every restart: identical content is stored only once.
    for (const { content } of SAMPLE_TRANSCRIPTS) {
      try {
        await this.transcripts.create({ content });
      } catch (err: unknown) {
        this.logger.error('Failed to seed a sample transcript', err);
      }
    }
  }
}
