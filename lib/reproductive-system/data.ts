export type ReproductivePanel = "male" | "female";

export type ReproductivePartId =
  | "bladder"
  | "prostate"
  | "seminal-vesicle"
  | "vas-deferens"
  | "epididymis"
  | "testis"
  | "scrotum"
  | "penis"
  | "urethra"
  | "corpus-cavernosum"
  | "corpus-spongiosum"
  | "glans-penis"
  | "cowpers-gland"
  | "foreskin"
  | "uterus"
  | "endometrium"
  | "myometrium"
  | "cervix"
  | "vagina"
  | "vulva"
  | "clitoris"
  | "urethral-opening"
  | "labia-majora"
  | "labia-minora"
  | "ovaries"
  | "fallopian-tubes"
  | "fimbriae"
  | "ovarian-ligament";

export type ReproductivePart = {
  id: ReproductivePartId;
  name: string;
  panel: ReproductivePanel;
  hint: string;
  color: string;
};

export const REPRODUCTIVE_PARTS: readonly ReproductivePart[] = [
  { id: "bladder", name: "Bladder", panel: "male", hint: "Stores urine above the prostate", color: "#8DCBE3" },
  { id: "prostate", name: "Prostate", panel: "male", hint: "Gland below the bladder that surrounds the urethra", color: "#D99AAA" },
  { id: "seminal-vesicle", name: "Seminal vesicle", panel: "male", hint: "Paired gland behind the bladder that makes seminal fluid", color: "#E8BD7A" },
  { id: "vas-deferens", name: "Vas deferens", panel: "male", hint: "Tube carrying sperm from the epididymis toward the urethra", color: "#E5B26E" },
  { id: "epididymis", name: "Epididymis", panel: "male", hint: "Coiled structure along the top of each testis where sperm mature", color: "#E8B867" },
  { id: "testis", name: "Testis", panel: "male", hint: "Male gonad that makes sperm and testosterone", color: "#EDA9B4" },
  { id: "scrotum", name: "Scrotum", panel: "male", hint: "External sac holding the testes", color: "#D9A08F" },
  { id: "penis", name: "Penis", panel: "male", hint: "External organ containing the erectile tissues and urethra", color: "#E59AA6" },
  { id: "urethra", name: "Urethra", panel: "male", hint: "Tube carrying urine and semen through the penis", color: "#F3D37F" },
  { id: "corpus-cavernosum", name: "Corpus cavernosum", panel: "male", hint: "Dorsal erectile tissue of the penis", color: "#B86E8E" },
  { id: "corpus-spongiosum", name: "Corpus spongiosum", panel: "male", hint: "Ventral erectile tissue surrounding the urethra", color: "#D3819A" },
  { id: "glans-penis", name: "Glans penis", panel: "male", hint: "Sensitive expanded tip of the penis", color: "#D77F93" },
  { id: "cowpers-gland", name: "Cowper's gland", panel: "male", hint: "Small paired glands below the prostate (bulbourethral glands)", color: "#9FC7B6" },
  { id: "foreskin", name: "Foreskin", panel: "male", hint: "Fold of skin (prepuce) covering the glans", color: "#F1C8BB" },

  { id: "uterus", name: "Uterus", panel: "female", hint: "Muscular organ where a fetus develops", color: "#E79BAA" },
  { id: "endometrium", name: "Endometrium", panel: "female", hint: "Inner lining of the uterus", color: "#F4B9C6" },
  { id: "myometrium", name: "Myometrium", panel: "female", hint: "Thick muscular wall of the uterus", color: "#D98AA0" },
  { id: "cervix", name: "Cervix", panel: "female", hint: "Narrow lower neck of the uterus", color: "#DD8CA2" },
  { id: "vagina", name: "Vagina", panel: "female", hint: "Canal leading from the cervix to the outside", color: "#C97E95" },
  { id: "vulva", name: "Vulva", panel: "female", hint: "Collective name for the external female genitalia", color: "#E2A18F" },
  { id: "clitoris", name: "Clitoris", panel: "female", hint: "Sensitive erectile organ at the front of the vulva", color: "#E68DA6" },
  { id: "urethral-opening", name: "Urethral opening", panel: "female", hint: "Opening of the urethra between the clitoris and vagina", color: "#F0D17B" },
  { id: "labia-majora", name: "Labia majora", panel: "female", hint: "Outer skin folds of the vulva", color: "#DBA291" },
  { id: "labia-minora", name: "Labia minora", panel: "female", hint: "Inner folds of the vulva", color: "#E6A7B4" },
  { id: "ovaries", name: "Ovaries", panel: "female", hint: "Paired gonads that release eggs and make hormones", color: "#EDBF78" },
  { id: "fallopian-tubes", name: "Fallopian tubes", panel: "female", hint: "Paired tubes carrying an egg from the ovary to the uterus", color: "#D88AA2" },
  { id: "fimbriae", name: "Fimbriae", panel: "female", hint: "Finger-like fringe at the end of each fallopian tube", color: "#E2A0B0" },
  { id: "ovarian-ligament", name: "Ovarian ligament", panel: "female", hint: "Band anchoring each ovary to the uterus", color: "#F0C4A2" },
] as const;

export const REPRODUCTIVE_ROUNDS: readonly (readonly ReproductivePartId[])[] = [
  ["testis", "epididymis", "vas-deferens", "prostate", "penis", "ovaries", "fallopian-tubes", "uterus", "cervix", "vagina"],
  ["bladder", "seminal-vesicle", "urethra", "cowpers-gland", "glans-penis", "endometrium", "myometrium", "fimbriae", "clitoris", "vulva"],
  ["scrotum", "corpus-cavernosum", "corpus-spongiosum", "foreskin", "vas-deferens", "labia-majora", "labia-minora", "urethral-opening", "ovarian-ligament", "ovaries"],
] as const;

export const REPRODUCTIVE_ROUND_NAMES = [
  "Foundations",
  "Glands & external anatomy",
  "Detailed structures",
] as const;

export const PANEL_LABELS: Record<ReproductivePanel, string> = {
  male: "Male reproductive system",
  female: "Female reproductive system",
};

export function reproductivePartsForRound(round: number): readonly ReproductivePartId[] {
  return REPRODUCTIVE_ROUNDS[(Math.max(1, round) - 1) % REPRODUCTIVE_ROUNDS.length]!;
}

export function reproductiveRoundTitle(round: number) {
  return REPRODUCTIVE_ROUND_NAMES[(Math.max(1, round) - 1) % REPRODUCTIVE_ROUND_NAMES.length]!;
}

export function reproductivePart(id: ReproductivePartId) {
  return REPRODUCTIVE_PARTS.find((part) => part.id === id)!;
}

export function panelImage(panel: ReproductivePanel) {
  return panel === "male"
    ? "/reproductive-system/male-reproductive.svg"
    : "/reproductive-system/female-reproductive.svg";
}
