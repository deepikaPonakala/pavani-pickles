interface Review {
  id: string;
  name: string;
  location: string;
  favoriteJar: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
}

const REVIEWS: Review[] = [
  {
    id: 'rev-1',
    name: 'Ananya Ramachandran',
    location: 'Indiranagar, Bengaluru',
    favoriteJar: 'Boneless Mutton Pickle (1kg Jar)',
    rating: 5,
    date: 'Verified Buyer • 2 weeks ago',
    comment:
      'The Boneless Mutton pickle tastes just like my grandmother’s traditional recipe from Guntur! Succulent tender meat chunks, perfectly tempered whole cloves and black pepper, and the thick floating seal of wood-pressed gingelly oil kept it wonderfully fresh on my dining table for months. Already placing an order for the 1kg family jar again.',
    verified: true,
  },
  {
    id: 'rev-2',
    name: 'Kiran Kumar Reddy',
    location: 'Jubilee Hills, Hyderabad',
    favoriteJar: 'Traditional Aavakaya & Tangy Gongura (500g)',
    rating: 5,
    date: 'Verified Buyer • 3 weeks ago',
    comment:
      'Hands down the most authentic Aavakaya and Gongura pickle in town. The pungent punch of stone-ground mustard paired with fiery Guntur red chillies hits every single high note with hot steamed rice and ghee. The heavy glass jars arrived with sealed bubble-wrap and zero oil leak. Pure perfection.',
    verified: true,
  },
  {
    id: 'rev-3',
    name: 'Dr. Sunitha Venkatesh',
    location: 'Adyar, Chennai',
    favoriteJar: 'Pachi Maagayi & Coastal Prawn Pickle (500g)',
    rating: 5,
    date: 'Verified Buyer • 1 month ago',
    comment:
      'Clean ingredients, no chemical preservatives, and the authentic tartness of crisp Pachi Maagayi raw mango slices. The coastal prawn pickle is deeply aromatic with fried curry leaves and succulent prawns cured to perfection. Highly recommended for anyone craving homemade Andhra taste.',
    verified: true,
  },
];

export function CustomerReviews() {
  return (
    <section id="reviews" className="relative border-t border-amber-900/30 bg-stone-950 px-6 py-20">
      {/* Background radial glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-950/20 via-transparent to-transparent" />

      <div className="relative mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-950/60 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <span>⭐ Customer Testimonials</span>
            <span>•</span>
            <span>Real Andhra Taste</span>
          </div>

          <h2 className="mt-4 font-serif text-3xl font-bold text-amber-100 sm:text-4xl">
            Loved by Over 12,000+ Pickle Connoisseurs
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-stone-300">
            Sun-cured in ceramic martabans, hand-pounded in small kitchen batches, and delivered in
            heavy glass jars with leak-proof virgin oil seals.
          </p>

          {/* Social Proof Metric Bar */}
          <div className="mt-6 inline-flex flex-wrap items-center justify-center gap-6 rounded-2xl border border-stone-800 bg-stone-900/70 px-6 py-3 text-xs text-stone-300">
            <div className="flex items-center gap-2">
              <span className="text-base text-amber-400">★★★★★</span>
              <strong className="text-amber-200">4.92 / 5.0</strong>
              <span className="text-stone-400">(1,840+ Verified Reviews)</span>
            </div>
            <span className="hidden text-stone-600 sm:inline">•</span>
            <div className="flex items-center gap-1.5 text-emerald-400">
              <span>🛡️</span>
              <span>100% Zero Synthetic Vinegar</span>
            </div>
            <span className="hidden text-stone-600 sm:inline">•</span>
            <div className="flex items-center gap-1.5 text-amber-300">
              <span>🏺</span>
              <span>Glass-Safe Protective Transit</span>
            </div>
          </div>
        </div>

        {/* 3 Review Cards */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {REVIEWS.map((review) => (
            <div
              key={review.id}
              className="flex flex-col justify-between rounded-2xl border border-stone-800 bg-stone-900/70 p-6 shadow-xl transition-all duration-300 hover:border-amber-500/40 hover:bg-stone-900"
            >
              <div>
                {/* Rating Stars & Verified Chip */}
                <div className="flex items-center justify-between">
                  <div className="flex text-amber-400">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <span key={i} className="text-sm">
                        ★
                      </span>
                    ))}
                  </div>
                  {review.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-800/60">
                      ✓ Verified Buyer
                    </span>
                  )}
                </div>

                {/* Ordered Jar Tag */}
                <div className="mt-3.5 inline-block rounded-md bg-stone-950 px-2.5 py-1 text-xs font-medium text-amber-300/90 border border-stone-800">
                  🏺 {review.favoriteJar}
                </div>

                {/* Review Text */}
                <p className="mt-3 text-sm leading-relaxed text-stone-200">
                  &ldquo;{review.comment}&rdquo;
                </p>
              </div>

              {/* Reviewer Details */}
              <div className="mt-6 border-t border-stone-800/80 pt-4">
                <h4 className="font-serif font-bold text-white">{review.name}</h4>
                <p className="text-xs text-stone-400">{review.location}</p>
                <p className="mt-1 text-[11px] text-stone-500">{review.date}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
