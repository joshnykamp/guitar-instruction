import { z } from "zod";

// Lesson Q&A: student question on an assignment thread
export const askQuestionSchema = z.object({
  assignmentId: z.string().min(1, "Assignment ID is required"),
  content: z
    .string()
    .trim()
    .min(1, "Question can't be empty.")
    .max(2000, "Question must be 2000 characters or less."),
});

export type AskQuestionInput = z.infer<typeof askQuestionSchema>;
