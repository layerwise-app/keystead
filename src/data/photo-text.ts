/** Number of the photo each home opens with. Homes not listed use photo 1. */
export const COVERS: Record<string, number> = {
  'assembly-first-floor': 3,
  'beacon-track': 6,
  'belvedere-villa': 2,
  'lampwick-street': 6,
  'pebble-road': 6
};

/** Alt text and caption for every photo in `public/photos`, in order. */
export const PHOTO_TEXT: Record<string, [alt: string, caption: string][]> =
  {
  "oven-lane-studio": [
    [
      "Bed beside a wide leaded window, screened from the sitting area by a white glazed panel",
      "Sleeping corner"
    ],
    [
      "White kitchen run with open shelves, wooden worktop and folding shutters",
      "Kitchen wall"
    ],
    [
      "Deep timber sill under a full-width leaded window looking into bare trees",
      "The long window"
    ],
    [
      "Tan sofa, low bench and round rug in the sitting corner",
      "Sitting corner"
    ],
    [
      "Kitchen island with a dark wood top in front of a slatted screen",
      "Island"
    ],
    [
      "Corner shop with grey shutters on a paved lane, plaster worn to the stone",
      "Oven Lane, after the bakery shuts at 2"
    ]
  ],
  "drovers-cottage": [
    [
      "Dark timber gable with a white window above a rendered ground floor, flowers in front",
      "From the garden"
    ],
    [
      "Long low kitchen under a window with wooden shutters, table to the right, wide pine boards",
      "Kitchen"
    ],
    [
      "Dining table between 2 windows with floor-length linen curtains",
      "Table by the windows"
    ],
    [
      "Armchair with a sheepskin beside a small iron stove and a pine-boarded wall",
      "Stove corner"
    ],
    [
      "Window framed by 2 stripped tree trunks, with a ladder used as a towel rail",
      "Trunk posts"
    ],
    [
      "Log store built into the wall beside a boarded pine partition",
      "Log store"
    ]
  ],
  "dye-house-loft": [
    [
      "Green wall with a buttoned leather armchair and a writing desk by the window",
      "Study end"
    ],
    [
      "Teal armchair in a corner between 2 tall windows with stone sills",
      "Corner windows"
    ],
    [
      "Brick pier dividing the loft, with a second dark green room beyond in low sun",
      "Through to the second room"
    ],
    [
      "Dark desk with a globe under a tall window",
      "Desk"
    ],
    [
      "Mesh-lined wall and tall window with a blue bench below",
      "Mesh wall"
    ],
    [
      "Red brick warehouses in a row along a narrow waterway",
      "The Dye House from the footbridge"
    ]
  ],
  "millrace-apartment": [
    [
      "Low bed in a panelled white room with sun coming through a large window",
      "Sleeping end"
    ],
    [
      "White kitchen with an island and a round-shouldered fridge against painted brick",
      "Kitchen"
    ],
    [
      "Wide window with a view over trees to low hills",
      "View upriver"
    ],
    [
      "Dark sofa against a wall of bare, mottled plaster",
      "Bare plaster wall"
    ],
    [
      "Sun through floor-to-ceiling voile onto pale boards",
      "South window"
    ],
    [
      "Brick mill building with large steel windows directly above the water",
      "Millrace from the water"
    ]
  ],
  "assembly-first-floor": [
    [
      "Rose velvet sofa and a small chandelier in a white panelled room",
      "Drawing room"
    ],
    [
      "Bay with full-height windows and pink curtains",
      "Bay window"
    ],
    [
      "Blue curved sofa against panelling, sun across the floor",
      "Garden end"
    ],
    [
      "Pair of tall windows with voile between panelled walls",
      "Second bay"
    ],
    [
      "Brown curtain screening the passage, dried pampas grass in a jar",
      "Curtained passage"
    ],
    [
      "Pink and cream town palace with a carved stone doorway on a paved square",
      "Assembly Street"
    ]
  ],
  "exchange-place": [
    [
      "Pale chaise longue in front of a plain white fireplace with mirrors on both sides",
      "Fireplace wall"
    ],
    [
      "Panelled wall with a glazed door open to daylight, dark boards",
      "Balcony door"
    ],
    [
      "Far end of the room with plants, a folding screen and a square column",
      "Garden-side end"
    ],
    [
      "Wall of raw brushed plaster with a grey door at the end",
      "Plaster wall"
    ],
    [
      "Second glazed door between moulded panels",
      "Second balcony door"
    ],
    [
      "Long stone facade with shutters and balconies facing a square",
      "Exchange Place"
    ]
  ],
  "fallow-farmhouse": [
    [
      "Brick farmhouse with a tall chimney behind a full summer garden",
      "From the lower garden"
    ],
    [
      "Long sitting room with a wall of windows onto the lawn",
      "Garden room"
    ],
    [
      "Exposed stone wall and dark plank door at the end of the garden room",
      "Old outside wall"
    ],
    [
      "Evening room with cream sofas around a rug on a parquet floor",
      "Evening room"
    ],
    [
      "Bedroom with 2 beds and duck prints on the wall",
      "South bedroom"
    ],
    [
      "Bedroom fireplace with a tea tray in front",
      "Bedroom fireplace"
    ],
    [
      "Stone washstand with a wood-framed mirror",
      "Washroom"
    ]
  ],
  "pebble-road": [
    [
      "Sliding doors open to a deep tiled balcony with the sea beyond",
      "Balcony doors"
    ],
    [
      "Double bed with red cushions beside the balcony doors",
      "Sleeping side"
    ],
    [
      "Writing desk under a dark framed mirror, with a small fridge beside it",
      "Desk and kitchenette"
    ],
    [
      "Entrance with a round mirror, armchair and built-in wardrobes",
      "Entrance"
    ],
    [
      "Grey chaise under a large wall clock",
      "Sitting side"
    ],
    [
      "White house with outside stairs and verandas on a granite outcrop",
      "The house on Pebble Road"
    ]
  ],
  "belvedere-villa": [
    [
      "Pink stucco villa with a curved bay, dark roof and flagpole",
      "Garden front"
    ],
    [
      "Long reception room with 3 tall windows, gold curtains and tiled floor",
      "Great room"
    ],
    [
      "Sitting room papered in green flowers, double doors open to the next room",
      "Paper room"
    ],
    [
      "Vaulted entrance hall with a carved double door and palms",
      "Entrance hall"
    ],
    [
      "View through white double doors into the lit great room",
      "Hall to great room"
    ],
    [
      "Triple window onto a loggia with a fan-shaped screen",
      "Loggia window"
    ]
  ],
  "tern-close": [
    [
      "Low cream house with a grey roof at the end of a drive under big trees",
      "From the drive"
    ],
    [
      "Front door standing open between 2 narrow windows, sun on the tiles",
      "Front door"
    ],
    [
      "Compact wooden kitchen with a dark worktop and a window over the sink",
      "Kitchen"
    ],
    [
      "Empty corner room with windows on 2 sides",
      "Living room corner"
    ],
    [
      "Doorway into an empty bedroom",
      "Second bedroom"
    ],
    [
      "Kitchen counter beside the door to the back bedroom",
      "Kitchen and back bedroom"
    ]
  ],
  "customs-walk": [
    [
      "Double bed set between dark built-in cupboards with a mirror behind",
      "Bed alcove"
    ],
    [
      "2 tall windows behind voile and grey curtains",
      "North windows"
    ],
    [
      "Desk with a lamp beneath a wall screen on quilted-pattern wallpaper",
      "Desk wall"
    ],
    [
      "Entrance with a green abstract picture between the front door and a frosted glass door",
      "Entrance"
    ],
    [
      "Lime green chair beside the desk and window",
      "Reading chair"
    ],
    [
      "Yellow modern building around a paved court with benches",
      "The court on Customs Walk"
    ]
  ],
  "beacon-track": [
    [
      "Sliding doors to a terrace above a long view of water and hills",
      "Terrace doors"
    ],
    [
      "Dark wood dining table beside a big window onto the garden",
      "Dining table"
    ],
    [
      "View from the table back through the sitting area to the kitchen",
      "Through to the kitchen"
    ],
    [
      "Cream washstand and bath in a white tiled bathroom",
      "Bathroom"
    ],
    [
      "Raised corner bath with a hand shower",
      "Bath"
    ],
    [
      "Creeper-covered house wall with blue-framed windows and a cypress",
      "Garden side"
    ]
  ],
  "quince-street": [
    [
      "Dark brick terraced house with a yellow front door and white sash windows",
      "14 Quince Street"
    ],
    [
      "Empty room with a wide window onto a brick yard, sun across the wall",
      "Yard window"
    ],
    [
      "Opening with a timber rail looking up to the kitchen half a floor above",
      "Up to the kitchen"
    ],
    [
      "Dark front door with a pair of wall lamps and pale wood floor",
      "Front door"
    ],
    [
      "Bare white corner with window-shaped sunlight",
      "West corner"
    ],
    [
      "Opening to the inner hall beside the stairs",
      "Inner hall"
    ]
  ],
  "lampwick-street": [
    [
      "Sitting room with terrazzo floor, dark blue sofa and an arched wooden garden door",
      "Garden door"
    ],
    [
      "Long room with a marble-topped sideboard, gilt mirror and terrazzo",
      "The long room"
    ],
    [
      "Blue corner sofa and a fringed standard lamp",
      "Sofa corner"
    ],
    [
      "2 brown leather chairs at a small table with a green cloth",
      "Card table"
    ],
    [
      "Sideboard with blue bottles under a gilt mirror",
      "Sideboard"
    ],
    [
      "Terracotta house with green shutters at the end of a cobbled court",
      "The court off Lampwick Street"
    ]
  ],
  "signal-steps": [
    [
      "Bright blue corner room with 3 tall windows and green velvet curtains",
      "Corner room"
    ],
    [
      "Ink-coloured sitting room with a pale buttoned sofa and a banana plant",
      "Ink room"
    ],
    [
      "Black leather lounge chair beside a full-height window",
      "Street window"
    ],
    [
      "Gilt mirror and chandelier against a blue wall with worn gold leaf",
      "Gold leaf wall"
    ],
    [
      "Tall painted double doors in the dark sitting room",
      "Double doors"
    ],
    [
      "Stone doorway and stepped lane crowded with plants in red pots",
      "Signal Steps"
    ]
  ],
  "netmakers-court": [
    [
      "Modern brick and white apartment buildings with balconies beside a marina",
      "Netmakers Court from the quay"
    ],
    [
      "Empty room with balcony doors, dark curtains and a grid-patterned wall",
      "Living room"
    ],
    [
      "Marbled plaster wall with 5 small colored glass tiles",
      "Glass tiles"
    ],
    [
      "Bedroom with double doors onto an enclosed balcony",
      "Bedroom"
    ],
    [
      "Bedroom corner with leaf-patterned paper",
      "Bedroom paper"
    ],
    [
      "Bath under a roof window in a grey tiled bathroom",
      "Bathroom"
    ],
    [
      "Walk-in shower and basin with a mirrored cabinet",
      "Shower"
    ]
  ],
  "bracken-lodge": [
    [
      "Long low brick lodge with a shingle roof behind flower beds and iron railings",
      "From the lane"
    ],
    [
      "Covered brick veranda with a built-in grill, open to lawn and trees",
      "Veranda"
    ],
    [
      "Galley kitchen in light wood with a breakfast bar and rattan stools",
      "Kitchen"
    ],
    [
      "Sliding doors to the deck with sunlit hills beyond",
      "Deck doors"
    ],
    [
      "Deep sofa made up as a daybed under a blind",
      "Daybed"
    ],
    [
      "Timber back door set in brown brick, opening on the garden",
      "Back door"
    ],
    [
      "Louvered light wood kitchen cupboards on a tiled floor",
      "Kitchen cupboards"
    ],
    [
      "Sliding glass door onto a timber deck, with hills in evening light",
      "Onto the deck"
    ]
  ],
  "the-exchange-tower": [
    [
      "Grey corner sofa and round gold table in front of full-height glazing",
      "Living room"
    ],
    [
      "Open living and dining room with a concrete ceiling and glass on 2 sides",
      "Living and dining"
    ],
    [
      "Bedroom with a black wall and a full-height window over the office district",
      "Bedroom"
    ],
    [
      "Round gold table and velvet stool on a patterned rug beside a concrete column",
      "Reading corner"
    ],
    [
      "Bed with grey linen and brass wall lamps against a black wall",
      "Bedroom, door side"
    ],
    [
      "Ribbed concrete tower against blue sky and cloud",
      "The tower from Tollgate Avenue"
    ]
  ],
  "guide-lantern-hill": [
    [
      "Yellow houses with green shutters stepping down to a small harbor and the open sea",
      "Above the old slip"
    ],
    [
      "Pink, orange and green houses around a small paved square",
      "Lamp Square on a wet morning"
    ]
  ],
  "guide-ropewalk": [
    [
      "Paved street between brick and plaster houses with washing strung across",
      "Chandlers Stair, morning"
    ],
    [
      "Low sun down a narrow stone street",
      "Looking west at 5 o’clock"
    ]
  ],
  "guide-weir-end": [
    [
      "Red brick warehouses facing each other across a still canal",
      "The Millrace"
    ],
    [
      "Narrowboats moored in a basin with apartment buildings behind",
      "Lower basin"
    ]
  ],
  "guide-sandmartin-bay": [
    [
      "Long pale beach curving away below rocky ground",
      "The bay from the rocks"
    ],
    [
      "Sailing boats on dark blue water behind a chain rail",
      "Moorings at the west end"
    ]
  ],
  "guide-upper-fallow": [
    [
      "Green and gold fields rolling to low hills under a pale sky",
      "Fields above Fallow Lane"
    ],
    [
      "White cottages behind stone walls at the turn of a gravel road",
      "Drovers Way"
    ]
  ],
  "site": [
    [
      "Harbor with a white boathouse and hills behind, seen from the quay",
      "Port Verrin harbor"
    ],
    [
      "Rosalind Achterberg in a black blazer beside a window",
      "Rosalind Achterberg"
    ],
    [
      "Café tables under folded umbrellas on a stone square",
      "Assembly Green side"
    ]
  ]
};
