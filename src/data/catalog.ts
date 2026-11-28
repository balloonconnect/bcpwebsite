// ─────────────────────────────────────────────────────────────
// ALL CONTENT HERE IS EDITABLE PLACEHOLDER CONTENT.
// Names, titles, prices, sizes and copy are invented for the demo
// and must be replaced with the real artist's data before launch.
// ─────────────────────────────────────────────────────────────

export type Palette = [string, string, string, string];
export type Status = "available" | "coming-soon" | "sold";

export type Artwork = {
  slug: string;
  title: string;
  collection: string;
  year: number;
  medium: string;
  size: string;
  /** Price of the original in EUR. Shown only when status === "available". */
  price?: number;
  status: Status;
  /** e.g. "Prints from [month year]" — shown next to the status. */
  note?: string;
  originalStatus: string; // e.g. "In the studio", "Sold", "Private collection"
  description: [string, string];
  palette: Palette;
  variant: number;
  /** width / height of the painting */
  ratio: number;
};

export type Collection = { slug: string; number: string; title: string; description: string };

export const site = {
  artist: "Balloon Connect Photography",
  tagline: "Photography by Vignesh Kannan",
  announcement: "Weddings · Maternity · Baby · Celebrations — book your photoshoot on WhatsApp.",
  // Contact details (shown across the site)
  phone: "+91 70942 95334",
  whatsapp: "917094295334",
  email: "balloonconnectcbe@gmail.com",
  instagram: "https://www.instagram.com/balloon_connect_photography/",
  instagramHandle: "@balloon_connect_photography",
  intro:
    "Every painting belongs to a collection — a series made in the same season, around the same questions. Choose a work to see it up close.",
  placeholderNotice: "Artwork images, prices and some copy are placeholders.",
};

export const collections: Collection[] = [
  {
    slug: "small-hours",
    number: "01",
    title: "Small Hours",
    description:
      "[Placeholder] A series of colourful, quiet paintings about ordinary moments — a table after dinner, a window in the afternoon, someone waiting. Warm reds, dusty pinks and olive greens, built up in layers of acrylic and pastel.",
  },
  {
    slug: "salt-and-sun",
    number: "02",
    title: "Salt and Sun",
    description:
      "[Placeholder] Landscapes and figures from long summer days: heat, horizons and bright fabric against warm earth. Replace this text with the real collection description.",
  },
];

const P = {
  wine: ["#F3E3D3", "#C9573F", "#6E1F2E", "#2B1A1E"] as Palette,
  blush: ["#F6E2DC", "#D88C8F", "#8E4A5A", "#3A2427"] as Palette,
  olive: ["#EDE6CF", "#A7A15A", "#5D6136", "#2D2D1C"] as Palette,
  sun: ["#F5D7A1", "#F08A3B", "#B8401F", "#3B1D14"] as Palette,
  cobalt: ["#EFE6D8", "#5470B8", "#22336B", "#16182A"] as Palette,
  clay: ["#EAD3BF", "#C98762", "#7A4A33", "#2E2019"] as Palette,
  mint: ["#E3EDE2", "#8DB59F", "#3F6B5C", "#1C2B26"] as Palette,
  lemon: ["#FBF0C4", "#E7C64A", "#9A7B2C", "#2E2614"] as Palette,
};

const tbc = "[Placeholder — replace with the real description.]";

export const artworks: Artwork[] = [
  { slug: "after-dinner", title: "After dinner", collection: "small-hours", year: 2026, medium: "Acrylic & soft pastel on canvas", size: "50 × 60 cm", status: "coming-soon", note: "Prints from [month year]", originalStatus: "In the studio", description: ["A table, two glasses and the warm red of a late evening.", tbc], palette: P.wine, variant: 0, ratio: 0.8 },
  { slug: "the-blue-blouse", title: "The blue blouse", collection: "small-hours", year: 2026, medium: "Acrylic on canvas", size: "60 × 80 cm", status: "available", price: 1450, originalStatus: "In the studio", description: ["A figure turned away, the stripes of a blouse catching the light.", tbc], palette: P.cobalt, variant: 5, ratio: 0.75 },
  { slug: "window-seat", title: "Window seat", collection: "small-hours", year: 2026, medium: "Acrylic & oil pastel on canvas", size: "40 × 50 cm", status: "coming-soon", note: "Prints from [month year]", originalStatus: "In the studio", description: ["Afternoon light across a sill and a plant leaning toward it.", tbc], palette: P.olive, variant: 4, ratio: 0.8 },
  { slug: "pink-hour", title: "Pink hour", collection: "small-hours", year: 2026, medium: "Acrylic & soft pastel on canvas", size: "50 × 50 cm", status: "sold", originalStatus: "Sold", description: ["The moment the evening turns pink, and everything slows.", tbc], palette: P.blush, variant: 3, ratio: 1 },
  { slug: "lemons", title: "Lemons", collection: "small-hours", year: 2026, medium: "Acrylic on canvas", size: "30 × 40 cm", status: "available", price: 680, originalStatus: "In the studio", description: ["A bowl of lemons on a dark cloth — small, bright and certain.", tbc], palette: P.lemon, variant: 6, ratio: 0.75 },
  { slug: "waiting", title: "Waiting", collection: "small-hours", year: 2026, medium: "Acrylic & soft pastel on canvas", size: "50 × 70 cm", status: "coming-soon", note: "Prints from [month year]", originalStatus: "In the studio", description: ["Someone at a café table, between one thought and the next.", tbc], palette: P.clay, variant: 1, ratio: 0.72 },

  { slug: "high-sun", title: "High sun", collection: "salt-and-sun", year: 2025, medium: "Acrylic on canvas", size: "50 × 60 cm", status: "available", price: 1200, originalStatus: "In the studio", description: ["An orange sun hanging over hills that ripple in the heat.", tbc], palette: P.sun, variant: 2, ratio: 0.8 },
  { slug: "green-shade", title: "Green shade", collection: "salt-and-sun", year: 2025, medium: "Acrylic & oil pastel on canvas", size: "60 × 60 cm", status: "sold", originalStatus: "Sold", description: ["Cool shadow under leaves, the rest of the world white with light.", tbc], palette: P.mint, variant: 7, ratio: 1 },
  { slug: "red-hills", title: "Red hills", collection: "salt-and-sun", year: 2025, medium: "Acrylic on canvas", size: "70 × 50 cm", status: "available", price: 1350, originalStatus: "In the studio", description: ["Layered ridges of burgundy and rust under a pale sky.", tbc], palette: P.wine, variant: 2, ratio: 1.4 },
  { slug: "beach-towel", title: "Beach towel", collection: "salt-and-sun", year: 2025, medium: "Acrylic & soft pastel on canvas", size: "40 × 50 cm", status: "coming-soon", note: "Prints from [month year]", originalStatus: "In the studio", description: ["Stripes of colour on sand, and the edge of a sunhat.", tbc], palette: P.blush, variant: 5, ratio: 0.8 },
];

export const getCollection = (slug: string) => collections.find((c) => c.slug === slug);
export const getArtwork = (slug: string) => artworks.find((a) => a.slug === slug);
export const artworksIn = (slug: string) => artworks.filter((a) => a.collection === slug);
export const related = (a: Artwork, n = 3) =>
  [...artworks.filter((x) => x.collection === a.collection && x.slug !== a.slug), ...artworks.filter((x) => x.collection !== a.collection)].slice(0, n);

export const formatPrice = (n: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);

export const statusLabel = (s: Status) => (s === "sold" ? "Sold" : s === "coming-soon" ? "Coming soon" : "Available");

/** Image views per painting. The placeholder renderer draws each one. */
export const VIEWS = [
  { id: 0, label: "Full view" },
  { id: 1, label: "Detail" },
  { id: 3, label: "In a room" },
  { id: 2, label: "Detail" },
] as const;

export const footerLinks = [
  { href: "/press/", label: "Press" },
  { href: "/shipping-returns/", label: "Shipping & returns" },
  { href: "/privacy/", label: "Privacy" },
  { href: "/terms/", label: "Terms" },
];

/** Contact links */
export const waLink = (text = "Hi Balloon Connect Photography, I'd like to know more.") =>
  `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
export const telLink = `tel:${site.phone.replace(/\s/g, "")}`;
