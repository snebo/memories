import { SAMPLE_TRANSCRIPTS } from '../../transcripts/samples/sample-transcripts';
import { ExtractedMemories } from '../types/extracted-memories.types';
import { MockLlmAdapter } from './mock-llm.adapter';

describe('MockLlmAdapter', () => {
  const adapter = new MockLlmAdapter();
  const run = async (text: string) =>
    JSON.parse(await adapter.complete(text)) as ExtractedMemories;

  it('returns the hand-written extraction for a sample transcript', async () => {
    const sample = SAMPLE_TRANSCRIPTS[0];
    expect(await run(sample.content)).toEqual(sample.memories);
  });

  it('picks names, companies and dates out of other text', async () => {
    const result = await run(
      'The team met Kemi Adeyemi at Acme Corp. We ship on 2027-02-01.',
    );

    expect(result.entities.people.map((p) => p.name)).toEqual(['Kemi Adeyemi']);
    expect(result.entities.companies.map((c) => c.name)).toEqual(['Acme Corp']);
    expect(result.timeline.map((t) => t.date)).toEqual(['2027-02-01']);
  });

  it('is deterministic', async () => {
    const text = 'Bola reviewed the design.';
    expect(await adapter.complete(text)).toBe(await adapter.complete(text));
  });
});
