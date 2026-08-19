/* ---------------------------------------------------------------------------
   works.js — SINGLE SOURCE OF TRUTH for every work item on the site.

   Adding a piece = adding one object to WORKS below. Nothing else is touched:
   sections, counts, filter chips, grids, playback and lightbox navigation all
   derive from this file at runtime.

   NOTE ON MODULE FORMAT
   ---------------------
   The spec sketched this file as `export const ...`. ES-module scripts are
   blocked by CORS when a page is opened straight off disk (file://), and the
   acceptance list requires index.html to work by double-clicking it. So this
   ships as a classic script that declares script-scope bindings (and mirrors
   them onto window). To move to ESM later, prefix both declarations with
   `export` and load with <script type="module">, then serve over http.

   FIELDS
   ------
   id        unique slug, also the lightbox key                (required)
   title     shown on the tile and in the lightbox             (required)
   client    omitted entirely for concept work — see §5        (optional)
   year      number                                            (optional)
   category  must match a CATEGORIES id                        (required)
   src       local file under vid/ — never a Drive/iframe embed(required)
   poster    local WebP under assets/posters/                  (optional)
   ratio     "16:9" | "9:16" | "1:1" | "4:5", default 16:9     (optional)
   role      credit line in the lightbox                       (optional)
   tools     array of strings                                  (optional)
   featured  sorts first inside its category                   (optional)
   concept   true => concept section only, badged, no client   (optional)

   Every field is handled gracefully when absent.
--------------------------------------------------------------------------- */

const CATEGORIES = [
  { id: "product-film", label: "AI Product Film",    blurb: "Generated product films and campaign cuts." },
  { id: "motion-ads",   label: "Motion Advertising", blurb: "Short-form advertising built for paid social." },
  { id: "fashion-3d",   label: "Fashion & 3D",       blurb: "Garment visualization and virtual try-on." },
  { id: "concept",      label: "Concept",            blurb: "Self-initiated exploration. Unaffiliated, unsolicited." }
];

/* PLACEHOLDER CATALOGUE — replace titles, years, credits and media with the
   real inventory before publishing. The shape is what matters here. */
const WORKS = [
  /* ------------------------------ product film ------------------------------ */
  {
    id: "sechi-01",
    title: "Sechi — Serum Launch",
    client: "Sechi",
    year: 2026,
    category: "product-film",
    src: "vid/sechi-01.mp4",
    poster: "assets/posters/sechi-01.webp",
    ratio: "9:16",
    role: "Direction, AI generation, edit",
    tools: ["Higgsfield", "After Effects"],
    featured: true
  },
  {
    id: "klara-01",
    title: "Klara — Everyday Cleanser",
    client: "Klara",
    year: 2025,
    category: "product-film",
    src: "vid/klara-01.mp4",
    poster: "assets/posters/klara-01.webp",
    ratio: "16:9",
    role: "Direction, AI generation, grade",
    tools: ["Runway", "DaVinci Resolve"],
    featured: true
  },
  {
    id: "sechi-02",
    title: "Sechi — Texture Study",
    client: "Sechi",
    year: 2025,
    category: "product-film",
    src: "vid/sechi-02.mp4",
    poster: "assets/posters/sechi-02.webp",
    ratio: "1:1",
    role: "Look development, edit",
    tools: ["Midjourney", "After Effects"]
  },
  {
    id: "curators-01",
    title: "Curators Lab — Ceramic Series",
    client: "Curators Lab",
    year: 2025,
    category: "product-film",
    src: "vid/curators-01.mp4",
    poster: "assets/posters/curators-01.webp",
    ratio: "4:5",
    role: "Direction, 3D, edit",
    tools: ["Blender", "After Effects"]
  },

  /* --------------------------- motion advertising --------------------------- */
  {
    id: "klara-02",
    title: "Klara — Paid Social Cutdown",
    client: "Klara",
    year: 2026,
    category: "motion-ads",
    src: "vid/klara-02.mp4",
    poster: "assets/posters/klara-02.webp",
    ratio: "9:16",
    role: "Concept, edit, sound",
    tools: ["After Effects", "Premiere Pro"],
    featured: true
  },
  {
    id: "curators-02",
    title: "Curators Lab — Launch Teaser",
    client: "Curators Lab",
    year: 2025,
    category: "motion-ads",
    src: "vid/curators-02.mp4",
    poster: "assets/posters/curators-02.webp",
    ratio: "9:16",
    role: "Direction, edit",
    tools: ["Runway", "Premiere Pro"]
  },
  {
    id: "sechi-03",
    title: "Sechi — Retail Bumper",
    client: "Sechi",
    year: 2025,
    category: "motion-ads",
    src: "vid/sechi-03.mp4",
    poster: "assets/posters/sechi-03.webp",
    ratio: "1:1",
    role: "Animation, edit",
    tools: ["After Effects"]
  },
  {
    id: "klara-03",
    title: "Klara — Story Sequence",
    client: "Klara",
    year: 2024,
    category: "motion-ads",
    src: "vid/klara-03.mp4",
    poster: "assets/posters/klara-03.webp",
    ratio: "9:16",
    role: "Concept, edit",
    tools: ["After Effects"]
  },

  /* ------------------------------ fashion & 3d ------------------------------ */
  {
    id: "curators-03",
    title: "Curators Lab — Knitwear Visualization",
    client: "Curators Lab",
    year: 2026,
    category: "fashion-3d",
    src: "vid/curators-03.mp4",
    poster: "assets/posters/curators-03.webp",
    ratio: "4:5",
    role: "Garment simulation, lookdev, render",
    tools: ["CLO 3D", "Blender"],
    featured: true
  },
  {
    id: "fashion-01",
    title: "Virtual Try-On Study",
    client: "Klara",
    year: 2025,
    category: "fashion-3d",
    src: "vid/fashion-01.mp4",
    poster: "assets/posters/fashion-01.webp",
    ratio: "9:16",
    role: "Simulation, compositing",
    tools: ["CLO 3D", "Nuke"]
  },
  {
    id: "fashion-02",
    title: "Drape Simulation Reel",
    client: "Curators Lab",
    year: 2024,
    category: "fashion-3d",
    src: "vid/fashion-02.mp4",
    poster: "assets/posters/fashion-02.webp",
    ratio: "16:9",
    role: "Simulation, render",
    tools: ["Marvelous Designer", "Blender"]
  },

  /* -------------------------------- concept --------------------------------- */
  /* Concept items carry no `client` field by design — see §5 of the brief. */
  {
    id: "concept-01",
    title: "Aurora — Fragrance Concept",
    year: 2026,
    category: "concept",
    src: "vid/concept-01.mp4",
    poster: "assets/posters/concept-01.webp",
    ratio: "9:16",
    role: "Self-initiated. Concept, generation, edit",
    tools: ["Higgsfield", "After Effects"],
    concept: true
  },
  {
    id: "concept-02",
    title: "Monolith — Device Concept",
    year: 2025,
    category: "concept",
    src: "vid/concept-02.mp4",
    poster: "assets/posters/concept-02.webp",
    ratio: "16:9",
    role: "Self-initiated. Concept, 3D, edit",
    tools: ["Blender", "After Effects"],
    concept: true
  },
  {
    id: "concept-03",
    title: "Citrus — Beverage Concept",
    year: 2025,
    category: "concept",
    src: "vid/concept-03.mp4",
    poster: "assets/posters/concept-03.webp",
    ratio: "1:1",
    role: "Self-initiated. Concept, generation",
    tools: ["Runway"],
    concept: true
  }
];

if (typeof window !== "undefined") {
  window.CATEGORIES = CATEGORIES;
  window.WORKS = WORKS;
}
