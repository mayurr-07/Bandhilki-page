export type FinishKey = "Ivory" | "Orange" | "Gold";

export interface InstanceMaterialSpec {
  bodyColor: string;
  bodyRoughness: number;
  bodyMetalness: number;
  bodyBumpScale: number;
  nailColor: string;
  nailRoughness: number;
  nailMetalness: number;
}

export interface HandInstanceMeta {
  index: number;
  name: string;
  finish: FinishKey;
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
  material: InstanceMaterialSpec;
  clearanceToNextMm: number;
}

export interface ConnectionMeta {
  index: number;
  label: string;
  center: [number, number, number];
  minGapMm: number;
}

export interface CircleTransformsMeta {
  version: string;
  source: string;
  masterGlb: string;
  seamSmoothed: {
    method: string;
    windowZ: [number, number];
    nonManifoldEdges: number;
    boundaryHoles: number;
  };
  topology: {
    vertsPerHand: number;
    polysPerHand: number;
    quadsPerHand: number;
    trisPerHand: number;
    ngonsPerHand: number;
    nailPolysPerHand: number;
    totalSceneQuads: number;
  };
  validation: {
    bvhOverlapsAllPairs: Record<string, number>;
    overlapCount: number;
    connectionGapsMm: number[];
    minClearanceMm: number;
  };
  sculpture: {
    outerDiameterMm: number;
    innerVoidDiameterMm: number;
    voidRatio: number;
    depthMm: number;
    forearmExtensionMm: number;
    poseParams: Record<string, number[]>;
    pinkySplayDeg: number;
    palmarCreaseScale: number;
    boundsSize: [number, number, number];
    maxExtent: number;
  };
  materialSlots: {
    body: string;
    nail: string;
  };
  instances: HandInstanceMeta[];
  connections: ConnectionMeta[];
}

export type IntroPhase =
  | "preparing"
  | "void"
  | "monument"
  | "connection"
  | "identity"
  | "hero"
  | "settled"
  | "fallback";
