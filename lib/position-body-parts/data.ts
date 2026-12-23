export type BodyPartId =
  | "brain"
  | "skull"
  | "mandible"
  | "hyoid"
  | "thyroid"
  | "esophagus"
  | "trachea"
  | "clavicle"
  | "scapula"
  | "ribs"
  | "sternum"
  | "spine"
  | "sacrum"
  | "coccyx"
  | "humerus"
  | "radius"
  | "ulna"
  | "hand-bones"
  | "pelvis"
  | "femur"
  | "patella"
  | "tibia"
  | "fibula"
  | "calcaneus"
  | "metatarsals"
  | "foot-bones"
  | "lungs"
  | "heart"
  | "liver"
  | "stomach"
  | "kidneys"
  | "pancreas"
  | "spleen"
  | "gallbladder"
  | "adrenal-glands"
  | "thymus"
  | "diaphragm"
  | "small-intestine"
  | "large-intestine"
  | "rectum"
  | "ear-canal"
  | "malleus"
  | "incus"
  | "stapes"
  | "tympanic-membrane"
  | "nasal-bone"
  | "nasal-septum"
  | "achilles-tendon"
  | "spinal-cord"
  | "peripheral-nerves"
  | "eyes"
  | "optic-nerves"
  | "vestibular-system"
  | "nasal-cavity"
  | "tongue"
  | "olfactory-epithelium"
  | "paranasal-sinuses"
  | "arteries"
  | "veins"
  | "capillaries"
  | "bronchi"
  | "bronchioles"
  | "larynx"
  | "pharynx"
  | "intercostal-muscles"
  | "mouth"
  | "salivary-glands"
  | "anus"
  | "mesentery"
  | "ureters"
  | "urethra"
  | "pituitary"
  | "pineal"
  | "parathyroid"
  | "hypothalamus"
  | "bone-marrow"
  | "lymph-nodes"
  | "lymphatic-vessels"
  | "tonsils"
  | "thoracic-duct"
  | "right-lymphatic-duct"
  | "lymphatic-capillaries"
  | "peyers-patches"
  | "skin"
  | "hair"
  | "nails"
  | "sweat-glands"
  | "sebaceous-glands"
  | "mammary-glands"
  | "joints"
  | "cartilage"
  | "ligaments"
  | "skeletal-muscles"
  | "bladder"
  | "appendix";

export type BodyRegionId =
  | "full"
  | "head"
  | "ear"
  | "nose"
  | "chest"
  | "abdomen"
  | "arm"
  | "pelvis"
  | "leg"
  | "ankle"
  | "back-shoulders"
  | "back-spine"
  | "back-ankle";

export type BodyRegion = {
  id: BodyRegionId;
  label: string;
  centerX: number;
  centerY: number;
  zoom: number;
  image?: string;
};

export const BODY_REGIONS: readonly BodyRegion[] = [
  { id: "full", label: "Full body", centerX: 50, centerY: 50, zoom: 1 },
  { id: "head", label: "Head", centerX: 50, centerY: 12, zoom: 4.2 },
  { id: "ear", label: "Ear detail", centerX: 42, centerY: 12, zoom: 14 },
  { id: "nose", label: "Nose detail", centerX: 50, centerY: 12, zoom: 13 },
  { id: "chest", label: "Chest", centerX: 50, centerY: 30, zoom: 3.2 },
  { id: "abdomen", label: "Abdomen", centerX: 50, centerY: 44, zoom: 3.4 },
  { id: "arm", label: "Arm & hand", centerX: 27, centerY: 44, zoom: 2.8 },
  { id: "pelvis", label: "Pelvis", centerX: 50, centerY: 65, zoom: 3.5 },
  { id: "leg", label: "Leg", centerX: 43, centerY: 80, zoom: 2.8 },
  { id: "ankle", label: "Ankle detail", centerX: 43, centerY: 92, zoom: 9 },
  { id: "back-shoulders", label: "Shoulder blades · back", centerX: 50, centerY: 27, zoom: 3.4, image: "/position-body-parts/body-board-back.svg" },
  { id: "back-spine", label: "Spine & sacrum · back", centerX: 50, centerY: 50, zoom: 2.8, image: "/position-body-parts/body-board-back.svg" },
  { id: "back-ankle", label: "Achilles · back of ankle", centerX: 43, centerY: 92, zoom: 9, image: "/position-body-parts/body-board-back.svg" },
] as const;

export type BodyPart = {
  id: BodyPartId;
  name: string;
  hint: string;
  color: string;
};

export const BODY_PARTS: readonly BodyPart[] = [
  { id: "brain", name: "Brain", hint: "The body's control centre", color: "#D98DC2" },
  { id: "skull", name: "Skull", hint: "Protects the brain", color: "#E3D7B5" },
  { id: "mandible", name: "Mandible", hint: "The lower jaw", color: "#D2C49F" },
  { id: "hyoid", name: "Hyoid", hint: "A small bone beneath the jaw", color: "#CDBD95" },
  { id: "thyroid", name: "Thyroid", hint: "A small gland at the front of the neck", color: "#76B8C6" },
  { id: "esophagus", name: "Esophagus", hint: "Carries food from throat to stomach", color: "#D9A276" },
  { id: "trachea", name: "Trachea", hint: "The windpipe to the lungs", color: "#8DB6C5" },
  { id: "clavicle", name: "Clavicle", hint: "The collarbone", color: "#D4C69F" },
  { id: "scapula", name: "Scapula", hint: "The shoulder blade", color: "#CEB98F" },
  { id: "ribs", name: "Ribs", hint: "Protect the heart and lungs", color: "#DCCBA2" },
  { id: "sternum", name: "Sternum", hint: "The breastbone at the centre of the chest", color: "#D8C8A4" },
  { id: "spine", name: "Spine", hint: "The backbone down the body's centre", color: "#CBB894" },
  { id: "sacrum", name: "Sacrum", hint: "The triangular bone at the base of the spine", color: "#C5B28D" },
  { id: "coccyx", name: "Coccyx", hint: "The tailbone beneath the sacrum", color: "#BFAE8C" },
  { id: "humerus", name: "Humerus", hint: "The upper-arm bone", color: "#D8C69D" },
  { id: "radius", name: "Radius", hint: "A forearm bone on the thumb side", color: "#DBCBA8" },
  { id: "ulna", name: "Ulna", hint: "A forearm bone on the little-finger side", color: "#CEBD99" },
  { id: "hand-bones", name: "Hand bones", hint: "Carpals, metacarpals and finger bones", color: "#CBB894" },
  { id: "pelvis", name: "Pelvis", hint: "The ring of bones at the hips", color: "#D8C69D" },
  { id: "femur", name: "Femur", hint: "The long bone in the thigh", color: "#D7C798" },
  { id: "patella", name: "Patella", hint: "The kneecap", color: "#D9CBA8" },
  { id: "tibia", name: "Tibia", hint: "The larger shin bone", color: "#D5C39C" },
  { id: "fibula", name: "Fibula", hint: "The smaller bone beside the shin", color: "#CABB9B" },
  { id: "calcaneus", name: "Calcaneus", hint: "The heel bone", color: "#D4C49E" },
  { id: "metatarsals", name: "Metatarsals", hint: "The long bones through the middle of the foot", color: "#CEBD99" },
  { id: "foot-bones", name: "Foot bones", hint: "Tarsals, metatarsals and toe bones", color: "#C9B994" },
  { id: "lungs", name: "Lungs", hint: "A pair that helps you breathe", color: "#73BED4" },
  { id: "heart", name: "Heart", hint: "Pumps blood around the body", color: "#E77878" },
  { id: "liver", name: "Liver", hint: "The body's largest internal organ", color: "#C58A62" },
  { id: "stomach", name: "Stomach", hint: "Where digestion begins", color: "#E6AD69" },
  { id: "kidneys", name: "Kidneys", hint: "A pair that filters the blood", color: "#AA88D6" },
  { id: "pancreas", name: "Pancreas", hint: "Helps digestion and blood-sugar control", color: "#E1BB7D" },
  { id: "spleen", name: "Spleen", hint: "Filters blood on the body's left side", color: "#AC759D" },
  { id: "gallbladder", name: "Gallbladder", hint: "Stores bile beneath the liver", color: "#89B786" },
  { id: "adrenal-glands", name: "Adrenal glands", hint: "Small glands above the kidneys", color: "#E3C974" },
  { id: "thymus", name: "Thymus", hint: "A gland behind the breastbone", color: "#D28C9E" },
  { id: "diaphragm", name: "Diaphragm", hint: "The breathing muscle under the lungs", color: "#83A8B7" },
  { id: "small-intestine", name: "Small intestine", hint: "Long, coiled digestive tract", color: "#D89C79" },
  { id: "large-intestine", name: "Large intestine", hint: "Frames the small intestine", color: "#C9866E" },
  { id: "rectum", name: "Rectum", hint: "The final section of the large intestine", color: "#B87769" },
  { id: "ear-canal", name: "Ear canal", hint: "The passage leading to the eardrum", color: "#C99B81" },
  { id: "malleus", name: "Malleus", hint: "The hammer-shaped middle-ear bone", color: "#D7C798" },
  { id: "incus", name: "Incus", hint: "The anvil-shaped middle-ear bone", color: "#CBBB94" },
  { id: "stapes", name: "Stapes", hint: "The tiny stirrup-shaped middle-ear bone", color: "#E2D6B6" },
  { id: "tympanic-membrane", name: "Eardrum", hint: "The membrane at the end of the ear canal", color: "#D08E9C" },
  { id: "nasal-bone", name: "Nasal bone", hint: "The bridge at the top of the nose", color: "#D5C6A0" },
  { id: "nasal-septum", name: "Nasal septum", hint: "The divider between the two nostrils", color: "#9CB7C7" },
  { id: "achilles-tendon", name: "Achilles tendon", hint: "The strong tendon behind the ankle", color: "#E0C27F" },
  { id: "spinal-cord", name: "Spinal cord", hint: "The nerve pathway inside the spine", color: "#E3B59B" },
  { id: "peripheral-nerves", name: "Peripheral nerves", hint: "Nerves connecting the brain and spinal cord to the body", color: "#E6CF78" },
  { id: "eyes", name: "Eyes", hint: "Paired organs of sight", color: "#8BC6D1" },
  { id: "optic-nerves", name: "Optic nerves", hint: "Carry visual signals from the eyes to the brain", color: "#F0D88B" },
  { id: "vestibular-system", name: "Vestibular system", hint: "Inner-ear structures for balance", color: "#7FB9C8" },
  { id: "nasal-cavity", name: "Nasal cavity", hint: "The air passage behind the nose", color: "#D59B91" },
  { id: "tongue", name: "Tongue", hint: "Muscular organ for taste and swallowing", color: "#D47D88" },
  { id: "olfactory-epithelium", name: "Olfactory epithelium", hint: "Smell-sensing tissue high inside the nose", color: "#C19BCC" },
  { id: "paranasal-sinuses", name: "Paranasal sinuses", hint: "Air-filled spaces around the nasal cavity", color: "#87AECB" },
  { id: "arteries", name: "Arteries", hint: "Vessels carrying blood away from the heart", color: "#D56E75" },
  { id: "veins", name: "Veins", hint: "Vessels returning blood toward the heart", color: "#718BC0" },
  { id: "capillaries", name: "Capillaries", hint: "Tiny vessels connecting arteries and veins", color: "#C98DA7" },
  { id: "bronchi", name: "Bronchi", hint: "The two main airways entering the lungs", color: "#79B9CE" },
  { id: "bronchioles", name: "Bronchioles", hint: "Small branching airways inside the lungs", color: "#8FC5D1" },
  { id: "larynx", name: "Larynx", hint: "The voice box above the trachea", color: "#A4B7C7" },
  { id: "pharynx", name: "Pharynx", hint: "The throat behind the mouth and nose", color: "#D7A28D" },
  { id: "intercostal-muscles", name: "Intercostal muscles", hint: "Muscles between the ribs", color: "#BF7F83" },
  { id: "mouth", name: "Mouth", hint: "The entrance to the digestive tract", color: "#C47A7A" },
  { id: "salivary-glands", name: "Salivary glands", hint: "Glands that produce saliva around the mouth", color: "#9E9CC5" },
  { id: "anus", name: "Anus", hint: "The opening at the end of the digestive tract", color: "#BA8E82" },
  { id: "mesentery", name: "Mesentery", hint: "Membrane that supports the intestines", color: "#E0BF8C" },
  { id: "ureters", name: "Ureters", hint: "Paired tubes carrying urine to the bladder", color: "#82AEC1" },
  { id: "urethra", name: "Urethra", hint: "The tube that carries urine out of the body", color: "#91B5C4" },
  { id: "pituitary", name: "Pituitary gland", hint: "Small gland below the brain", color: "#D990B1" },
  { id: "pineal", name: "Pineal gland", hint: "Small gland near the centre of the brain", color: "#B790C8" },
  { id: "parathyroid", name: "Parathyroid glands", hint: "Small glands behind the thyroid", color: "#DDBE74" },
  { id: "hypothalamus", name: "Hypothalamus", hint: "Brain region above the pituitary", color: "#C288AF" },
  { id: "bone-marrow", name: "Bone marrow", hint: "Blood-cell-forming tissue inside bones", color: "#C77B79" },
  { id: "lymph-nodes", name: "Lymph nodes", hint: "Small filters along the lymphatic vessels", color: "#82AF84" },
  { id: "lymphatic-vessels", name: "Lymphatic vessels", hint: "Network returning tissue fluid to the blood", color: "#88B79B" },
  { id: "tonsils", name: "Tonsils", hint: "Lymph tissue at the back of the throat", color: "#B987A8" },
  { id: "thoracic-duct", name: "Thoracic duct", hint: "The main lymphatic duct in the chest", color: "#76A997" },
  { id: "right-lymphatic-duct", name: "Right lymphatic duct", hint: "Duct draining the upper-right body", color: "#679A87" },
  { id: "lymphatic-capillaries", name: "Lymphatic capillaries", hint: "Tiny vessels collecting tissue fluid", color: "#9BC4A2" },
  { id: "peyers-patches", name: "Peyer's patches", hint: "Immune tissue in the small intestine", color: "#B58D68" },
  { id: "skin", name: "Skin", hint: "The body's outer protective organ", color: "#D8A891" },
  { id: "hair", name: "Hair", hint: "Keratin fibres growing from skin follicles", color: "#725A52" },
  { id: "nails", name: "Nails", hint: "Protective plates at fingers and toes", color: "#D7C8B3" },
  { id: "sweat-glands", name: "Sweat glands", hint: "Glands that help regulate body temperature", color: "#84BCCC" },
  { id: "sebaceous-glands", name: "Sebaceous glands", hint: "Oil glands associated with hair follicles", color: "#D6B87D" },
  { id: "mammary-glands", name: "Mammary glands", hint: "Milk-producing glands in the breasts", color: "#C8849E" },
  { id: "joints", name: "Joints", hint: "Places where bones meet", color: "#D6C493" },
  { id: "cartilage", name: "Cartilage", hint: "Flexible connective tissue at joints and other structures", color: "#A7C6C1" },
  { id: "ligaments", name: "Ligaments", hint: "Bands connecting bone to bone", color: "#D1B68E" },
  { id: "skeletal-muscles", name: "Skeletal muscles", hint: "Voluntary muscles attached to bones", color: "#B96C74" },
  { id: "bladder", name: "Bladder", hint: "Stores urine in the pelvis", color: "#75A9C6" },
  { id: "appendix", name: "Appendix", hint: "A small pouch off the large intestine", color: "#7FB995" },
] as const;

export const BODY_PART_ROUNDS: readonly (readonly BodyPartId[])[] = [
  ["brain", "spinal-cord", "peripheral-nerves", "eyes", "optic-nerves", "vestibular-system", "nasal-cavity", "tongue", "olfactory-epithelium", "paranasal-sinuses"],
  ["ear-canal", "malleus", "incus", "stapes", "tympanic-membrane", "nasal-bone", "nasal-septum", "skull", "mandible", "hyoid"],
  ["heart", "arteries", "veins", "capillaries", "lungs", "trachea", "bronchi", "bronchioles", "larynx", "pharynx", "diaphragm", "intercostal-muscles"],
  ["mouth", "salivary-glands", "esophagus", "stomach", "liver", "gallbladder", "pancreas", "small-intestine", "large-intestine", "mesentery", "rectum", "anus", "appendix"],
  ["kidneys", "ureters", "bladder", "urethra", "thyroid", "parathyroid", "pituitary", "pineal", "hypothalamus", "adrenal-glands"],
  ["spleen", "thymus", "bone-marrow", "lymph-nodes", "lymphatic-vessels", "tonsils", "thoracic-duct", "right-lymphatic-duct", "lymphatic-capillaries", "peyers-patches"],
  ["skin", "hair", "nails", "sweat-glands", "sebaceous-glands", "mammary-glands", "joints", "cartilage", "ligaments", "skeletal-muscles"],
  ["skull", "mandible", "hyoid", "clavicle", "scapula", "ribs", "sternum", "spine", "sacrum", "coccyx"],
  ["clavicle", "scapula", "humerus", "radius", "ulna", "hand-bones", "joints", "ligaments", "cartilage", "skeletal-muscles"],
  ["pelvis", "femur", "patella", "tibia", "fibula", "calcaneus", "metatarsals", "foot-bones", "achilles-tendon", "skeletal-muscles"],
] as const;

export const BODY_PART_ROUND_NAMES = [
  "Nervous & sensory",
  "Ear & nose detail",
  "Cardiovascular & respiratory",
  "Digestive system",
  "Urinary & endocrine",
  "Lymphatic & immune",
  "Integumentary & soft tissue",
  "Axial skeleton",
  "Upper-body bones & joints",
  "Lower-body bones & joints",
] as const;

export const BODY_PART_REGIONS: Record<BodyPartId, BodyRegionId> = {
  brain: "head",
  "spinal-cord": "back-spine",
  "peripheral-nerves": "full",
  eyes: "head",
  "optic-nerves": "head",
  "vestibular-system": "ear",
  "nasal-cavity": "nose",
  tongue: "head",
  "olfactory-epithelium": "nose",
  "paranasal-sinuses": "head",
  skull: "head",
  mandible: "head",
  hyoid: "head",
  thyroid: "head",
  "nasal-bone": "nose",
  "nasal-septum": "nose",
  "ear-canal": "ear",
  malleus: "ear",
  incus: "ear",
  stapes: "ear",
  "tympanic-membrane": "ear",
  lungs: "chest",
  arteries: "chest",
  veins: "chest",
  capillaries: "full",
  bronchi: "chest",
  bronchioles: "chest",
  larynx: "head",
  pharynx: "head",
  "intercostal-muscles": "chest",
  mouth: "head",
  "salivary-glands": "head",
  anus: "pelvis",
  mesentery: "abdomen",
  ureters: "abdomen",
  urethra: "pelvis",
  pituitary: "head",
  pineal: "head",
  parathyroid: "head",
  hypothalamus: "head",
  "bone-marrow": "full",
  "lymph-nodes": "full",
  "lymphatic-vessels": "full",
  tonsils: "head",
  "thoracic-duct": "chest",
  "right-lymphatic-duct": "chest",
  "lymphatic-capillaries": "full",
  "peyers-patches": "abdomen",
  skin: "full",
  hair: "head",
  nails: "arm",
  "sweat-glands": "full",
  "sebaceous-glands": "head",
  "mammary-glands": "chest",
  joints: "full",
  cartilage: "full",
  ligaments: "full",
  "skeletal-muscles": "full",
  heart: "chest",
  clavicle: "chest",
  scapula: "back-shoulders",
  ribs: "chest",
  sternum: "chest",
  trachea: "chest",
  thymus: "chest",
  diaphragm: "chest",
  esophagus: "chest",
  spine: "back-spine",
  liver: "abdomen",
  stomach: "abdomen",
  kidneys: "abdomen",
  pancreas: "abdomen",
  spleen: "abdomen",
  gallbladder: "abdomen",
  "adrenal-glands": "abdomen",
  "small-intestine": "abdomen",
  "large-intestine": "abdomen",
  appendix: "abdomen",
  bladder: "pelvis",
  rectum: "pelvis",
  pelvis: "pelvis",
  sacrum: "back-spine",
  coccyx: "back-spine",
  humerus: "arm",
  radius: "arm",
  ulna: "arm",
  "hand-bones": "arm",
  femur: "leg",
  patella: "leg",
  tibia: "leg",
  fibula: "leg",
  calcaneus: "back-ankle",
  metatarsals: "ankle",
  "foot-bones": "ankle",
  "achilles-tendon": "back-ankle",
};

export function bodyPartsForRound(round: number): readonly BodyPartId[] {
  return BODY_PART_ROUNDS[(Math.max(1, round) - 1) % BODY_PART_ROUNDS.length]!;
}

export function bodyPartRoundTitle(round: number) {
  return BODY_PART_ROUND_NAMES[(Math.max(1, round) - 1) % BODY_PART_ROUND_NAMES.length]!;
}

export function bodyPart(id: BodyPartId) {
  return BODY_PARTS.find((part) => part.id === id)!;
}
