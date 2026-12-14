/**
 * The suede care guide shown in the Care section of every product page (the
 * home page promises it: "How to brush, protect and dry suede, on every
 * product page"). General suede care, written in the brief's voice; each
 * product adds one line for its sole, panel or footbed (Product.careNote).
 */
export interface CareStep {
  title: string;
  text: string;
}

export const suedeCareGuide: readonly CareStep[] = [
  {
    title: "Brush",
    text: "Brush the suede when it is dry, with a soft suede brush, in one direction. It lifts the nap and removes dust. Rub dry marks gently with a suede eraser.",
  },
  {
    title: "Protect",
    text: "Before the first wear, spray an even coat of suede protector from about 20 cm and let it dry fully. Repeat after cleaning and every few weeks of regular wear.",
  },
  {
    title: "Water and stains",
    text: "Blot spills at once with a clean, dry cloth; do not rub. Let mud dry completely, then brush it off. Press cornflour onto a fresh oil mark, leave it for a few hours, then brush it away.",
  },
  {
    title: "Drying",
    text: "If the pair gets wet, fill it with plain paper and let it dry at room temperature, away from radiators, heaters and direct sun. Heat makes suede stiff. Brush the nap once it is dry.",
  },
  {
    title: "Storage",
    text: "Store the pair in a cool, dry place, in a breathable cotton bag rather than plastic, with shoe trees or paper inside to hold the shape.",
  },
];

/**
 * Care for the cork footbeds (Marlo and Tobin), as one more step on /care
 * (Phase 6a). General cork care, not tested on a real Halden material.
 */
export const corkCare: CareStep = {
  title: "Cork footbeds",
  text: "Wipe the footbed with a barely damp cloth and let it dry in the air. Keep cork out of long soaks and away from direct heat, which can dry it out and crack it.",
};
