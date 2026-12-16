// The 20 beginner chats for the Oromo blind test. Each ends with the learner's message; every model answers it as Hawwii.
type Msg = { role: "user" | "assistant"; content: string };
const u = (content: string): Msg => ({ role: "user", content });
const t = (content: string): Msg => ({ role: "assistant", content });

export const BLIND_ITEMS: { history: Msg[]; level: number }[] = [
  { level: 1, history: [u("Hi! I want to learn Afaan Oromoo. I don't know anything yet.")] },
  { level: 1, history: [t("Akkam! (Hello!) [note: Akkam is a friendly hello.]"), u("Akkam! What do I say back?")] },
  { level: 1, history: [u("How do I say my name? My name is Sam.")] },
  { level: 1, history: [t("Maqaan kee eenyu? (What is your name?)"), u("Maqaan koo Sam jedhama.")] },
  { level: 1, history: [u("Can you teach me to count from one to five?")] },
  { level: 1, history: [u("What does nagaa mean?")] },
  { level: 1, history: [u("How do I say thank you and goodbye?")] },
  { level: 1, history: [t("Buna dhugdaa? (Do you drink coffee?)"), u("Eeyyee, buna jaalladha!")] },
  { level: 1, history: [u("How do you pronounce x and q? They look strange.")] },
  { level: 1, history: [u("How do I say I am hungry?")] },
  { level: 2, history: [u("Teach me some family words please.")] },
  { level: 2, history: [t("Obboleessa qabdaa? (Do you have a brother?)"), u("Eeyyee, obboleessa lama qaba.")] },
  { level: 2, history: [u("How do I ask how much something costs at the market?")] },
  { level: 2, history: [t("Har'a maal hojjette? (What did you do today?)"), u("Ani har'a hojii deeme.")] },
  { level: 2, history: [u("How do I say good morning to someone?")] },
  { level: 2, history: [u("What is a coffee ceremony like? Can you teach me words for it?")] },
  { level: 2, history: [t("Eessa jirta? (Where are you?)"), u("Ani mana jira. Ati hoo?")] },
  { level: 2, history: [u("Tell me about Irreecha!")] },
  { level: 2, history: [u("I want to take a bajaj to the market. What do I say to the driver?")] },
  { level: 2, history: [u("How do I say see you tomorrow?")] },
];
