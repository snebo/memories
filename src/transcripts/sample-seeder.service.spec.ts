import { ConfigService } from '@nestjs/config';
import { SampleSeederService } from './sample-seeder.service';
import { SAMPLE_TRANSCRIPTS } from './samples/sample-transcripts';
import { TranscriptsService } from './transcripts.service';

describe('SampleSeederService', () => {
  const create = jest.fn();
  const seeder = (value?: string) =>
    new SampleSeederService(
      { create } as unknown as TranscriptsService,
      { get: () => value } as unknown as ConfigService,
    );

  beforeEach(() => create.mockReset());

  it('does nothing unless SEED_SAMPLES is true', async () => {
    await seeder(undefined).onApplicationBootstrap();
    expect(create).not.toHaveBeenCalled();
  });

  it('submits every sample', async () => {
    await seeder('true').onApplicationBootstrap();
    expect(create).toHaveBeenCalledTimes(SAMPLE_TRANSCRIPTS.length);
  });
});
