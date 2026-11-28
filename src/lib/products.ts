export type Material = { id: string; label: string; multiplier: number };

export type Product = {
  slug: string;
  productCode: string; // used in output file names
  name: string;
  blurb: string;
  minW: number; maxW: number; // mm
  minH: number; maxH: number; // mm
  defaultW: number; defaultH: number;
  inset: number;      // printable-safe margin in mm
  basePrice: number;  // INR per unit
  ratePerCm2: number; // INR per cm², before material multiplier
  materials: Material[];
};

// One parameter-driven product per division. Sizes are configured, not pre-listed as SKUs.
export const PRODUCTS: Product[] = [
  {
    slug: "labels-stickers", productCode: "LBL", name: "Labels & Stickers",
    blurb: "Die-cut and kiss-cut labels in any size.",
    minW: 20, maxW: 300, minH: 20, maxH: 300, defaultW: 50, defaultH: 30,
    inset: 3, basePrice: 2, ratePerCm2: 0.4,
    materials: [
      { id: "vinyl", label: "Gloss vinyl", multiplier: 1 },
      { id: "paper", label: "Matte paper", multiplier: 0.7 },
      { id: "holographic", label: "Holographic", multiplier: 1.8 },
    ],
  },
  {
    slug: "race-numbers", productCode: "RCE", name: "Race & Event Numbers",
    blurb: "Tear-resistant bib numbers, with CSV bulk merge.",
    minW: 150, maxW: 300, minH: 150, maxH: 300, defaultW: 240, defaultH: 200,
    inset: 5, basePrice: 15, ratePerCm2: 0.2,
    materials: [
      { id: "tyvek", label: "Tyvek", multiplier: 1 },
      { id: "paper", label: "Paper", multiplier: 0.6 },
    ],
  },
  {
    slug: "mtb-boards", productCode: "MTB", name: "MTB Boards",
    blurb: "Trail and race boards in aluminium or corflute.",
    minW: 200, maxW: 600, minH: 150, maxH: 400, defaultW: 400, defaultH: 250,
    inset: 5, basePrice: 150, ratePerCm2: 0.5,
    materials: [
      { id: "aluminium", label: "Aluminium", multiplier: 1 },
      { id: "corflute", label: "Corflute", multiplier: 0.5 },
    ],
  },
  {
    slug: "stamps", productCode: "STM", name: "Stamps",
    blurb: "Custom rubber and polymer stamps.",
    minW: 20, maxW: 100, minH: 20, maxH: 100, defaultW: 50, defaultH: 30,
    inset: 2, basePrice: 80, ratePerCm2: 0.6,
    materials: [
      { id: "rubber", label: "Rubber", multiplier: 1 },
      { id: "polymer", label: "Polymer", multiplier: 1.4 },
    ],
  },
  {
    slug: "trophies", productCode: "TRP", name: "Trophies",
    blurb: "Engraved plates in acrylic or brass.",
    minW: 50, maxW: 300, minH: 30, maxH: 200, defaultW: 150, defaultH: 80,
    inset: 4, basePrice: 250, ratePerCm2: 0.9,
    materials: [
      { id: "acrylic", label: "Acrylic", multiplier: 1 },
      { id: "brass", label: "Brass", multiplier: 2.2 },
    ],
  },
  {
    slug: "laser-cut", productCode: "LSR", name: "Laser-cut Work",
    blurb: "Custom laser-cut signs and shapes.",
    minW: 50, maxW: 600, minH: 50, maxH: 600, defaultW: 200, defaultH: 200,
    inset: 3, basePrice: 40, ratePerCm2: 0.15,
    materials: [
      { id: "mdf", label: "MDF", multiplier: 1 },
      { id: "acrylic", label: "Acrylic", multiplier: 1.6 },
    ],
  },
];

export const getProduct = (slug: string) => PRODUCTS.find(p => p.slug === slug);