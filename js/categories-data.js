// Complete 10-Category Industrial & Commercial Catalog for SVL Machines
// All 10 divisions are hydrated with 823 unique products / 1,389 local images from ./js/catalog-images.json

export const CATEGORIES = [
  {
    index: 1,
    code: "01",
    id: "agricultural",
    catalogKey: "agricultural",
    shortName: "Agricultural",
    title: "Agricultural & Farm Equipment",
    tagline: "Precision Soil-to-Harvest Mechanization",
    description:
      "End-to-end mechanized farming fleets engineered for land preparation, high-precision seeding, crop protection drones, harvesting, dairy automation, and post-harvest grain conditioning.",
    accent: "#22C55E",
    secondary: "#F4B323",
    bgTint: "rgba(34, 197, 94, 0.12)",
    icon: "fa-tractor",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/agricultural/boom-sprayer-1.jpg",
    equipment: [
      "Agricultural Balers & Harvesters",
      "Agricultural Spraying Drones",
      "Boom & Air Blast Sprayers",
      "Mini Cultivators & Chisel Ploughs",
      "Automatic Milking & Bulk Coolers",
      "Borewell & Pumping Equipment",
      "Bund Formers & Seed Planters",
      "Grain Packaging & Cleaning Lines"
    ],
    applications: [
      "Large-Scale Arable Farming",
      "Orchard & Crop Protection",
      "Commercial Dairy Operations",
      "Grain Conditioning & Storage"
    ],
    services: [
      "Pre-Shipment Field Inspection",
      "Tractor PTO & Implement Matching",
      "Containerized Ro-Ro Shipping"
    ],
    models: [
      { id: "ag-baler", name: "Agricultural Baler", image: "assets/products/agricultural/agricultural-baler-1.jpg", spec: "High-density hay & straw compaction chamber" },
      { id: "ag-drone", name: "Agricultural Drone", image: "assets/products/agricultural/agricultural-drone-1.jpg", spec: "Autonomous crop spraying & NDVI field mapping" },
      { id: "ag-borewell", name: "Agricultural Borewell Equipment", image: "assets/products/agricultural/agricultural-borewell-equipment-1.jpg", spec: "Deep groundwater drilling rig & casing assembly" },
      { id: "ag-milking", name: "Automatic Milking Machine", image: "assets/products/agricultural/automatic-milking-machine-1.jpg", spec: "Sanitary SS vacuum cluster dairy milking system" },
      { id: "ag-sprayer", name: "Boom Sprayer", image: "assets/products/agricultural/boom-sprayer-1.jpg", spec: "Wide-span hydraulic folding boom nozzle array" },
      { id: "ag-cultivator", name: "BHOOR Mini Cultivator", image: "assets/products/agricultural/bhoor-mini-cultivator-1.jpg", spec: "Compact inter-row rotary tilling power unit" }
    ]
  },
  {
    index: 2,
    code: "02",
    id: "construction",
    catalogKey: "construction",
    shortName: "Construction",
    title: "Construction & Mining Equipment",
    tagline: "Heavy Earthmoving, Paving & Quarry Fleet",
    description:
      "Site-tested earthmoving, piling, concrete batching, asphalt paving, all-terrain lifting cranes, dumpers, and quarry crushing fleets engineered for infrastructure and mining corridors.",
    accent: "#F4B323",
    secondary: "#20B8F0",
    bgTint: "rgba(244, 179, 35, 0.12)",
    icon: "fa-trowel-bricks",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/construction/all-terrain-cranes-1.jpg",
    equipment: [
      "All-Terrain & Tower Cranes",
      "Articulated Dump Trucks",
      "Crawler Excavators & Backhoe Loaders",
      "Asphalt Batch & Drum Mix Plants",
      "Asphalt Pavers & Road Rollers",
      "Auger Drilling & Piling Machines",
      "Concrete Batching & Mixers",
      "Air Compressors & Dewatering Pumps"
    ],
    applications: [
      "Highways & Structural Bridges",
      "Open-Cast Mining & Quarrying",
      "Deep Foundation Piling",
      "Metro & Tunneling Projects"
    ],
    services: [
      "Hydraulic & Undercarriage Testing",
      "Heavy Over-Dimensional Freight",
      "OEM Wear-Part Kits"
    ],
    models: [
      { id: "cm-cranes", name: "All Terrain Cranes", image: "assets/products/construction/all-terrain-cranes-1.jpg", spec: "Multi-axle telescopic boom heavy lifting unit" },
      { id: "cm-dumpers", name: "Articulated Dump Trucks", image: "assets/products/construction/articulated-dump-trucks-1.jpg", spec: "High-traction off-road quarry haulage chassis" },
      { id: "cm-backhoe", name: "Backhoe Loaders", image: "assets/products/construction/backhoe-loaders-1.jpg", spec: "Dual-purpose front shovel & deep trenching boom" },
      { id: "cm-asphalt", name: "Asphalt Batch Mix Plants", image: "assets/products/construction/asphalt-batch-mix-plants-1.jpg", spec: "Continuous hot-mix aggregate drying & bitumen tower" },
      { id: "cm-paver", name: "Asphalt Pavers", image: "assets/products/construction/asphalt-pavers-1.jpg", spec: "Sensor-guided screed highway surfacing paver" },
      { id: "cm-auger", name: "Auger Drilling Machines", image: "assets/products/construction/auger-drilling-machines-1.jpg", spec: "High-torque foundation borehole rotary rig" }
    ]
  },
  {
    index: 3,
    code: "03",
    id: "industrial",
    catalogKey: "industrial",
    shortName: "Industrial",
    title: "Industrial & Manufacturing Equipment",
    tagline: "Automation, Thermal Plants & Process Systems",
    description:
      "Turnkey manufacturing machinery spanning screw/centrifugal air compressors, industrial boilers & thermal heaters, conveyor systems, chemical metering pumps, and automated plant lines.",
    accent: "#20B8F0",
    secondary: "#075CCB",
    bgTint: "rgba(32, 184, 240, 0.12)",
    icon: "fa-industry",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/industrial/air-compressors-screw-reciprocating-centrifugal-and-portable-1.jpg",
    equipment: [
      "Screw & Centrifugal Air Compressors",
      "Belt, Roller & Overhead Conveyors",
      "Boilers, Furnaces & Thermal Heaters",
      "Centrifugal & Chemical Pumps",
      "Brick, Block & Cement Plant Lines",
      "Bucket Elevators & Pneumatic Feed",
      "Cables, Busbars & Power Backup",
      "Ceramic & Tile Manufacturing Lines"
    ],
    applications: [
      "Automated Assembly Factories",
      "Chemical & Petrochemical Process",
      "Bulk Material & Warehouse Conveyance",
      "Power & Utility Infrastructure"
    ],
    services: [
      "Factory Acceptance Testing (FAT)",
      "PLC & 50Hz/60Hz Voltage Calibration",
      "Turnkey Plant Containerization"
    ],
    models: [
      { id: "in-comp", name: "Air Compressors (Screw, Reciprocating, Centrifugal & Portable)", image: "assets/products/industrial/air-compressors-screw-reciprocating-centrifugal-and-portable-1.jpg", spec: "High-CFM oil-injected & oil-free factory air systems" },
      { id: "in-boiler", name: "Boilers, Furnaces & Thermal Heaters", image: "assets/products/industrial/boilers-furnaces-and-thermal-heaters-1.jpg", spec: "High-efficiency steam & thermic fluid process heat" },
      { id: "in-conv", name: "Belt & Roller Conveyors (Items 1–2)", image: "assets/products/industrial/belt-and-roller-conveyors-items-1-2-1.jpg", spec: "Modular unit-load accumulation & transfer tracks" },
      { id: "in-pumps", name: "Centrifugal Pumps & Industrial Water Pumps", image: "assets/products/industrial/centrifugal-pumps-and-industrial-water-pumps-1.jpg", spec: "Heavy-duty impellers for process circulation" },
      { id: "in-cement", name: "Brick, Block & Cement Plant Machinery", image: "assets/products/industrial/brick-block-and-cement-plant-machinery-1.jpg", spec: "Automated vibro-compaction molding lines" },
      { id: "in-fill", name: "Bottle, Liquid, Powder & Granule Filling", image: "assets/products/industrial/bottle-liquid-powder-and-granule-filling-1.jpg", spec: "Multi-head volumetric & gravimetric dosing stations" }
    ]
  },
  {
    index: 4,
    code: "04",
    id: "food-processing",
    catalogKey: "food-processing",
    shortName: "Food & Pack",
    title: "Food Processing & Packaging Machinery",
    tagline: "Sanitary SS-316 Lines & Automated Packaging",
    description:
      "Hygienic stainless-steel food processing equipment, auger powder dosing systems, rotary capping & labeling lines, foil container presses, shrink wrappers, and protective packaging machinery.",
    accent: "#38BDF8",
    secondary: "#A5F3FC",
    bgTint: "rgba(56, 189, 248, 0.12)",
    icon: "fa-box-open",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/food-processing/auger-powder-dosing-and-filling-machines-1.jpg",
    equipment: [
      "Auger Powder Dosing & Filling",
      "Aerosol Can Valve & Propellant Lines",
      "Automatic Screw & ROPP Cap Sealers",
      "Bottle Sticker Labelling & Shrink Lines",
      "Aluminium Foil Container Presses",
      "Band Bundling & Stretch Wrapping",
      "Air Cushion Void-Fill Systems",
      "Multi-Head Pouch Form-Fill-Seal"
    ],
    applications: [
      "Beverage, Dairy & Spice Bottling",
      "Ready-to-Eat & Foil Tray Lines",
      "High-Speed FMCG Case Packing",
      "Cold-Chain Retail Distribution"
    ],
    services: [
      "SS-304 / SS-316 Grade Certification",
      "Sanitary Weld & Seal Inspection",
      "Synchronized Line Commissioning"
    ],
    models: [
      { id: "fp-auger", name: "Auger Powder Dosing & Filling Machines", image: "assets/products/food-processing/auger-powder-dosing-and-filling-machines-1.jpg", spec: "Servo-driven precision dry powder & spice dosing" },
      { id: "fp-aerosol", name: "Aerosol Can Liquid Filling, Valve Crimping & Propellant Machines", image: "assets/products/food-processing/aerosol-can-liquid-filling-valve-crimping-and-propellant-machines-1.jpg", spec: "Explosion-proof rotary propellant & crimping station" },
      { id: "fp-foil", name: "Automatic Aluminium Foil Container Making Presses", image: "assets/products/food-processing/automatic-aluminium-foil-container-making-presses-1.jpg", spec: "Multi-cavity pneumatic stamping & stacking line" },
      { id: "fp-cap", name: "Automatic Bottle Screw & ROPP Cap Sealing Machines", image: "assets/products/food-processing/automatic-bottle-screw-and-ropp-cap-sealing-machines-1.jpg", spec: "High-speed rotary torque capping head" },
      { id: "fp-shrink", name: "Automatic Bottle Bundle Shrink Wrapping Machines", image: "assets/products/food-processing/automatic-bottle-bundle-shrink-wrapping-machines-1.jpg", spec: "PE heat-tunnel multipack bottle collator" },
      { id: "fp-label", name: "Automatic Bottle Sticker Labelling Machines", image: "assets/products/food-processing/automatic-bottle-sticker-labelling-machines-1.jpg", spec: "Wrap-around & front-back optical registration labeler" }
    ]
  },
  {
    index: 5,
    code: "05",
    id: "printing-machinery",
    catalogKey: "printing-machinery",
    shortName: "Printing",
    title: "Printing Machinery & Equipment",
    tagline: "Rotogravure, Tube Print & Post-Press Converting",
    description:
      "Commercial printing systems including foil/sachet rotogravure presses, cosmetic & pharma tube decorators, automatic ink dispensing & viscosity control, label slitter-rewinders, book binders, and additive CAD workstations.",
    accent: "#EC4899",
    secondary: "#20B8F0",
    bgTint: "rgba(236, 72, 153, 0.11)",
    icon: "fa-print",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/printing-machinery/aluminium-foil-pouch-and-sachet-rotogravure-presses-1.jpg",
    equipment: [
      "Rotogravure Foil & Pouch Presses",
      "Tube Printing & UV Decorating Lines",
      "Label Inspection & Slitter Rewinders",
      "Automatic Ink Dispensing & Viscosity",
      "Multi-Clamp Perfect Book Binders",
      "3D CAD Modelling & Additive Units",
      "Support Removal & Vapor Smoothing",
      "Commercial Die-Cutters & Guillotines"
    ],
    applications: [
      "Flexible Foil & Sachet Converting",
      "Pharma & Cosmetic Tube Branding",
      "Commercial Books & Cartons",
      "Industrial Prototyping & Finishing"
    ],
    services: [
      "Cylinder & Web Tension Check",
      "Spectrophotometric Color Calibration",
      "Dehumidified Crate Ocean Freight"
    ],
    models: [
      { id: "pr-roto", name: "Aluminium Foil, Pouch & Sachet Rotogravure Presses", image: "assets/products/printing-machinery/aluminium-foil-pouch-and-sachet-rotogravure-presses-1.jpg", spec: "Auto-register multi-station flexible web rotogravure" },
      { id: "pr-tube", name: "Automatic Cosmetic & Pharma Tube Printing Machines", image: "assets/products/printing-machinery/automatic-cosmetic-and-pharma-tube-printing-machines-1.jpg", spec: "6-color offset mandrel UV curing decorators" },
      { id: "pr-ink", name: "Automatic Ink Dispensing, Mixing & Viscosity Control Systems", image: "assets/products/printing-machinery/automatic-ink-dispensing-mixing-and-viscosity-control-systems-1.jpg", spec: "Closed-loop gravimetric Pantone ink kitchen" },
      { id: "pr-slitter", name: "Automatic Label Inspection & Slitter Rewinder Machines", image: "assets/products/printing-machinery/automatic-label-inspection-and-slitter-rewinder-machines-1.jpg", spec: "Vision camera defect flagging & turret slitting" },
      { id: "pr-binder", name: "Automatic Multi-Clamp Perfect Book Binding Machines", image: "assets/products/printing-machinery/automatic-multi-clamp-perfect-book-binding-machines-1.jpg", spec: "PUR/EVA spine milling & high-speed book binding" },
      { id: "pr-cad", name: "3D CAD Modelling & Slicing Workstations", image: "assets/products/printing-machinery/3d-cad-modelling-and-slicing-workstations-1.jpg", spec: "Additive tooling prep & print farm workflow control" }
    ]
  },
  {
    index: 6,
    code: "06",
    id: "medical-cleaning",
    catalogKey: "medical-cleaning",
    shortName: "Medical & Clean",
    title: "Medical & Cleaning Equipment",
    tagline: "Clinical Diagnostics, OR Systems & Industrial Descaling",
    description:
      "Hospital clinical systems and heavy industrial cleaning units—covering anaesthesia workstations, diagnostic chemistry/visual field analyzers, DEXA bone densitometers, and high-pressure boiler & heat-exchanger tube descalers.",
    accent: "#14B8A6",
    secondary: "#E2E8F0",
    bgTint: "rgba(20, 184, 166, 0.12)",
    icon: "fa-kit-medical",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/medical-cleaning/anaesthesia-workstation-machines-1.jpg",
    equipment: [
      "Anaesthesia Workstation Machines",
      "Auto Refractometers & Keratometers",
      "Urine Chemistry Strip Analyzers",
      "Automated Visual Field Perimeters",
      "DEXA Bone Densitometry Systems",
      "Boiler & Heat Exchanger Descalers",
      "Hospital Autoclaves & Sterilizers",
      "Industrial Scrubbers & Jet Washers"
    ],
    applications: [
      "Hospital Surgical & Diagnostic Suites",
      "Ophthalmology & Pathology Labs",
      "Power Plant & Refinery Tube Cleaning",
      "Cleanroom Facility Sanitation"
    ],
    services: [
      "ISO-13485 & CE Compliance Checks",
      "Sensor & Optical Calibration Certs",
      "Spare Probes, Filters & Shaft Kits"
    ],
    models: [
      { id: "mc-anaesthesia", name: "Anaesthesia Workstation Machines", image: "assets/products/medical-cleaning/anaesthesia-workstation-machines-1.jpg", spec: "Integrated OR ventilator, gas mixer & capnography" },
      { id: "mc-ark", name: "Auto Refractometers & Keratometers (ARK)", image: "assets/products/medical-cleaning/auto-refractometers-and-keratometers-ark-1.jpg", spec: "Automated ophthalmic corneal curvature & diopter unit" },
      { id: "mc-urine", name: "Automated Urine Chemistry Strip Analyzers", image: "assets/products/medical-cleaning/automated-urine-chemistry-strip-analyzers-1.jpg", spec: "High-throughput photometric strip diagnostics" },
      { id: "mc-perim", name: "Automated Visual Field Analyzers (Perimeters)", image: "assets/products/medical-cleaning/automated-visual-field-analyzers-perimeters-1.jpg", spec: "Glaucoma static & kinetic visual field perimeter" },
      { id: "mc-descaler", name: "Boiler, Condenser & Heat Exchanger Tube Descaling Machines", image: "assets/products/medical-cleaning/boiler-condenser-and-heat-exchanger-tube-descaling-machines-1.jpg", spec: "Flexible rotary shaft & water-flush tube cleaner" },
      { id: "mc-dexa", name: "Bone Densitometry Machines (DEXA)", image: "assets/products/medical-cleaning/bone-densitometry-machines-dexa-1.jpg", spec: "Dual-energy X-ray absorptiometry bone scanner" }
    ]
  },
  {
    index: 7,
    code: "07",
    id: "recycling-waste",
    catalogKey: "recycling-waste",
    shortName: "Recycling",
    title: "Recycling & Waste Management Equipment",
    tagline: "Circular Resource Recovery, Biogas & Shredding",
    description:
      "Turnkey circular economy systems covering biomass/agricultural shredders, anaerobic biogas digesters, biomedical waste autoclaves, commercial organic food waste composters (OWCs), dewatering presses, and e-waste recovery lines.",
    accent: "#10B981",
    secondary: "#20B8F0",
    bgTint: "rgba(16, 185, 129, 0.12)",
    icon: "fa-recycle",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/recycling-waste/e-waste-and-pcb-recycling-lines-1.jpg",
    equipment: [
      "Biomass & Agricultural Shredders",
      "Biogas & Anaerobic Digestion Plants",
      "Biomedical Autoclaves & Shredders",
      "Organic Food Waste Composters (OWCs)",
      "Sludge Dewatering Screw Presses",
      "E-Waste & PCB Recycling Lines",
      "Scrap Metal Balers & Shearers",
      "PET Washing & Plastic Pelletizers"
    ],
    applications: [
      "Zero-Waste Industrial Parks",
      "Biomass & Methane Renewable Energy",
      "Hospital Biomedical Waste Treatment",
      "Urban MRF & E-Waste Recovery"
    ],
    services: [
      "D2 Cutter Blade Metallurgy Spec",
      "Feedstock Throughput Testing",
      "Conveyor & Odor Scrubber Integration"
    ],
    models: [
      { id: "rw-ewaste", name: "E-Waste & PCB Recycling Lines", image: "assets/products/recycling-waste/e-waste-and-pcb-recycling-lines-1.jpg", spec: "Pulverizer, cyclone dust capture & electrostatic separator" },
      { id: "rw-shredder", name: "Agricultural & Biomass Shredders Chippers", image: "assets/products/recycling-waste/agricultural-and-biomass-shredders-chippers-1.jpg", spec: "High-torque rotor chipper for briquette & boiler feed" },
      { id: "rw-biogas", name: "Biogas & Anaerobic Digestion Plants", image: "assets/products/recycling-waste/biogas-and-anaerobic-digestion-plants-1.jpg", spec: "CSTR anaerobic digester, scrubber & CHP gas capture" },
      { id: "rw-biomed", name: "Biomedical Waste Autoclaves & Shredders", image: "assets/products/recycling-waste/biomedical-waste-autoclaves-and-shredders-1.jpg", spec: "Integrated steam sterilization & infectious waste shredder" },
      { id: "rw-owc", name: "Commercial Food Waste Composters (OWCs)", image: "assets/products/recycling-waste/commercial-food-waste-composters-owcs-1.jpg", spec: "Automated 24-hour thermophilic organic waste converter" },
      { id: "rw-screw", name: "Dewatering Screw Presses", image: "assets/products/recycling-waste/dewatering-screw-presses-1.jpg", spec: "Continuous multi-disc effluent & bio-sludge dewatering" }
    ]
  },
  {
    index: 8,
    code: "08",
    id: "commercial-vehicles",
    catalogKey: "commercial-vehicles",
    shortName: "Vehicles",
    title: "Automobiles & Commercial Vehicles",
    tagline: "Utility Fleets, Logistics Vans & Specialized Transport",
    description:
      "Commercial cargo, insulated reefer trucks, city electric & CNG transit buses, ambulances & mobile medical clinics, airport ground-support equipment, and industrial ATVs/UTVs.",
    accent: "#EF4444",
    secondary: "#F4B323",
    bgTint: "rgba(239, 68, 68, 0.11)",
    icon: "fa-truck-moving",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/commercial-vehicles/box-cargo-and-refrigerated-trucks-1.jpg",
    equipment: [
      "Box Cargo & Refrigerated Trucks",
      "City Low-Floor & Electric CNG Buses",
      "Ambulances & Mobile Medical Vans",
      "Airport Ground Support Vehicles",
      "Panel Delivery & Reefer Vans",
      "Utility ATVs, UTVs & Golf Carts",
      "Prime Movers & Dump Tippers",
      "Multi-Axle Container & Tanker Rigs"
    ],
    applications: [
      "Cold-Chain National Distribution",
      "Municipal & Campus Public Transit",
      "Emergency EMS & Field Healthcare",
      "Airport Apron & Industrial Logistics"
    ],
    services: [
      "VIN, Emission & RHD/LHD Verification",
      "Body Upfitting & Reefer Insulation",
      "Ro-Ro Vessel Export Logistics"
    ],
    models: [
      { id: "cv-trucks", name: "Box, Cargo & Refrigerated Trucks", image: "assets/products/commercial-vehicles/box-cargo-and-refrigerated-trucks-1.jpg", spec: "Heavy logistics chassis with insulated reefer cargo box" },
      { id: "cv-bus", name: "City, Low Floor & Electric CNG bus", image: "assets/products/commercial-vehicles/city-low-floor-and-electric-cng-bus-1.jpg", spec: "Zero-emission urban transit bus with kneeling suspension" },
      { id: "cv-amb", name: "Ambulance & Mobile Medical Vans", image: "assets/products/commercial-vehicles/ambulance-and-mobile-medical-vans-1.jpg", spec: "ALS emergency medical cabin with O2 & defibrillator rack" },
      { id: "cv-airport", name: "Airport Ground Support & Specialized Vehicles", image: "assets/products/commercial-vehicles/airport-ground-support-and-specialized-vehicles-1.jpg", spec: "Apron pushback tugs, belt loaders & GPU tow units" },
      { id: "cv-vans", name: "Cargo, Panel, Delivery & Refrigerated Vans", image: "assets/products/commercial-vehicles/cargo-panel-delivery-and-refrigerated-vans-1.jpg", spec: "Last-mile urban chilled & dry-freight commercial vans" },
      { id: "cv-utv", name: "ATVs, UTVs & Electric Golf Carts", image: "assets/products/commercial-vehicles/atvs-utvs-and-electric-golf-carts-1.jpg", spec: "Plant security patrol, resort & rough-terrain utility carts" }
    ]
  },
  {
    index: 9,
    code: "09",
    id: "power-tools",
    catalogKey: "power-tools",
    shortName: "Hardware & Tools",
    title: "Hardware, Power Tools & Equipment",
    tagline: "Workshop Fabrication, Lifting & Precision Power Tools",
    description:
      "Industrial power tools, alloy lifting chain blocks, alternators & starter motors, angle grinders, benchtop drill presses, belt sanders, joiners, and contractor workshop hardware.",
    accent: "#F97316",
    secondary: "#F4B323",
    bgTint: "rgba(249, 115, 22, 0.12)",
    icon: "fa-screwdriver-wrench",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/power-tools/angle-grinders-1.jpg",
    equipment: [
      "Alloy Lifting Chains & Pulley Blocks",
      "Angle Grinders & Metal Cut-Off Saws",
      "Alternators & Industrial Starter Motors",
      "Benchtop Drill Presses & Milling",
      "Belt Sanders & Surface Finishers",
      "Biscuit & Woodworking Joiners",
      "Hydraulic Torque & Impact Drivers",
      "Heavy Workshop Rigging Hardware"
    ],
    applications: [
      "Steel Fabrication & Erectors",
      "MRO Workshop & Rigging Yards",
      "Carpentry & Modular Joinery Plants",
      "Engine & Plant Electrical Service"
    ],
    services: [
      "Proof-Load Lifting Chains Certs",
      "Bulk Plant Tool-Crib Kitting",
      "110V / 230V / Cordless Platform Mix"
    ],
    models: [
      { id: "pt-grinder", name: "Angle Grinders", image: "assets/products/power-tools/angle-grinders-1.jpg", spec: "Brushless heavy-duty metal grinding & cutting angle grinder" },
      { id: "pt-chains", name: "Alloy Lifting Chains, Hooks & Pulley Blocks", image: "assets/products/power-tools/alloy-lifting-chains-hooks-and-pulley-blocks-1.jpg", spec: "Grade-80 forged load rigging hooks, slings & chain hoists" },
      { id: "pt-alt", name: "Alternators & Starter Motors", image: "assets/products/power-tools/alternators-and-starter-motors-1.jpg", spec: "High-output 24V heavy-duty diesel starter & alternator sets" },
      { id: "pt-drill", name: "Benchtop Drill Presses", image: "assets/products/power-tools/benchtop-drill-presses-1.jpg", spec: "Multi-speed cast-iron precision column drilling machine" },
      { id: "pt-sander", name: "Belt Sanders", image: "assets/products/power-tools/belt-sanders-1.jpg", spec: "Variable-speed heavy abrasive surface finishing sander" },
      { id: "pt-joiner", name: "Biscuit & Plate Joiners", image: "assets/products/power-tools/biscuit-and-plate-joiners-1.jpg", spec: "Precision rack-and-pinion fence panel alignment joiner" }
    ]
  },
  {
    index: 10,
    code: "10",
    id: "components-parts",
    catalogKey: "components-parts",
    shortName: "Components",
    title: "Components, Accessories & Spare Parts",
    tagline: "Drivetrain, Braking, Electrical & OEM Replacement Units",
    description:
      "Guaranteed OEM & aftermarket mechanical subassemblies including batteries & wiring harnesses, air brake calipers & discs, heavy clutches & flywheels, differential axles, and propeller drive shafts.",
    accent: "#3B82F6",
    secondary: "#F4B323",
    bgTint: "rgba(59, 130, 246, 0.12)",
    icon: "fa-cogs",
    hasRealCatalog: true,
    fallbackHeroImage: "assets/products/components-parts/differential-assemblies-and-axles-1.jpg",
    equipment: [
      "Differential Assemblies & Axles",
      "Clutches, Pressure Plates & Flywheels",
      "Brake Discs, Drums & Ceramic Pads",
      "Air Brake Calipers & Chambers",
      "Drive Shafts & Transfer Cases",
      "Batteries & OEM Wiring Harnesses",
      "Hydraulic Pumps, Valves & Seals",
      "Engine Overhaul & Filter Kits"
    ],
    applications: [
      "Commercial Fleet Brake & Axle Overhauls",
      "Heavy Equipment Drivetrain Rebuilds",
      "Electrical Harness & Sensor Swap",
      "Emergency Air-Freight Spares Desk"
    ],
    services: [
      "OEM Part-Number Cross Referencing",
      "24/7 Air-Cargo Spare Dispatch",
      "Metallurgical & Tolerance QC"
    ],
    models: [
      { id: "cp-diff", name: "Differential Assemblies & Axles", image: "assets/products/components-parts/differential-assemblies-and-axles-1.jpg", spec: "Hypoid crown-wheel & planetary axle differential carriers" },
      { id: "cp-clutch", name: "Clutches & Flywheels", image: "assets/products/components-parts/clutches-and-flywheels-1.jpg", spec: "Heavy-duty ceramic-button pressure plates & flywheels" },
      { id: "cp-brakes", name: "Brake Discs, Drums & Pads", image: "assets/products/components-parts/brake-discs-drums-and-pads-1.jpg", spec: "Vented high-carbon rotors, drums & asbestos-free linings" },
      { id: "cp-caliper", name: "Calipers, Brake Shoes & Air Brake Systems", image: "assets/products/components-parts/calipers-brake-shoes-and-air-brake-systems-1.jpg", spec: "Heavy truck disc calipers, ABS valves & spring chambers" },
      { id: "cp-shaft", name: "Drive Shafts, Propeller Shafts & Transfer Cases", image: "assets/products/components-parts/drive-shafts-propeller-shafts-and-transfer-cases-1.jpg", spec: "Dynamically balanced U-joint cardan shafts & PTO gearboxes" },
      { id: "cp-battery", name: "Batteries & Wiring Harnesses", image: "assets/products/components-parts/batteries-and-wiring-harnesses-1.jpg", spec: "AGM fleet starter batteries & weather-sealed ECU looms" }
    ]
  }
];
