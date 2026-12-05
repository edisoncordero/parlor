// Built-in question sets for Kia Quiz Race. Each is added once to a fresh or
// existing data file (tracked in db.seeded), so an admin can still edit or
// delete it, and it comes back after a host wipes the disk.
// answer = index of the correct choice.

const CAT = '2027 Sorento';
const Q = (id, q, choices, answer, explain) => ({ id, q, choices, answer, explain, cat: CAT });

export const BUILTIN_SETS = [
  {
    id: 'sorento-2027',
    name: '2027 Sorento',
    questions: [
      Q('sor27-01', 'Which feature is now STANDARD on the 2027 Sorento Hybrid & PHEV SX-Prestige?',
        ['Massaging rear seats', 'Head-Up Display', 'Rear-seat entertainment', 'Night vision camera'], 1,
        'The Head-Up Display is now standard on the 2027 Sorento Hybrid and PHEV SX-Prestige.'),
      Q('sor27-02', "What two things does the Sorento's Head-Up Display show the driver?",
        ['Weather and music', 'Fuel level and cabin temp', 'Tire pressure and oil life', 'Speed and turn-by-turn directions'], 3,
        'The Head-Up Display shows speed and turn-by-turn directions.'),
      Q('sor27-03', 'Which trim is NEW to the 2027 Sorento Hybrid lineup?',
        ['X-Pro SX-Prestige', 'X-Line EX AWD', 'LX Hybrid', 'SX Turbo'], 1,
        'The X-Line EX AWD is new to the 2027 Sorento Hybrid lineup.'),
      Q('sor27-04', 'What does the new X-Line EX Hybrid add over the regular EX?',
        ['A bigger battery', '4,500 lb towing', 'Gloss-black wheels and exterior accents', 'Standard Head-Up Display'], 2,
        'The X-Line EX Hybrid adds gloss-black wheels and exterior accents.'),
      Q('sor27-05', 'True or false: for 2027, the Sorento Plug-in Hybrid comes in only ONE trim, X-Line SX-Prestige AWD.',
        ['True', 'False'], 0,
        'True. The 2027 Sorento PHEV comes only as the X-Line SX-Prestige AWD.'),
      Q('sor27-06', 'Starting MSRP of the 2027 Sorento Hybrid EX FWD (excl. destination)?',
        ['$39,090', '$35,490', '$42,490', '$47,590'], 0,
        'The 2027 Sorento Hybrid EX FWD starts at $39,090, excluding destination.'),
      Q('sor27-07', 'Which new color replaces Jungle Green on the 2027 gas Sorento?',
        ['Pale Gray', 'Wolf Gray', 'Jade Black Green', 'Midnight Lake Blue'], 2,
        'Jade Black Green replaces Jungle Green on the 2027 gas Sorento.'),
      Q('sor27-08', 'On the 2027 Sorento Hybrid and PHEV, Pale Gray replaces which color?',
        ['Ebony Black', 'Steel Gray', 'Everlasting Silver', 'Glacial White Pearl'], 1,
        'Pale Gray replaces Steel Gray on the 2027 Sorento Hybrid and PHEV.'),
      Q('sor27-09', 'Up to how many MPG combined does the Sorento Hybrid EX FWD get (EPA-est.)?',
        ['26 MPG', '37 MPG', '42 MPG', '31 MPG'], 1,
        'The Sorento Hybrid EX FWD gets up to 37 MPG combined (EPA-est.).'),
      Q('sor27-10', 'Horsepower of the 2.5L turbo in the gas Sorento EX and above?',
        ['186 hp', '261 hp', '232 hp', '274 hp'], 3,
        'The 2.5L turbo in the gas Sorento EX and above makes 274 hp.'),
      Q('sor27-11', 'Which Sorento trim tows up to 4,500 lbs (with proper equipment)?',
        ['X-Pro SX-Prestige AWD', 'LX', 'Hybrid EX FWD', 'S AWD'], 0,
        'The X-Pro SX-Prestige AWD tows up to 4,500 lbs with proper equipment.'),
      Q('sor27-12', 'True or false: the Kia 10-year/100,000-mile Limited Warranty on Sorento hybrids includes the hybrid battery pack.',
        ['True', 'False'], 0,
        'True. The 10-year/100,000-mile Limited Warranty covers the hybrid battery pack.'),
    ],
  },
];
