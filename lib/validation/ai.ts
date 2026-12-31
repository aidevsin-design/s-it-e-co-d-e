import { z } from "zod";

export const CHAT_ROLES = ["system", "user", "assistant"] as const;

export const aiChatMessageSchema = z.object({
  role: z.enum(CHAT_ROLES),
  content: z.string().trim().min(1, "متن پیام خالی است.").max(8000, "هر پیام حداکثر ۸۰۰۰ کاراکتر است."),
});

export const aiChatRequestSchema = z.object({
  model: z.string().trim().max(120).optional().default(""),
  messages: z
    .array(aiChatMessageSchema)
    .min(1, "حداقل یک پیام لازم است.")
    .max(24, "حداکثر ۲۴ پیام در هر درخواست مجاز است."),
  temperature: z.coerce.number().min(0).max(2).optional(),
  maxTokens: z.coerce.number().int().min(64).max(4096).optional(),
});

export type AiChatRequestInput = z.infer<typeof aiChatRequestSchema>;
