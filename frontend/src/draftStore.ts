// Simple in-memory hand-off for large text between screens
// (avoids passing big strings through navigation params).
let draft = "";

export const draftStore = {
  set: (text: string) => {
    draft = text;
  },
  get: () => draft,
  clear: () => {
    draft = "";
  },
};
