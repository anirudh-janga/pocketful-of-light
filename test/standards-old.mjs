// Figures from the real world that every place is measured against, with where
// each came from. In the game one unit is about three metres.
export const METRES = 3;
export const REAL = {
  // Rhaetian Railway, Switzerland: the Bernina line climbs up to 7% with ordinary wheels,
  // and its spiral viaduct at Brusio curves with a radius of 50 to 70 m.
  // https://en.wikipedia.org/wiki/Bernina_railway_line  https://en.wikipedia.org/wiki/Brusio_spiral_viaduct
  steepest: 0.07, tightest: 50,
  // Harbour lights at Dover: towers of 16 m (Knuckle) and 21 m (West Head).
  // https://lighthouseaccommodation.co.uk/listings/dover-harbour-lighthouses/  https://heritage.kent.gov.uk/Monument/MKE111955
  lighthouse: [15, 24],
  // Windmills: sails about 30 m across at Kinderdijk; the tallest, at Schiedam, is 33.3 m to the cap.
  // https://www.dutchnews.nl/2018/05/10-things-you-should-know-about-dutch-windmills/
  windmill: [12, 34], sails: [18, 30],
  // The Laxey Wheel, Isle of Man, the largest working waterwheel: 22.1 m across.
  // https://en.wikipedia.org/wiki/Laxey_Wheel
  waterwheel: [12, 23],
};
Object.assign(REAL, {
  // Borgund stave church: the nave alone is about 11 m from floor to ridge, and carries a tower above that.
  // https://en.wikipedia.org/wiki/Borgund_Stave_Church
  stavechurch: [13, 20],
  // The pagoda at Horyuji has five floors in 32.5 m, finial included. https://en.wikipedia.org/wiki/H%C5%8Dry%C5%AB-ji
  pagoda: [28, 46],
  // Durdle Door, a sea arch about 20 m high and 30 m wide. https://boutique-retreats.co.uk/guides/2139/durdle-door.html
  seaarch: [14, 26],
  // Neuschwanstein's highest tower stands 65 m above the ground.
  // https://www.guinnessworldrecords.com/world-records/517823-tallest-castle
  castle: [30, 66],
});
