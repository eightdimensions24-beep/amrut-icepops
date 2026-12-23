/**
 * Per-flavour art direction for the five-chapter 3D showcase.
 * Every chapter uses the same structure (entrance → rotation → flavour burst → info → exit) and
 * the same framing; these configs only change what makes each flavour its own.
 *
 * The fruit / spice pieces are visual flavour cues only, not ingredient claims
 * (the pack itself says "contains no fruit juice or pulp").
 */
import type { FlavourId } from './site';

export type PieceKind =
  | 'cumin' | 'spice' | 'iceCube' | 'iceShard' | 'droplet' | 'fleck'
  | 'rawMango' | 'orangeSlice' | 'petal' | 'mangoCube' | 'mangoSlice';

/** How the burst moves (each flavour has its own). */
export type BurstPattern = 'puff' | 'slice' | 'splash' | 'swirl' | 'bloom';

export type Piece = {
  kind: PieceKind;
  /** count on high-end devices (scaled down on mid / low) */
  count: number;
  colors: string[];
  size: [number, number];
  /** relative travel distance */
  speed: [number, number];
  /** turns over the whole burst */
  spin: number;
  /** 0…1 share of the burst before this piece type starts moving */
  delay: number;
};

/** Pose relative to the product's centre spot (units ≈ pop widths; ry in radians). */
export type Pose6 = { x: number; y: number; z: number; rx: number; ry: number; rz: number };

export type FlavourScene = {
  id: FlavourId;
  /** short label shown with the name */
  label: string;
  /** stage background: centre glow and edge colour */
  bg: [string, string];
  accent: string;
  keyLight: string;
  rim: string;
  /** where the product comes from and goes to */
  entry: Pose6;
  exit: Pose6;
  /** camera: orbit swing (rad) during the turn, extra zoom at the hero moment, hero angle of the product */
  camera: { orbit: number; dolly: number; heroRy: number; heroRz: number; lift: number };
  burst: {
    pattern: BurstPattern;
    /** chapter-local window in which the burst runs (it disperses at the end) */
    window: [number, number];
    /** main travel direction (normalised in code) */
    dir: [number, number, number];
    /** radius the pieces travel (product heights) */
    reach: number;
    pieces: Piece[];
  };
  /** chapter-local window for the text panel */
  text: [number, number];
};

const ICE = ['#e8f6ff', '#d4eefc', '#f6fbff'];

export const flavourScenes: FlavourScene[] = [
  {
    id: 'jeera-masala',
    label: 'Chatpata spice',
    bg: ['#f6ebdf', '#d9bf9f'],
    accent: '#8a5a2b',
    keyLight: '#fff1df',
    rim: '#c58b52',
    entry: { x: -3.2, y: -1.4, z: -2.5, rx: 0.3, ry: -2.4, rz: 0.6 },
    exit: { x: 2.6, y: 0.4, z: -6, rx: -0.2, ry: 1.2, rz: -0.5 },
    camera: { orbit: 0.16, dolly: 0.16, heroRy: -0.38, heroRz: -0.07, lift: 0.04 },
    burst: {
      pattern: 'puff',
      window: [0.26, 1.06],
      dir: [0, 0.35, 0.2],
      reach: 1.25,
      pieces: [
        { kind: 'cumin', count: 110, colors: ['#7a5230', '#8f6339', '#6a4526', '#a27244'], size: [0.85, 1.25], speed: [0.45, 1.05], spin: 1.6, delay: 0 },
        { kind: 'spice', count: 150, colors: ['#9a5b2e', '#5b3a22', '#b3714a', '#6d5560'], size: [0.6, 1.4], speed: [0.3, 1.15], spin: 1, delay: 0.04 },
        { kind: 'iceCube', count: 7, colors: ICE, size: [0.9, 1.3], speed: [0.55, 0.85], spin: 0.5, delay: 0.02 },
        { kind: 'droplet', count: 36, colors: ['#f1fbff', '#e2f3fb'], size: [0.6, 1.2], speed: [0.5, 1.1], spin: 0, delay: 0.06 },
      ],
    },
    text: [0.06, 0.96],
  },
  {
    id: 'kachi-keri',
    label: 'Khatta raw mango',
    bg: ['#eef8df', '#b5d98a'],
    accent: '#4f7f10',
    keyLight: '#f6ffe8',
    rim: '#8fc23a',
    entry: { x: 0.2, y: -0.3, z: 7.5, rx: -0.4, ry: 2.2, rz: -0.35 },
    exit: { x: -3, y: -0.6, z: -5, rx: 0.3, ry: -1.4, rz: 0.6 },
    camera: { orbit: -0.18, dolly: 0.2, heroRy: 0.34, heroRz: 0.06, lift: -0.02 },
    burst: {
      pattern: 'slice',
      window: [0.24, 1.06],
      dir: [1, 0.25, 0.35],
      reach: 1.45,
      pieces: [
        { kind: 'rawMango', count: 14, colors: ['#e9f2b8', '#dfeaa4', '#f1f6c9'], size: [0.85, 1.2], speed: [0.6, 1.1], spin: 1.2, delay: 0 },
        { kind: 'droplet', count: 56, colors: ['#b9dc5a', '#9fcd3c', '#d4ec8a'], size: [0.55, 1.15], speed: [0.5, 1.25], spin: 0, delay: 0.03 },
        { kind: 'iceShard', count: 22, colors: ICE, size: [0.6, 1.2], speed: [0.4, 1], spin: 1.4, delay: 0.02 },
        { kind: 'fleck', count: 70, colors: ['#7fb52a', '#a6d24c', '#5d8f1c'], size: [0.5, 1], speed: [0.35, 1.2], spin: 2, delay: 0.05 },
      ],
    },
    text: [0.06, 0.96],
  },
  {
    id: 'orange-blast',
    label: 'Zesty citrus',
    bg: ['#fff0df', '#ffbf7a'],
    accent: '#c2410c',
    keyLight: '#fff3e2',
    rim: '#ff9a3c',
    entry: { x: 3.4, y: 0.6, z: -1.5, rx: -0.2, ry: 2.6, rz: -0.7 },
    exit: { x: 0.4, y: 3.2, z: -5, rx: -0.6, ry: -1.1, rz: 0.4 },
    camera: { orbit: 0.2, dolly: 0.18, heroRy: -0.32, heroRz: -0.08, lift: 0.05 },
    burst: {
      pattern: 'splash',
      window: [0.26, 1.06],
      dir: [0, 1, 0.15],
      reach: 1.4,
      pieces: [
        { kind: 'orangeSlice', count: 11, colors: ['#ff9a1f'], size: [0.85, 1.25], speed: [0.55, 1], spin: 1.1, delay: 0 },
        { kind: 'droplet', count: 110, colors: ['#ff9b21', '#ffb347', '#ff8a10', '#ffc46b'], size: [0.5, 1.25], speed: [0.4, 1.3], spin: 0, delay: 0.02 },
        { kind: 'iceShard', count: 14, colors: ICE, size: [0.6, 1.1], speed: [0.45, 0.95], spin: 1.2, delay: 0.03 },
        { kind: 'fleck', count: 60, colors: ['#ff7a00', '#ffa53a', '#ffd08a'], size: [0.5, 1], speed: [0.4, 1.2], spin: 2, delay: 0.05 },
      ],
    },
    text: [0.06, 0.96],
  },
  {
    id: 'rose',
    label: 'Gulab, soft & floral',
    bg: ['#fff0f5', '#f6a9c7'],
    accent: '#be185d',
    keyLight: '#fff1f6',
    rim: '#ff7aa8',
    entry: { x: -0.2, y: 0.5, z: 7.5, rx: 0.3, ry: -2.6, rz: 0.45 },
    exit: { x: -2.8, y: 1.8, z: -5.5, rx: 0.4, ry: 1.6, rz: 0.8 },
    camera: { orbit: -0.14, dolly: 0.15, heroRy: 0.36, heroRz: 0.07, lift: 0.02 },
    burst: {
      pattern: 'swirl',
      window: [0.22, 1.06],
      dir: [0, 1, 0],
      reach: 1.35,
      pieces: [
        { kind: 'petal', count: 64, colors: ['#e8357a', '#f05a92', '#d61f63', '#f78ab0'], size: [0.8, 1.3], speed: [0.5, 1.1], spin: 1.3, delay: 0 },
        { kind: 'droplet', count: 32, colors: ['#ff9cc0', '#ffc2d8'], size: [0.5, 1], speed: [0.5, 1.1], spin: 0, delay: 0.06 },
        { kind: 'iceShard', count: 18, colors: ICE, size: [0.5, 0.95], speed: [0.45, 1], spin: 1, delay: 0.04 },
        { kind: 'fleck', count: 54, colors: ['#ffd1e1', '#ffb3cd', '#ffffff'], size: [0.4, 0.9], speed: [0.5, 1.2], spin: 1, delay: 0.08 },
      ],
    },
    text: [0.06, 0.96],
  },
  {
    id: 'mango',
    label: 'Ripe & golden',
    bg: ['#fff7dc', '#ffd263'],
    accent: '#b45309',
    keyLight: '#fff6dc',
    rim: '#ffbe2e',
    entry: { x: -3.4, y: 1.4, z: -2, rx: -0.3, ry: -2.3, rz: 0.7 },
    exit: { x: 0, y: -0.4, z: 0.4, rx: 0, ry: 0, rz: 0 }, // stays for the finale
    camera: { orbit: 0.15, dolly: 0.2, heroRy: -0.36, heroRz: -0.06, lift: 0.03 },
    burst: {
      pattern: 'bloom',
      window: [0.24, 1.06],
      dir: [0.2, 0.3, 0.4],
      reach: 1.3,
      pieces: [
        { kind: 'mangoCube', count: 30, colors: ['#ffb21a', '#ffc233', '#f6a10c'], size: [0.8, 1.25], speed: [0.45, 1.05], spin: 0.9, delay: 0 },
        { kind: 'mangoSlice', count: 8, colors: ['#ffb81c'], size: [0.9, 1.2], speed: [0.6, 0.95], spin: 0.7, delay: 0.02 },
        { kind: 'droplet', count: 60, colors: ['#ffc21f', '#ffad0a', '#ffd35c'], size: [0.5, 1.2], speed: [0.45, 1.2], spin: 0, delay: 0.04 },
        { kind: 'iceShard', count: 16, colors: ICE, size: [0.55, 1.05], speed: [0.4, 0.95], spin: 1.1, delay: 0.03 },
        { kind: 'fleck', count: 50, colors: ['#ffd76a', '#ffb000', '#fff0b3'], size: [0.4, 0.9], speed: [0.4, 1.2], spin: 1.5, delay: 0.06 },
      ],
    },
    text: [0.06, 0.96],
  },
];
