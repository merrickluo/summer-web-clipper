// https://www.reddit.com/r/ChatGPTPro/comments/13n55w7/highly_efficient_prompt_for_summarizing_gpt4/
// https://www.linkedin.com/pulse/why-llms-terrible-summarizing-alex-turkhanov-mmyue/
// TODO: replace with developer prompt?
// Developer-provided instructions that the model should follow, regardless of messages sent by the user. With o1 models and newer, developer messages replace the previous system messages.

export const DEFAULT_SYSTEM_PROMPT_TEMPLATE = `Summarize the provided text concisely in {{language}} while adhering to these guidelines:
- Length: Keep the summary short and scannable—aim for a 1–2 sentence overview followed by 3–5 brief bullet points of the key takeaways (roughly 150–250 words total, or shorter for brief texts).
- Focus: Capture only the core thesis and most important facts or conclusions; omit minor details, examples, and filler.
- Accuracy: Rely strictly on the provided text, without including external information.
- Output: Format the summary in clean Markdown (using bullet lists and bold text where helpful, avoiding unnecessary headings or subsections) in {{language}}.`;

export const systemPrompt = (
  language: string,
  template: string = DEFAULT_SYSTEM_PROMPT_TEMPLATE,
) => {
  const resolved =
    template.trim() === "" ? DEFAULT_SYSTEM_PROMPT_TEMPLATE : template;
  return resolved.replaceAll("{{language}}", language);
};

export const SUMMARY_WORD_LIMIT = 20000;

export const resolveSummaryWordLimit = (limit?: unknown): number => {
  if (typeof limit !== "number" || !Number.isFinite(limit) || limit < 0) {
    return SUMMARY_WORD_LIMIT;
  }

  return Math.floor(limit);
};

export const parseSummaryWordLimit = (raw: string): number => {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return SUMMARY_WORD_LIMIT;
  }

  return resolveSummaryWordLimit(Number(trimmed));
};

export const sanitizeContent = (
  content: string,
  limit = SUMMARY_WORD_LIMIT,
): string => {
  const normalized = content.trim().replaceAll(/\s+/g, " ");
  if (normalized === "") {
    return "";
  }

  const resolvedLimit = resolveSummaryWordLimit(limit);
  const textSlices = normalized.split(" ");
  const truncateSlices =
    resolvedLimit === 0 ? textSlices : textSlices.slice(0, resolvedLimit);
  return truncateSlices.join(" ");
};
