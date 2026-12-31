// lib/models/providers.ts
export interface ProviderInfo {
  name: string;
  logo: string;
  docs: string;
}

export const PROVIDERS: Record<string, ProviderInfo> = {
  openai: { name: "OpenAI", logo: "https://kodra.eu.typingcloud.com/assets/providers/openai-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/openai" },
  anthropic: { name: "Anthropic", logo: "https://kodra.eu.typingcloud.com/assets/providers/anthropic-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/anthropic-claude" },
  google: { name: "Google", logo: "https://kodra.eu.typingcloud.com/assets/providers/gemini-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/google-gemini" },
  openrouter: { name: "OpenRouter", logo: "https://kodra.eu.typingcloud.com/assets/providers/openrouter-logo.png", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/openrouter" },
  bedrock: { name: "Amazon Bedrock", logo: "https://kodra.eu.typingcloud.com/assets/providers/amazon-bedrock-logo.jpg", docs: "https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html" },
  xai: { name: "SpaceXAI", logo: "https://kodra.eu.typingcloud.com/assets/providers/xai-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/xai" },
  deepseek: { name: "DeepSeek", logo: "https://kodra.eu.typingcloud.com/assets/providers/deepseek-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/deepseek-ai" },
  moonshot: { name: "Moonshot", logo: "https://kodra.eu.typingcloud.com/assets/providers/moonshotai-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/moonshot-ai" },
  zai: { name: "Z.AI", logo: "https://kodra.eu.typingcloud.com/assets/providers/zai-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/z.ai" },
  meta: { name: "Meta", logo: "https://kodra.eu.typingcloud.com/assets/providers/meta-logo.jpg", docs: "https://dev.meta.ai/api-keys" },
  mistral: { name: "Mistral", logo: "https://kodra.eu.typingcloud.com/assets/providers/mistral-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/mistral-ai" },
  groq: { name: "Groq", logo: "https://kodra.eu.typingcloud.com/assets/providers/groq-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/groq-api" },
  perplexity: { name: "Perplexity AI", logo: "https://kodra.eu.typingcloud.com/assets/providers/perplexity-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/perplexity-ai" },
  fireworks: { name: "Fireworks AI", logo: "https://kodra.eu.typingcloud.com/assets/providers/fireworks-ai-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/fireworks-ai" },
  deepinfra: { name: "DeepInfra", logo: "https://kodra.eu.typingcloud.com/assets/providers/deepinfra-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/deepinfra" },
  vercel: { name: "Vercel AI Gateway", logo: "https://kodra.eu.typingcloud.com/assets/providers/vercel-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/vercel" },
  chutes: { name: "Chutes", logo: "https://kodra.eu.typingcloud.com/assets/providers/chutes-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/chutes-ai" },
  alibaba: { name: "Alibaba Cloud", logo: "https://kodra.eu.typingcloud.com/assets/providers/alibaba-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/alibaba-cloud" },
  ollama: { name: "Ollama Cloud", logo: "https://kodra.eu.typingcloud.com/assets/providers/ollama-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/ollama-cloud" },
  opencode: { name: "OpenCode Go", logo: "https://kodra.eu.typingcloud.com/assets/providers/opencode-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/open-code-go" },
  minimax: { name: "MiniMax", logo: "https://kodra.eu.typingcloud.com/assets/providers/minimax-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/minimax" },
  xiaomi: { name: "Xiaomi", logo: "https://kodra.eu.typingcloud.com/assets/providers/xiaomi-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/xiaomi" },
  novita: { name: "Novita", logo: "https://kodra.eu.typingcloud.com/assets/providers/novita-logo.jpg", docs: "https://docs.typingmind.com/manage-and-connect-ai-models/novita-ai" },
  sakana: { name: "Sakana AI", logo: "https://kodra.eu.typingcloud.com/assets/providers/sakana-logo.jpg", docs: "https://console.sakana.ai/get-started" },
};
