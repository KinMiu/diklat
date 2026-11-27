export const MASTER_KEWENANGAN = [
  "Basic AVSEC",
  "Screener / Junior AVSEC",
  "Supervisor / Senior AVSEC",
  "Marshaller",
  "BTT (Baggage Towing Tractor)",
  "Pushback Car",
  "Garbarata",
  "PK-PPK",
  "HLM",
  "HLO",
] as const

export type Kewenangan = (typeof MASTER_KEWENANGAN)[number]

export const KEWENANGAN_SHORT_CODE: Record<Kewenangan, string> = {
  "Basic AVSEC": "AVSEC",
  "Screener / Junior AVSEC": "SCRN",
  "Supervisor / Senior AVSEC": "SPV",
  Marshaller: "MRSH",
  "BTT (Baggage Towing Tractor)": "BTT",
  "Pushback Car": "PBC",
  Garbarata: "AVB",
  "PK-PPK": "PKPPK",
  HLM: "HLM",
  HLO: "HLO",
}
