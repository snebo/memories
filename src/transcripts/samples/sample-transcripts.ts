import type { ExtractedMemories } from '../../memory/types/extracted-memories.types';

/**
 * Invented conversations used to fill a demo, together with the extraction the
 * mock LLM returns for each one. All people and companies are fictional.
 */
export const SAMPLE_TRANSCRIPTS: ReadonlyArray<{
  readonly content: string;
  readonly memories: ExtractedMemories;
}> = [
  {
    content:
      'Amara Okafor opened the planning call for Northwind Labs. She proposed moving the billing service off the monolith in 2027-Q1. Tunde Bello agreed, but said the payment retries need tests first.',
    memories: {
      entities: {
        people: [
          {
            name: 'Amara Okafor',
            role: 'Engineering lead',
            context: 'Proposed moving the billing service off the monolith',
          },
          {
            name: 'Tunde Bello',
            role: 'Backend engineer',
            context: 'Wants tests for payment retries before the move',
          },
        ],
        companies: [
          { name: 'Northwind Labs', context: 'Planning a billing migration' },
        ],
        locations: [],
      },
      topics: [
        {
          name: 'Billing migration',
          summary: 'Move billing out of the monolith',
          keyPoints: ['Target is 2027-Q1', 'Payment retries need tests first'],
        },
      ],
      facts: [
        {
          content: 'Billing is still part of the monolith',
          confidence: 'high',
          relatedEntities: ['Northwind Labs'],
        },
      ],
      sentiment: {
        overall: 'positive',
        score: 0.5,
        notes: 'Agreement with one condition',
      },
      timeline: [
        {
          date: '2027-Q1',
          event: 'Billing service migration',
          participants: ['Amara Okafor', 'Tunde Bello'],
        },
      ],
    },
  },
  {
    content:
      'Tunde Bello told Amara Okafor on 2027-01-12 that the retry tests are done. They found that duplicate webhooks could charge a customer twice, and fixed it with an idempotency key.',
    memories: {
      entities: {
        people: [
          {
            name: 'Tunde Bello',
            context: 'Finished the retry tests and fixed a double charge',
          },
          {
            name: 'Amara Okafor',
            context: 'Heard that the retry tests are done',
          },
        ],
        companies: [],
        locations: [],
      },
      topics: [
        {
          name: 'Billing migration',
          summary: 'Retry tests are finished',
          keyPoints: [
            'Duplicate webhooks could charge twice',
            'Fixed with an idempotency key',
          ],
        },
      ],
      facts: [
        {
          content: 'Duplicate webhooks could charge a customer twice',
          confidence: 'high',
          relatedEntities: ['Tunde Bello'],
        },
      ],
      sentiment: { overall: 'positive', score: 0.7, notes: 'Bug found early' },
      timeline: [
        {
          date: '2027-01-12',
          event: 'Retry tests completed',
          participants: ['Tunde Bello'],
        },
      ],
    },
  },
  {
    content:
      'Ngozi Eze from Harbor Freight Co said their Lagos warehouse loses connectivity most afternoons. She needs the scanner app to work offline before the rollout on 2027-03-01.',
    memories: {
      entities: {
        people: [
          {
            name: 'Ngozi Eze',
            role: 'Customer',
            context: 'Needs the scanner app to work offline',
          },
        ],
        companies: [
          { name: 'Harbor Freight Co', context: 'Rolling out a scanner app' },
        ],
        locations: [
          { name: 'Lagos', context: 'Warehouse with unreliable connectivity' },
        ],
      },
      topics: [
        {
          name: 'Offline scanning',
          summary: 'The scanner app must work without a connection',
          keyPoints: [
            'Connectivity drops most afternoons',
            'Needed before rollout',
          ],
        },
      ],
      facts: [
        {
          content: 'The warehouse loses connectivity most afternoons',
          confidence: 'high',
          relatedEntities: ['Ngozi Eze', 'Lagos'],
        },
      ],
      sentiment: {
        overall: 'negative',
        score: -0.3,
        notes: 'Concern about the rollout',
      },
      timeline: [
        {
          date: '2027-03-01',
          event: 'Scanner app rollout',
          participants: ['Ngozi Eze'],
        },
      ],
    },
  },
];
