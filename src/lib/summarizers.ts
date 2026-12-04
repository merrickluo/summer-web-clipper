import ClaudeSummarizer from "./summarizers/claude";
import GeminiSummarizer from "./summarizers/gemini";
import OpenAISummarizer from "./summarizers/openai";
import type { Summarizer } from "./summarizers/types";

export const availableSummarizers: Summarizer[] = [
  ClaudeSummarizer,
  GeminiSummarizer,
  OpenAISummarizer,
];

export const findSummarizer = (id: string | undefined): Summarizer | undefined =>
  availableSummarizers.find(({ id: candidate }) => candidate === id);
