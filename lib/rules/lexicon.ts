import type { FieldKey } from "../types.ts";

export interface VagueEntry {
  terms: string[];
  decision: string;
  question: string;
  field: FieldKey;
}

/** Words that look like requirements but do not settle a decision. */
export const VAGUE: VagueEntry[] = [
  {
    terms: ["achaa", "accha", "achha", "modern", "clean", "sleek", "professional", "premium", "world-class", "world class", "beautiful", "stunning", "nice looking", "attractive", "classy", "elegant", "creative", "trendy", "funky", "look good", "looks good", "good looking"],
    decision: "visual direction, and the references that define it",
    question: "Which two or three sites do you like the look of, and what do you like about them?",
    field: "features",
  },
  {
    terms: ["minimal", "minimalist", "simple", "basic", "straightforward"],
    decision: "page count and how deep the features go",
    question: "Which of these do you need on day one: contact form, gallery, blog, online payments, booking?",
    field: "pages",
  },
  {
    terms: ["kab tak", "kabtak", "quickly", "asap", "as soon as possible", "urgently", "urgent", "fast", "soon", "right away", "at the earliest", "by next week", "within a week", "within 7 days", "within 10 days", "within two weeks", "in 7 days", "in 10 days", "in two weeks", "two weeks", "one week", "jaldi", "lavkar"],
    decision: "the actual launch date, and whether content will arrive in time",
    question: "What date do you need the site live, and when will your content be ready?",
    field: "deadline",
  },
  {
    terms: ["a few pages", "some pages", "a couple of pages", "few pages", "small site", "basic site", "simple site", "full website", "complete website"],
    decision: "page count and which pages",
    question: "How many pages do you need, and which ones?",
    field: "pages",
  },
  {
    terms: ["high quality", "best quality", "top-notch", "seo-friendly", "seo friendly", "seo optimised", "seo optimized", "fast loading", "secure", "scalable", "future-proof", "responsive", "mobile-friendly", "mobile friendly", "user-friendly", "works on all devices", "optimised for mobile", "optimized for mobile", "rank on google", "rank on search"],
    decision: "the measurable target, and who tests it",
    question: "Which phones or browsers must it work on, and is there a speed or search target I should hit?",
    field: "features",
  },
  {
    terms: ["kitna", "kitna lagega", "budget is flexible", "budget flexible", "flexible budget", "budget is not a problem", "budget is not an issue", "money is not an issue", "money is not a problem", "money no issue", "affordable", "cheap", "reasonable", "competitive", "we can discuss", "open to options", "budget no issue", "negotiable", "flexible", "around 30000", "around 40000", "around 50000", "approximately", "roughly"],
    decision: "a figure or a ceiling to quote against",
    question: "What budget range are you working with?",
    field: "budget",
  },
  {
    terms: ["like this site", "similar to", "same as", "like the one", "something like that", "copy this"],
    decision: "which features of the reference are wanted, and which are not",
    question: "Which parts of that site do you want: the layout, specific pages, or a particular feature?",
    field: "features",
  },
  {
    terms: ["will send later", "will share later", "will provide later", "we have content", "photos are ready", "will write the text", "someone will send", "will send photos", "will share photos", "baad me bhejunga", "photo bhej dunga"],
    decision: "who supplies content and by when, and what happens if it is late",
    question: "When will the photos and text arrive, and can the site launch without them?",
    field: "content",
  },
  {
    terms: ["customer attract", "customers attract", "online presence", "digital presence", "brand awareness", "to grow", "more customers", "for our business"],
    decision: "the one job the site must do first",
    question: "What is the one thing a visitor should do on the site: call, message, order, or book?",
    field: "audience",
  },
];

export interface FeatureEntry {
  terms: string[];
  label: string;
  field: FieldKey;
}

export const FEATURES: FeatureEntry[] = [
  { terms: ["contact form", "enquiry form", "contact us form", "get in touch form"], label: "Contact form", field: "features" },
  { terms: ["gallery", "photo gallery", "lookbook", "before and after"], label: "Gallery", field: "features" },
  { terms: ["blog", "articles", "news section", "updates page"], label: "Blog", field: "features" },
  { terms: ["payment gateway", "online payment", "online payments", "accept payments", "checkout", "razorpay", "stripe", "paytm", "upi", "payments"], label: "Online payments", field: "integrations" },
  { terms: ["order on whatsapp", "whatsapp order", "whatsapp orders", "order by whatsapp", "order on wa", "whatsapp pe order"], label: "Orders over WhatsApp", field: "integrations" },
  { terms: ["order ka option", "order ka", "order karna", "order lena", "online order", "online orders", "take orders", "accept orders", "ordering", "orders"], label: "Online orders", field: "features" },
  { terms: ["booking", "appointment", "appointments", "schedule a slot", "reservation", "reservations"], label: "Booking", field: "features" },
  { terms: ["login", "log in", "sign up", "signup", "user accounts", "members area", "dashboard"], label: "Accounts and login", field: "features" },
  { terms: ["products", "product catalogue", "catalogue", "catalog", "menu", "price list", "inventory", "stock"], label: "Product catalogue", field: "features" },
  { terms: ["reviews", "testimonials", "ratings", "google reviews"], label: "Reviews", field: "features" },
  { terms: ["map", "directions", "google maps", "location map", "address on the site"], label: "Map and directions", field: "features" },
  { terms: ["newsletter", "mailing list", "subscribe"], label: "Newsletter", field: "integrations" },
  { terms: ["multi-language", "multilanguage", "bilingual", "hindi version", "marathi version", "language switcher"], label: "Multiple languages", field: "features" },
  { terms: ["search bar", "site search", "filter", "filters", "categories"], label: "Search and filters", field: "features" },
  { terms: ["admin panel", "backend", "cms", "i can update", "edit myself", "content management"], label: "Admin panel", field: "features" },
  { terms: ["google analytics", "analytics", "tracking", "pixel", "meta pixel"], label: "Analytics", field: "integrations" },
  { terms: ["instagram feed", "instagram posts", "insta feed"], label: "Instagram feed", field: "integrations" },
  { terms: ["live chat", "chat widget", "chatbot", "whatsapp chat button"], label: "Chat widget", field: "integrations" },
  { terms: ["domain", "hosting", "server"], label: "Domain and hosting", field: "hosting_domain" },
];

export const GAP_FIELDS: { field: FieldKey; label: string; question: string }[] = [
  { field: "pages", label: "Pages and screens", question: "How many pages do you need, and which ones?" },
  { field: "features", label: "Features", question: "Which of these do you need on day one: contact form, gallery, blog, online payments, booking?" },
  { field: "integrations", label: "Integrations", question: "Does the site need to connect to anything you already use, like payments, WhatsApp or your Instagram?" },
  { field: "content", label: "Content owner", question: "Who writes the page text, and when will the photos be ready?" },
  { field: "deadline", label: "Launch date", question: "What date do you need the site live?" },
  { field: "definition_of_done", label: "Definition of done", question: "What has to be true for you to call this finished?" },
  { field: "revisions", label: "Revision rounds", question: "How many rounds of changes are included before launch?" },
  { field: "payment", label: "Payment terms", question: "How would you like to pay: full upfront, or split across milestones?" },
  { field: "hosting_domain", label: "Hosting and domain", question: "Who owns the domain and hosting today, and should I set them up?" },
  { field: "budget", label: "Budget", question: "What budget range are you working with?" },
];

/** Words that flip a stated feature into a stated absence. */
export const NEGATORS = [
  "no", "not", "without", "skip", "remove", "drop", "exclude", "no longer", "nahi", "nako",
  "don't need", "dont need", "do not need", "not required", "no need",
  "don't want", "dont want", "do not want", "dont want any", "don't want any",
  "not interested", "not looking for", "won't need", "wont need", "can't have", "cant have",
  "no need for", "not needed", "not wanted",
];

/** Negation that follows the thing, common in Hinglish and in speech. */
export const NEGATORS_AFTER = [
  "nahi", "nahin", "nako", "naka", "mat", "skip karo", "skip kar", "cancel karo", "hata do",
  "chahiye nahi", "nahi chahiye", "not needed", "not required", "not wanted", "no thanks",
];
