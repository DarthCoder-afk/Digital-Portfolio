// The FAQ assistant runs entirely in the browser.
export const MAX_INPUT_LENGTH = 1000;
export const MAX_CHAT_MESSAGES = 40;

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

export const suggestedQuestions = [
  "What full-stack projects has Sean built?",
  "What did Sean work on at White Cloak?",
  "Which technologies does Sean use?",
  "How can I contact Sean about a role?",
];
