import { SAMPLE_TRANSCRIPTS } from '../../transcripts/samples/sample-transcripts';
import type { LlmClient } from '../llm-client.interface';
import type { ExtractedMemories } from '../types/extracted-memories.types';

const NOT_NAMES = new Set(
  (
    'A An And As At But By For From He Her His I If In It Its Of On Or Our She So ' +
    'That The Their Then There They This To We What When Where Which Who Why With You ' +
    'Monday Tuesday Wednesday Thursday Friday Saturday Sunday ' +
    'January February March April May June July August September October November December'
  ).split(' '),
);

/**
 * Stands in for a real model so the service runs with no API key.
 * The bundled sample transcripts get hand-written extractions. Any other text
 * gets a rough rule-based one, so visitors see their own words come back.
 */
export class MockLlmAdapter implements LlmClient {
  complete(transcript: string): Promise<string> {
    const sample = SAMPLE_TRANSCRIPTS.find((s) => s.content === transcript);
    return Promise.resolve(
      JSON.stringify(sample?.memories ?? this.extract(transcript)),
    );
  }

  private extract(transcript: string): ExtractedMemories {
    const sentences = transcript
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const names = new Set<string>();
    for (const [match] of transcript.matchAll(
      /\b[A-Z][a-z]+(?: [A-Z][a-z]+)*\b/g,
    )) {
      const words = match.split(' ');
      while (words.length > 0 && NOT_NAMES.has(words[0])) words.shift();
      if (words.length > 0) names.add(words.join(' '));
    }

    const contextFor = (name: string) =>
      sentences.find((s) => s.includes(name)) ?? name;
    const isCompany = (name: string) => / (Inc|Corp|Ltd|Labs|Co)$/.test(name);
    const found = [...names].slice(0, 5);

    return {
      entities: {
        people: found
          .filter((n) => !isCompany(n))
          .map((name) => ({ name, context: contextFor(name) })),
        companies: found
          .filter(isCompany)
          .map((name) => ({ name, context: contextFor(name) })),
        locations: [],
      },
      topics: [
        {
          name: 'Submitted notes',
          summary: sentences[0] ?? '',
          keyPoints: sentences.slice(0, 3),
        },
      ],
      facts: sentences.slice(0, 5).map((content) => ({
        content,
        confidence: 'high' as const,
        relatedEntities: found.filter((n) => content.includes(n)),
      })),
      sentiment: {
        overall: 'neutral',
        score: 0,
        notes: 'Mock extraction: sentiment is not analysed',
      },
      timeline: sentences.flatMap((event) => {
        const date = /\b\d{4}-(?:Q[1-4]|\d{2}(?:-\d{2})?)\b/.exec(event)?.[0];
        return date
          ? [
              {
                date,
                event,
                participants: found.filter((n) => event.includes(n)),
              },
            ]
          : [];
      }),
    };
  }
}
