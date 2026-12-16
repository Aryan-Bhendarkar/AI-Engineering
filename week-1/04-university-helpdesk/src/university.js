// Fictional university data. Kept separate from the user's question and from the prompt.
export const universityInformation = [
  { topic: "attendance", information: "Students must maintain a minimum attendance of 75%." },
  { topic: "examination", information: "End-term examinations begin on December 15." },
  { topic: "fees", information: "The semester fee payment deadline is December 5." },
  { topic: "library", information: "The library is open from 8 AM to 10 PM." },
  { topic: "assignments", information: "Late submissions carry a penalty of 10% per day." },
  { topic: "scholarship", information: "Students with a CGPA above 9 are eligible to apply for a merit scholarship." },
];

// Common phrasings the model might pass as the topic.
const ALIASES = {
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  "end-term": "examination",
  fee: "fees",
  "fee payment": "fees",
  tuition: "fees",
  assignment: "assignments",
  submission: "assignments",
  submissions: "assignments",
  scholarships: "scholarship",
  "merit scholarship": "scholarship",
};

const normalize = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();

export function lookupUniversityInformation(topic) {
  if (typeof topic !== "string" || !normalize(topic)) return { found: false, message: "No topic provided." };
  const q = normalize(topic);
  const key = ALIASES[q] ?? q;
  const hit =
    universityInformation.find((e) => e.topic === key) ??
    universityInformation.find((e) => key.includes(e.topic) || e.topic.includes(key));
  return hit
    ? { found: true, topic: hit.topic, information: hit.information }
    : {
        found: false,
        message: `No information found for "${topic.trim()}". Available topics: ${universityInformation.map((e) => e.topic).join(", ")}.`,
      };
}
