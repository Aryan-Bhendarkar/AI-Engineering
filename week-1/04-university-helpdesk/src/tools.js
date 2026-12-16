import { tool } from "langchain";
import * as z from "zod";
import { lookupUniversityInformation } from "./university.js";

export const universityTool = tool(
  async ({ topic }) => {
    console.log(`[tool] get_university_information called with topic="${topic}"`);
    return JSON.stringify(lookupUniversityInformation(topic));
  },
  {
    name: "get_university_information",
    description:
      "Look up official university policy or information for ONE topic. Valid topics: attendance, examination, fees, library, assignments, scholarship. Call once per topic; for a question about several topics, call it several times. Returns the policy text or a not-found result.",
    schema: z.object({
      topic: z.string().describe("Single topic to look up, e.g. 'attendance', 'fees', 'library', 'examination'"),
    }),
  },
);
