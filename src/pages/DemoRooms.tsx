import { useState } from "react";
import { Expand, ArrowRight, Play } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useSectionLink } from "@/hooks/use-section-link";
import EmailGate from "@/components/EmailGate";

import suite7926 from "@/assets/model-suites/suite-7926.jpg";
import suite7927 from "@/assets/model-suites/suite-7927.jpg";
import suite7928 from "@/assets/model-suites/suite-7928.jpg";
import suite7929 from "@/assets/model-suites/suite-7929.jpg";
import suite7930 from "@/assets/model-suites/suite-7930.jpg";
import suite7931 from "@/assets/model-suites/suite-7931.jpg";
import suite7932Video from "@/assets/model-suites/suite-7932.mp4";
import suite7932Poster from "@/assets/model-suites/suite-7932-poster.jpg";
import suite7933Video from "@/assets/model-suites/suite-7933.mp4";
import suite7933Poster from "@/assets/model-suites/suite-7933-poster.jpg";
import suite7934Video from "@/assets/model-suites/suite-7934.mp4";
import suite7934Poster from "@/assets/model-suites/suite-7934-poster.jpg";
import suite7935Video from "@/assets/model-suites/suite-7935.mp4";
import suite7935Poster from "@/assets/model-suites/suite-7935-poster.jpg";
import suite7936 from "@/assets/model-suites/suite-7936.jpg";
import suite7937 from "@/assets/model-suites/suite-7937.jpg";
import suite7938 from "@/assets/model-suites/suite-7938.jpg";
import suite7939 from "@/assets/model-suites/suite-7939.jpg";
import suite7940Video from "@/assets/model-suites/suite-7940.mp4";
import suite7940Poster from "@/assets/model-suites/suite-7940-poster.jpg";
import suite7941Video from "@/assets/model-suites/suite-7941.mp4";
import suite7941Poster from "@/assets/model-suites/suite-7941-poster.jpg";
import suite7942 from "@/assets/model-suites/suite-7942.jpg";
import suite7943Video from "@/assets/model-suites/suite-7943.mp4";
import suite7943Poster from "@/assets/model-suites/suite-7943-poster.jpg";
import suite7944 from "@/assets/model-suites/suite-7944.jpg";
import suite7945 from "@/assets/model-suites/suite-7945.jpg";
import suite7946 from "@/assets/model-suites/suite-7946.jpg";
import suite7947 from "@/assets/model-suites/suite-7947.jpg";
import suite7948 from "@/assets/model-suites/suite-7948.jpg";
import suite7949 from "@/assets/model-suites/suite-7949.jpg";
import suite7950Video from "@/assets/model-suites/suite-7950.mp4";
import suite7950Poster from "@/assets/model-suites/suite-7950-poster.jpg";
import suite7951Video from "@/assets/model-suites/suite-7951.mp4";
import suite7951Poster from "@/assets/model-suites/suite-7951-poster.jpg";
import suite7952Video from "@/assets/model-suites/suite-7952.mp4";
import suite7952Poster from "@/assets/model-suites/suite-7952-poster.jpg";
import suite7953 from "@/assets/model-suites/suite-7953.jpg";

interface GalleryItem {
  type: "image" | "video";
  src: string;
  poster?: string; // still shown on the tile; the video only loads in the lightbox
  alt: string;
}

interface GalleryGroup {
  id: string;
  title: string;
  description: string;
  items: GalleryItem[];
}

const groups: GalleryGroup[] = [
  {
    id: "suite-one",
    title: "Model Suite One",
    description: "Two matching single beds, a reading chair by the window, a private kitchenette, and a bathroom with a walk-in shower.",
    items: [
      { type: "image", src: suite7926, alt: "Two single beds with green throws on a checkered rug beneath landscape wall art" },
      { type: "image", src: suite7931, alt: "Matching single beds, bedside lamp, and an olive accent chair with a gold pillow" },
      { type: "image", src: suite7927, alt: "Reading chair and round wood side table by the window, with gold medallion wall art" },
      { type: "image", src: suite7928, alt: "Dresser with a glass vase and decor beside the window seating area" },
      { type: "video", src: suite7932Video, poster: suite7932Poster, alt: "Video walkthrough from the dresser past the reading chair to the beds" },
      { type: "image", src: suite7930, alt: "Kitchenette with white cabinets, floating shelves, sink, cooktop, and mini fridge" },
      { type: "video", src: suite7933Video, poster: suite7933Poster, alt: "Video walkthrough of the kitchenette" },
      { type: "image", src: suite7929, alt: "Bathroom with sage shower curtains, pedestal sink, and towel rack" },
      { type: "video", src: suite7934Video, poster: suite7934Poster, alt: "Video of the bathroom sink, toilet, and shower" },
      { type: "video", src: suite7935Video, poster: suite7935Poster, alt: "Video of the walk-in shower with sage curtains" },
    ],
  },
  {
    id: "suite-two",
    title: "Model Suite Two",
    description: "A bed dressed in soft green linens, abstract art, a green sideboard, a private kitchenette, and a bathroom with a walk-in shower.",
    items: [
      { type: "image", src: suite7936, alt: "Bed with green bedding beneath abstract art, with an accent chair by the window" },
      { type: "image", src: suite7939, alt: "Green sideboard with orchids and vases beneath abstract wall art" },
      { type: "image", src: suite7937, alt: "Angled view of the green sideboard and wall art" },
      { type: "video", src: suite7940Video, poster: suite7940Poster, alt: "Video walkthrough past the green sideboard" },
      { type: "image", src: suite7938, alt: "Kitchenette with white cabinets, floating shelves, and sink beside a door" },
      { type: "video", src: suite7941Video, poster: suite7941Poster, alt: "Video walkthrough of the kitchenette" },
      { type: "image", src: suite7942, alt: "Bathroom with a tiled walk-in shower, pedestal sink, and towel bar" },
      { type: "video", src: suite7943Video, poster: suite7943Poster, alt: "Video of the bathroom and walk-in shower" },
    ],
  },
  {
    id: "suite-three",
    title: "Model Suite Three",
    description: "A crisp black-and-white palette with a chandelier, wall-mounted TV, tile floors, a private kitchenette, and a bathroom.",
    items: [
      { type: "image", src: suite7945, alt: "Bed with white bedding and a black throw under a chandelier, between matching nightstands" },
      { type: "image", src: suite7947, alt: "Bed framed by two nightstands with lamps and abstract art" },
      { type: "image", src: suite7946, alt: "Bed with a velvet accent chair and gold side table beside the window" },
      { type: "image", src: suite7944, alt: "Living area with wall-mounted TV, low white console, and accent chair on tile floors" },
      { type: "image", src: suite7949, alt: "Wall-mounted TV above a white console with lanterns and decor" },
      { type: "video", src: suite7950Video, poster: suite7950Poster, alt: "Video walkthrough from the living area to the bedroom" },
      { type: "image", src: suite7948, alt: "Kitchenette with white cabinets, floating shelves, microwave, and mini fridge" },
      { type: "video", src: suite7951Video, poster: suite7951Poster, alt: "Video walkthrough from the kitchenette to the bed" },
      { type: "image", src: suite7953, alt: "Bathroom with a tiled walk-in shower, pedestal sink, and arched mirror" },
      { type: "video", src: suite7952Video, poster: suite7952Poster, alt: "Video of the bathroom and tiled shower" },
    ],
  },
];

const previewPhotos = groups.flatMap((g) => g.items).filter((item) => item.type === "image").slice(0, 8);

const DemoRooms = () => {
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const goToSection = useSectionLink();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {/* Page header */}
      <section className="pt-32 pb-16 md:pt-40 md:pb-20 bg-primary">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <a
            href="/#contact"
            onClick={goToSection("contact")}
            className="inline-flex items-center gap-2 bg-accent text-nixon-dark font-heading text-xs md:text-sm tracking-[0.2em] uppercase px-4 py-2 rounded-full shadow-lg hover:bg-accent/90 transition-colors mb-6"
          >
            <span className="w-2 h-2 rounded-full bg-nixon-dark animate-pulse" />
            Now Leasing · Schedule a Tour
          </a>
          <p className="text-accent text-sm tracking-[0.3em] uppercase font-body mb-4">Gallery</p>
          <h1 className="heading-section text-primary-foreground mb-6">
            Inside Nixon Signature Estates
          </h1>
          <div className="gold-divider mb-8 mx-auto" />
          <p className="text-body-lg text-primary-foreground/70 max-w-2xl mx-auto">
            Real, unedited photos and video of our three furnished model suites — so you know
            exactly what to expect when you move in.
          </p>
        </div>
      </section>

      {/* Gallery groups (unlocked by subscribing) */}
      <EmailGate
        source="demo-rooms"
        title="See Every Model Suite"
        description="Subscribe to Nixon Signature Estates updates to unlock all three model suites, with photos and video walkthroughs."
        preview={
          <section className="section-padding bg-background">
            <div className="max-w-7xl mx-auto grid gap-4 md:gap-6 grid-cols-2 md:grid-cols-4">
              {previewPhotos.map((item) => (
                <img key={item.src} src={item.src} alt="" className="w-full aspect-[3/4] object-cover rounded-xl" />
              ))}
            </div>
          </section>
        }
      >
      {groups.map((group, i) => (
        <section
          key={group.id}
          id={group.id}
          className={`section-padding ${i % 2 === 0 ? "bg-background" : "bg-secondary"}`}
        >
          <div className="max-w-7xl mx-auto">
            <div className="mb-10">
              <h2 className="font-heading text-3xl text-foreground mb-2">{group.title}</h2>
              <p className="text-muted-foreground font-body">{group.description}</p>
            </div>
            <div className="grid gap-4 md:gap-6 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {group.items.map((item) => (
                <button
                  key={item.src}
                  onClick={() => setLightbox(item)}
                  aria-label={item.type === "video" ? `Play: ${item.alt}` : `Enlarge: ${item.alt}`}
                  className="group relative overflow-hidden rounded-xl block text-left aspect-[3/4] bg-nixon-dark"
                >
                  <img
                    src={item.poster ?? item.src}
                    alt={item.type === "video" ? "" : item.alt}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-nixon-dark/0 group-hover:bg-nixon-dark/30 transition-colors flex items-center justify-center">
                    {item.type === "video" ? (
                      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-nixon-dark/60 backdrop-blur-sm">
                        <Play className="h-6 w-6 text-primary-foreground translate-x-0.5" fill="currentColor" />
                      </span>
                    ) : (
                      <Expand className="h-6 w-6 text-primary-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      ))}
      </EmailGate>

      {/* Bottom CTA */}
      <section className="section-padding bg-primary">
        <div className="max-w-3xl mx-auto text-center px-6">
          <h2 className="heading-section text-primary-foreground mb-6">
            Like What You See?
          </h2>
          <p className="text-body-lg text-primary-foreground/70 mb-10">
            Suites are filling up. Schedule a tour or start your leasing application today
            and see Nixon Signature Estates in person.
          </p>
          <a
            href="/#contact"
            onClick={goToSection("contact")}
            className="inline-flex items-center gap-2 bg-accent hover:bg-accent/90 text-nixon-dark font-heading text-sm tracking-wider uppercase px-8 py-4 rounded-lg transition-colors"
          >
            Schedule a Tour
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <Footer />

      {/* Lightbox */}
      <Dialog open={!!lightbox} onOpenChange={(open) => !open && setLightbox(null)}>
        <DialogContent className="max-w-5xl w-[95vw] p-2 bg-nixon-dark border-none" aria-describedby={undefined}>
          <DialogTitle className="sr-only">{lightbox?.alt}</DialogTitle>
          {lightbox?.type === "video" ? (
            <video
              key={lightbox.src}
              src={lightbox.src}
              poster={lightbox.poster}
              controls
              autoPlay
              muted
              playsInline
              className="w-full h-auto max-h-[85vh] object-contain rounded-lg mx-auto"
            />
          ) : (
            lightbox && (
              <img
                src={lightbox.src}
                alt={lightbox.alt}
                className="w-full h-auto max-h-[85vh] object-contain rounded-lg mx-auto"
              />
            )
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DemoRooms;
