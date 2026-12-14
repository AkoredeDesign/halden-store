import type { ColourHandle, EuSize, ProductHandle, Review, ReviewFit, ReviewRating } from "@/types";

/**
 * SAMPLE REVIEWS (Phase 5). Intentional sample content for a concept store
 * (PLACEHOLDERS.md): invented reviewers (first name plus initial, shown with
 * illustrated initials, never a photo), invented text, labelled "Sample
 * reviews, concept store" wherever they show. No review or rating markup is
 * ever generated from them, and nothing here is a claim about a real customer.
 *
 * The text keeps to catalogue facts (src/data/products.ts) and the fit notes:
 * Merrow runs small (size up if between sizes), Soren runs slightly large,
 * Marlo runs narrow; the others are true to size. 70 reviews, 8 to 10 per
 * product. Dates are days before a fixed sample date, so they never move and
 * screenshots stay stable. Averages, counts and distributions are computed by
 * the selectors in src/lib/reviews.ts, never written down here.
 * Checked by tests/e2e/reviews.spec.ts ("sample review data").
 */

/** Every review date is counted back from this day (never from "today"). */
export const REVIEWS_SAMPLE_DATE = "2026-12-01";

/** Reviews are spread over this many days before the sample date (about 8 months). */
export const REVIEWS_SPAN_DAYS = 243;

type Seed = [
  rating: ReviewRating,
  title: string,
  body: string,
  reviewer: string,
  daysAgo: number,
  size: EuSize,
  fit: ReviewFit,
  colour: ColourHandle,
  helpfulBase: number,
];

const TTS: ReviewFit = "true-to-size";
const SMALL: ReviewFit = "runs-small";
const LARGE: ReviewFit = "runs-large";

const seeds: Record<ProductHandle, readonly Seed[]> = {
  ashby: [
    [5, "My everyday pair now", "Soft suede from the first wear and the gum cupsole has a good amount of give. I wear my usual 43 and it fits as expected.", "Tomas R.", 12, "43", TTS, "stone", 18],
    [5, "Clean and easy to wear", "The cream heel tab is a small detail but it lifts the whole shoe. Comfortable on long walking days.", "Femi A.", 34, "42", TTS, "sand", 11],
    [4, "Good shoe, brush it often", "Stone shows dust more than I expected, so I keep a suede brush by the door. A quick brush and it looks fresh again. Fit is true to size.", "Daniel K.", 51, "44", TTS, "stone", 14],
    [5, "Comfortable from day one", "No break-in time at all. The cupsole is firm at the edge and cushioned underfoot. Bought the espresso for autumn.", "Marco B.", 77, "42", TTS, "espresso", 9],
    [4, "Slightly snug at the toe", "I have a wider forefoot and found my usual size a little snug for the first week. It eased after that. Suede quality is good.", "Kwame O.", 96, "44", SMALL, "sand", 7],
    [3, "Nice, but the sole is heavy", "The suede is lovely and it fits well. The gum cupsole is heavier than I am used to, which I notice by the end of the day.", "Jonas L.", 118, "41", TTS, "stone", 5],
    [5, "Second pair", "Bought sand last spring and stone this time. Both have held up well with a protector spray before the first wear.", "Ravi P.", 141, "43", TTS, "stone", 12],
    [4, "Smart enough for the office", "Works with chinos and with darker trousers. True to size. I would like a second set of laces in the box.", "Henrik V.", 163, "45", TTS, "espresso", 4],
    [1, "Marked in the rain", "Got caught in a heavy shower before I had treated them and the suede has dark patches that did not fully brush out. Treat them first.", "Oliver S.", 190, "42", TTS, "sand", 16],
    [5, "Room for thicker socks", "Roomy enough in the length for wool socks in winter without feeling loose in summer. I went one size up from my usual for the socks and it is slightly long; my usual size would have been right.", "Luca M.", 226, "44", LARGE, "espresso", 3],
  ],
  calder: [
    [5, "Simple and well made", "Tonal stitching is neat and even, and the white cupsole looks clean with everything. True to size.", "Samir H.", 9, "42", TTS, "sand", 13],
    [4, "Good value suede court shoe", "Comfortable straight away. The suede is a little thinner than on the pricier pairs but it feels well put together.", "Pieter D.", 40, "43", TTS, "espresso", 8],
    [4, "Light and comfortable", "Lighter than it looks. I walk to work in them most days. My usual 44 fits well.", "Aaron W.", 66, "44", TTS, "sand", 6],
    [5, "Espresso is a good colour", "Dark enough to hide scuffs, and the white sole gives it some contrast. No break-in needed.", "Mateo G.", 88, "41", TTS, "espresso", 10],
    [3, "White sole needs care", "The sole marks easily. A damp cloth with mild soap gets most of it off, but it takes regular attention.", "Callum F.", 122, "42", TTS, "sand", 9],
    [4, "Neat everyday shoe", "Fits true to size with a medium width. The heel holds well and does not slip.", "Idris B.", 150, "45", TTS, "espresso", 5],
    [5, "Bought for travel", "Packs flat enough and goes with both shorts and trousers. The suede has stayed soft after a few months.", "Niko T.", 184, "43", TTS, "sand", 7],
    [2, "Too tight across the top", "I have a high instep and the fit across the top was tight in my usual size. I returned them for a size up, which was better in width but long in the toe.", "Ewan J.", 219, "42", SMALL, "espresso", 11],
  ],
  merrow: [
    [5, "Size up and it is right", "The note says size up if between sizes, and I did. EU 44 instead of 43 fits well. The leather side panel is a nice detail.", "Hugo C.", 15, "44", SMALL, "stone", 21],
    [4, "Snug, as described", "My usual size is snug at first. It loosened a little over two weeks. If you are between sizes, go up.", "Bram V.", 38, "43", SMALL, "sand", 15],
    [5, "The side panel makes it", "The cream leather panel against the stone suede looks smart without being loud. Gum sole grips well on wet pavements.", "Felix N.", 59, "42", TTS, "stone", 8],
    [4, "Well made", "Stitching is tidy and the leather panel wipes clean with a dry cloth. Runs slightly small; I went up one.", "Arjun S.", 83, "45", SMALL, "sand", 6],
    [3, "Narrow for me", "Even a size up it is a close fit across the widest part of my foot. Comfortable enough for a few hours at a time.", "Leon H.", 109, "44", SMALL, "stone", 9],
    [5, "Comfortable after a week", "A week of short wears and it shaped to my foot. I would buy it again in sand.", "Theo M.", 137, "43", TTS, "stone", 4],
    [4, "Good court shoe, check the size", "Ordered my usual 42, swapped for 43 under the free size exchange. The 43 is right.", "Rafael C.", 168, "43", SMALL, "sand", 12],
    [2, "Panel rubs at first", "The edge of the leather panel pressed on my little toe for the first few wears. It has softened, but it took a while.", "Jun W.", 197, "41", SMALL, "stone", 7],
    [5, "Looks good with everything", "Wear it with jeans and with chinos. True to size for me, although I have narrow feet.", "Emeka N.", 233, "42", TTS, "sand", 3],
  ],
  ellis: [
    [5, "A loafer I can walk in", "The light chunky sole makes a real difference. I can walk across town without sore feet. True to size.", "Anders P.", 6, "43", TTS, "espresso", 19],
    [5, "Leather lining feels good", "Smooth leather inside, so it is comfortable without socks. The suede on the espresso pair is rich in colour.", "Milo R.", 29, "42", TTS, "espresso", 12],
    [4, "Short break-in", "Stiff at the heel for the first three or four wears, then comfortable. Worth the few days.", "Simon K.", 54, "44", TTS, "sand", 14],
    [4, "Smart and soft", "Wore them to a wedding and then all week after. Sand marks quickly, so I use the protector spray.", "Yusuf A.", 79, "43", TTS, "sand", 6],
    [3, "Fit is fine, sole is tall", "Good fit and good lining. The sole is taller than I expected for a penny loafer, which is a matter of taste.", "Gareth L.", 106, "45", TTS, "sand", 5],
    [5, "Holds its shape", "Months of regular wear and the suede has kept its shape. I brush it weekly.", "Stefan B.", 131, "42", TTS, "espresso", 8],
    [2, "Heel rubbed for two weeks", "The break-in took longer than I hoped. Plasters for two weeks before the heel softened. Fine now, but plan for it.", "Ivo D.", 160, "43", SMALL, "sand", 17],
    [4, "Slightly loose at the heel", "Very slight heel slip in my usual size. A thin insole fixed it. The leather lining is comfortable.", "Ade O.", 192, "44", LARGE, "espresso", 4],
    [5, "Polished but relaxed", "Dresses up an ordinary outfit. True to size and comfortable from the first week.", "Owen P.", 228, "41", TTS, "sand", 2],
  ],
  soren: [
    [5, "Size down, as the note says", "I sized down from 44 to 43 as suggested and it is right. The unlined suede is soft against the foot.", "Paolo F.", 11, "43", LARGE, "sand", 20],
    [4, "Soft and flexible", "The flexible sole bends with the foot, a lot like a slipper. Runs a little large; I went down one.", "Kenji T.", 36, "42", LARGE, "stone", 13],
    [4, "Good for summer", "Unlined, so it stays cool. I wear it without socks. Slightly roomy in my usual size, but a thin insole sorted it.", "Rory M.", 62, "44", LARGE, "espresso", 9],
    [5, "Leather footbed is comfortable", "The soft leather footbed is what I like most. It feels moulded to my foot after a month. Sized down one.", "Dev S.", 90, "41", LARGE, "sand", 11],
    [2, "Too big in my usual size", "Ordered my normal 43 and my heel lifted with every step. The fit note was right; I should have sized down.", "Marcus E.", 117, "43", LARGE, "stone", 15],
    [4, "Light and easy", "Very light to wear and easy to slip on. I am between sizes and took the smaller one, which fits well.", "Tobias W.", 145, "42", TTS, "espresso", 6],
    [3, "Comfortable, less structured", "Comfortable, but without a lining it has less structure than my other loafers. It suits a relaxed outfit.", "Joel N.", 171, "45", TTS, "sand", 4],
    [5, "Packs into a bag", "Flexible enough to fold into a weekend bag. Stone colour goes with linen and denim.", "Andre L.", 204, "44", LARGE, "stone", 7],
    [4, "Softened quickly", "No break-in to speak of. It fits true to size for me, though I have a wide foot.", "Elias F.", 238, "43", TTS, "espresso", 3],
  ],
  quay: [
    [4, "Platform without the weight", "The thick white platform sole looks heavy but it is lighter than expected. True to size.", "Sami K.", 18, "43", TTS, "stone", 12],
    [5, "Stands out in a good way", "Stone suede on a white sole is a clean look. Comfortable for a full day on my feet.", "Lucas D.", 44, "42", TTS, "stone", 10],
    [3, "Takes getting used to", "The platform changes how you walk for the first few days. Fit and suede are good.", "Nathan B.", 70, "44", TTS, "espresso", 8],
    [4, "Good fit, sole needs cleaning", "True to size. The white sole picks up marks, so I wipe it down with a damp cloth and mild soap every few wears.", "Ben H.", 99, "45", TTS, "stone", 9],
    [5, "Comfortable loafer", "More cushioned than a classic loafer thanks to the thick sole. I wear the espresso most days.", "Malik J.", 126, "42", TTS, "espresso", 7],
    [1, "Not for me", "The sole is too tall for my taste and it felt unstable on stairs. Sent them back. The suede itself was nice.", "Chris V.", 158, "43", TTS, "stone", 14],
    [4, "Slightly long", "Fits well across the foot, slightly long in the toe. I could have gone down if I were between sizes.", "Adam P.", 188, "44", LARGE, "espresso", 4],
    [5, "Easy to wear", "Slip on, walk all day. Suede has stayed soft with a monthly brush.", "Viktor S.", 221, "41", TTS, "stone", 5],
  ],
  marlo: [
    [5, "Cork footbed moulds to your foot", "The moulded cork footbed takes a week or so to settle and then it is very comfortable. My feet are narrow and my usual size is right.", "Tariq M.", 8, "42", TTS, "sand", 22],
    [4, "Size up for wide feet", "As the note says, it runs narrow. I have average width feet and went up one. The brass buckles adjust well.", "Jakob R.", 31, "44", SMALL, "espresso", 16],
    [4, "Good summer sandal", "Suede straps are soft and the buckles hold. Narrow fit; with a size up it is comfortable.", "Ali H.", 57, "43", SMALL, "sand", 9],
    [3, "Straps are tight", "Even on the last hole the straps are close across the top of my foot. The cork footbed is comfortable.", "Erik S.", 84, "45", SMALL, "espresso", 11],
    [5, "Wear them all summer", "Wore them almost every day from May to September. Kept the cork footbed dry and it still looks good.", "Nico P.", 112, "43", TTS, "sand", 8],
    [1, "Too narrow", "My feet are wide and these did not work, even after trying a size up. Returned them.", "Omar F.", 139, "44", SMALL, "espresso", 13],
    [4, "Break-in is short", "A few days for the cork to shape to my foot. The brass buckles look good against the sand suede.", "Liam C.", 166, "42", TTS, "sand", 5],
    [5, "Comfortable and simple", "Two straps, cork, suede. Narrow fit, so I sized up as suggested and it fits well.", "Hamid A.", 199, "43", SMALL, "sand", 6],
    [2, "Footbed felt hard at first", "The cork felt hard for the first two weeks. Better now, but it took longer than I expected. Runs narrow.", "Patrick O.", 236, "42", SMALL, "espresso", 7],
  ],
  tobin: [
    [5, "Easy clog for every day", "Slip on, buckle once, done. The cork footbed is supportive and the dark rubber outsole grips well. True to size.", "Fabian G.", 14, "43", TTS, "sand", 17],
    [5, "Comfortable from the start", "No real break-in. The cork footbed shaped to my foot within a few days.", "Mika J.", 42, "42", TTS, "stone", 10],
    [4, "Good around the house and out", "I wear them for short trips out and around the house. The buckle lets me adjust for thicker socks.", "Duncan W.", 68, "44", TTS, "sand", 8],
    [5, "Stone suede is lovely", "Stone looks good with everything. I treated the suede before wearing and it has kept clean.", "Lars E.", 93, "43", TTS, "stone", 6],
    [4, "A little roomy", "Slightly roomy at the heel, which is normal for a clog. Fine with the buckle done up.", "Teo B.", 121, "45", LARGE, "sand", 5],
    [3, "Keep it dry", "Got the cork footbed wet on a rainy day and it took a while to dry. Comfortable otherwise. True to size.", "Ruben A.", 152, "42", TTS, "stone", 9],
    [5, "Second pair, other colour", "Liked the sand so much that I bought the stone as well. Same size, same fit.", "Kofi D.", 186, "44", TTS, "stone", 4],
    [4, "Supportive", "Good arch support from the cork. I would like the outsole a little thicker for long walks.", "Isaac N.", 224, "41", TTS, "sand", 3],
  ],
};

const DAY_MS = 86_400_000;

function dateBefore(daysAgo: number): string {
  const sample = Date.parse(`${REVIEWS_SAMPLE_DATE}T00:00:00Z`);
  return new Date(sample - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

/** All sample reviews, grouped by product in catalogue order. */
export const reviews: readonly Review[] = (Object.keys(seeds) as ProductHandle[]).flatMap((handle) =>
  seeds[handle].map(([rating, title, body, reviewer, daysAgo, size, fit, colour, helpfulBase], index) => ({
    id: `${handle}-${String(index + 1).padStart(2, "0")}`,
    productHandle: handle,
    rating,
    title,
    body,
    reviewer,
    date: dateBefore(daysAgo),
    size,
    fit,
    colour,
    helpfulBase,
  })),
);

export function getReviews(handle: ProductHandle): readonly Review[] {
  return reviews.filter((review) => review.productHandle === handle);
}
