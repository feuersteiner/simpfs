import type { Source } from '../../src/index.ts';

export const paths = (sources: Source[]) => sources.map((source) => source.path);
