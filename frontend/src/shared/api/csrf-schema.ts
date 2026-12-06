import { z } from "zod";

export const csrfAnswerSchema = z.object({ csrf_token: z.string() });
