/**
 * Draws the inside of the cha chaan teng for the storefront animation.
 *
 * The room is described as simple 3D boxes (walls, booths, tables, chairs) and
 * flattened into SVG shapes with one-point perspective, so everything lines up
 * on the same vanishing point. Colours come from CSS classes (see
 * StorefrontInterior.astro), which read the --room-* tokens.
 */

/** The SVG drawing area. */
export const ROOM_VIEW = { width: 1600, height: 900 };

/** Where the aisle disappears to, and how wide the lens is. */
const CENTRE_X = 800;
const CENTRE_Y = 380;
const FOCAL = 800;

/** Sizes in metres. x = left/right of the aisle, y = below (+) or above (-) eye level, z = distance ahead. */
const HALF_WIDTH = 2.2;
const FLOOR = 1.5;
const CEILING = -1.3;
const NEAR = 0.9;
const FAR = 12;
const DADO = 0.3; // where the wall tiles stop and the wood panelling starts
const AISLE = 0.95; // inner edge of the booths
const BACK_TOP = 0.6; // top of a booth back
const SEAT = 1.05; // top of a seat cushion
const TABLE = 0.75; // table top
const BACK_THICK = 0.2;
const SEAT_DEPTH = 0.5;
const CHAIR_HALF = 0.2; // half the width of a chair seat
const CHAIR_TOP = 0.65; // top of a chair's backrest
const CHAIR_PANEL = 0.85; // bottom of a chair's backrest panel

type Point3 = [x: number, y: number, z: number];
/** Left (-1) or right (1) of the aisle. */
type Side = -1 | 1;
type Facing = 'toward' | 'away' | 'wall';

export interface RoomShape {
  kind: 'polygon' | 'polyline';
  cls: string;
  points: string;
  /** Line thickness, for legs that get thinner with distance. */
  width?: number;
}

const round = (n: number) => Math.round(n * 10) / 10;

/** Flattens a point in the room onto the drawing. */
export function project([x, y, z]: Point3): [number, number] {
  return [round(CENTRE_X + (FOCAL * x) / z), round(CENTRE_Y + (FOCAL * y) / z)];
}

export function buildRoom(): RoomShape[] {
  const shapes: RoomShape[] = [];
  const points = (list: Point3[]) => list.map((point) => project(point).join(',')).join(' ');
  const quad = (cls: string, a: Point3, b: Point3, c: Point3, d: Point3) =>
    shapes.push({ kind: 'polygon', cls, points: points([a, b, c, d]) });
  const line = (cls: string, a: Point3, b: Point3) => shapes.push({ kind: 'polyline', cls, points: points([a, b]) });

  // ----- ceiling and floor -----
  quad('r-ceiling', [-HALF_WIDTH, CEILING, NEAR], [HALF_WIDTH, CEILING, NEAR], [HALF_WIDTH, CEILING, FAR], [-HALF_WIDTH, CEILING, FAR]);
  quad('r-floor', [-HALF_WIDTH, FLOOR, NEAR], [HALF_WIDTH, FLOOR, NEAR], [HALF_WIDTH, FLOOR, FAR], [-HALF_WIDTH, FLOOR, FAR]);
  for (let x = -1.8; x <= 1.81; x += 0.4) line('r-grout', [x, FLOOR, NEAR], [x, FLOOR, FAR]);
  for (let z = 1.2; z <= FAR; z += 0.4) line('r-grout', [-HALF_WIDTH, FLOOR, z], [HALF_WIDTH, FLOOR, z]);

  // ----- side walls: tiles below, wood panelling above, paper menus stuck on -----
  const posters: [from: number, to: number, cls: string][] = [
    [2.6, 3.5, 'r-paper-yellow'],
    [4.2, 5.0, 'r-paper-pink'],
    [5.8, 6.9, 'r-paper'],
    [7.6, 8.4, 'r-paper-yellow'],
    [9.2, 10.2, 'r-paper-mint'],
  ];
  for (const side of [-1, 1]) {
    const wall = side * HALF_WIDTH;
    quad('r-wall-upper', [wall, CEILING, NEAR], [wall, CEILING, FAR], [wall, DADO, FAR], [wall, DADO, NEAR]);
    quad('r-wall-tile', [wall, DADO, NEAR], [wall, DADO, FAR], [wall, FLOOR, FAR], [wall, FLOOR, NEAR]);
    quad('r-rail', [wall, DADO - 0.07, NEAR], [wall, DADO - 0.07, FAR], [wall, DADO, FAR], [wall, DADO, NEAR]);
    for (let z = 1; z <= FAR; z += 0.5) line('r-grout', [wall, DADO, z], [wall, FLOOR, z]);
    for (const y of [0.7, 1.1]) line('r-grout', [wall, y, NEAR], [wall, y, FAR]);
    for (const [from, to, cls] of posters) {
      quad(cls, [wall, -0.8, from], [wall, -0.8, to], [wall, -0.1, to], [wall, -0.1, from]);
      for (const y of [-0.62, -0.45, -0.28]) line('r-ink', [wall, y, from + 0.12], [wall, y, to - 0.12]);
    }
  }

  // ----- back wall: kitchen hatch over a red counter, menu boards either side of the clock -----
  quad('r-wall-upper', [-HALF_WIDTH, CEILING, FAR], [HALF_WIDTH, CEILING, FAR], [HALF_WIDTH, DADO, FAR], [-HALF_WIDTH, DADO, FAR]);
  quad('r-wall-tile', [-HALF_WIDTH, DADO, FAR], [HALF_WIDTH, DADO, FAR], [HALF_WIDTH, FLOOR, FAR], [-HALF_WIDTH, FLOOR, FAR]);
  quad('r-dark', [-1.15, -0.45, FAR], [1.15, -0.45, FAR], [1.15, 0.55, FAR], [-1.15, 0.55, FAR]);
  quad('r-glow', [-0.95, -0.3, FAR], [0.95, -0.3, FAR], [0.95, 0.5, FAR], [-0.95, 0.5, FAR]);
  quad('r-counter', [-1.35, 0.55, FAR], [1.35, 0.55, FAR], [1.35, FLOOR, FAR], [-1.35, FLOOR, FAR]);
  quad('r-chrome', [-1.4, 0.48, FAR], [1.4, 0.48, FAR], [1.4, 0.58, FAR], [-1.4, 0.58, FAR]);
  for (const side of [-1, 1]) {
    quad('r-paper-yellow', [side * 0.55, -1.12, FAR], [side * 1.95, -1.12, FAR], [side * 1.95, -0.62, FAR], [side * 0.55, -0.62, FAR]);
    for (const y of [-1.0, -0.87, -0.74]) line('r-ink', [side * 0.7, y, FAR], [side * 1.8, y, FAR]);
  }

  // ----- strip lights down the ceiling -----
  for (const z of [10.4, 8.4, 6.4, 4.4, 2.4]) {
    quad('r-light', [-0.45, CEILING + 0.01, z], [0.45, CEILING + 0.01, z], [0.45, CEILING + 0.01, z + 0.3], [-0.45, CEILING + 0.01, z + 0.3]);
  }

  // ----- seating: booths and loose tables along both sides, the aisle down the middle left clear -----
  // A leg or post gets thinner the further away it is.
  const legWidth = (z: number) => Math.max(1, round((FOCAL * 0.035) / z));
  const stroke = (cls: string, a: Point3, b: Point3, width: number) =>
    shapes.push({ kind: 'polyline', cls, points: points([a, b]), width });
  const shape = (cls: string, list: Point3[]) => shapes.push({ kind: 'polygon', cls, points: points(list) });
  const circle = (x: number, y: number, z: number, r: number): Point3[] =>
    Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2;
      return [x + r * Math.cos(angle), y, z + r * Math.sin(angle)];
    });

  /** A chair. "toward" faces us, "away" faces the back wall, "wall" faces the side wall. */
  const chair = (side: Side, cx: number, cz: number, facing: Facing) => {
    const [x0, x1, z0, z1] = [cx - CHAIR_HALF, cx + CHAIR_HALF, cz - CHAIR_HALF, cz + CHAIR_HALF];
    const aisleX = side > 0 ? x0 : x1;
    const isBack = (x: number, z: number) =>
      facing === 'toward' ? z === z1 : facing === 'away' ? z === z0 : x === aisleX;
    const width = legWidth(cz);

    // legs: the two at the back run up to the top of the backrest
    for (const [x, z] of [[x0, z1], [x1, z1], [x0, z0], [x1, z0]]) {
      stroke('r-leg', [x, FLOOR, z], [x, isBack(x, z) ? CHAIR_TOP : SEAT, z], width);
    }

    const backrest = () =>
      facing === 'wall'
        ? quad('r-chair', [aisleX, CHAIR_TOP, z0], [aisleX, CHAIR_TOP, z1], [aisleX, CHAIR_PANEL, z1], [aisleX, CHAIR_PANEL, z0])
        : quad(
            'r-chair',
            [x0, CHAIR_TOP, facing === 'toward' ? z1 : z0],
            [x1, CHAIR_TOP, facing === 'toward' ? z1 : z0],
            [x1, CHAIR_PANEL, facing === 'toward' ? z1 : z0],
            [x0, CHAIR_PANEL, facing === 'toward' ? z1 : z0],
          );

    if (facing === 'toward') backrest();
    quad('r-chair-seat', [x0, SEAT, z0], [x1, SEAT, z0], [x1, SEAT, z1], [x0, SEAT, z1]);
    quad('r-chair-edge', [x0, SEAT, z0], [x1, SEAT, z0], [x1, SEAT + 0.04, z0], [x0, SEAT + 0.04, z0]);
    if (facing !== 'toward') backrest();
  };

  /** A small square table with a paper menu on it, and chairs on the sides listed. */
  const squareTable = (side: Side, xc: number, zc: number, size: number, chairs: Facing[]) => {
    const half = size / 2;
    const aisleX = xc - side * half;
    const wallX = xc + side * half;
    const [near, far] = [zc - half, zc + half];
    const width = legWidth(zc);

    if (chairs.includes('toward')) chair(side, xc, far + 0.15, 'toward');
    for (const [x, z] of [[aisleX, far], [wallX, far], [aisleX, near], [wallX, near]]) {
      const inset = side * 0.05;
      stroke('r-leg', [x + (x === aisleX ? inset : -inset), FLOOR, z], [x + (x === aisleX ? inset : -inset), TABLE, z], width);
    }
    quad('r-table', [aisleX, TABLE, near], [wallX, TABLE, near], [wallX, TABLE, far], [aisleX, TABLE, far]);
    quad('r-paper', [xc - side * 0.05, TABLE - 0.005, near + 0.1], [xc + side * 0.22, TABLE - 0.005, near + 0.1], [xc + side * 0.22, TABLE - 0.005, far - 0.12], [xc - side * 0.05, TABLE - 0.005, far - 0.12]);
    quad('r-table-edge', [aisleX, TABLE, near], [aisleX, TABLE, far], [aisleX, TABLE + 0.05, far], [aisleX, TABLE + 0.05, near]);
    quad('r-table-edge', [aisleX, TABLE, near], [wallX, TABLE, near], [wallX, TABLE + 0.05, near], [aisleX, TABLE + 0.05, near]);
    if (chairs.includes('wall')) chair(side, aisleX - side * 0.15, zc, 'wall');
    if (chairs.includes('away')) chair(side, xc, near - 0.15, 'away');
  };

  /** A round table on a single post, and chairs on the sides listed. */
  const roundTable = (side: Side, xc: number, zc: number, radius: number, chairs: Facing[]) => {
    const width = legWidth(zc);

    if (chairs.includes('toward')) chair(side, xc, zc + radius + 0.1, 'toward');
    shape('r-foot', circle(xc, FLOOR - 0.005, zc, 0.2));
    stroke('r-leg', [xc, FLOOR, zc], [xc, TABLE, zc], width * 1.8);
    shape('r-table-edge', circle(xc, TABLE + 0.05, zc, radius));
    shape('r-table', circle(xc, TABLE, zc, radius));
    if (chairs.includes('wall')) chair(side, xc - side * (radius + 0.1), zc, 'wall');
    if (chairs.includes('away')) chair(side, xc, zc - radius - 0.1, 'away');
  };

  /** A booth: two padded benches facing each other across a table, the near one starting at zNear. */
  const booth = (side: Side, zNear: number) => {
    const wall = side * HALF_WIDTH;
    const inner = side * AISLE;
    const farBack = zNear + 1.6;

    // the far bench: its padded back, then its seat, which faces us
    quad('r-leather-side', [inner, BACK_TOP, farBack], [inner, BACK_TOP, farBack + BACK_THICK], [inner, FLOOR, farBack + BACK_THICK], [inner, FLOOR, farBack]);
    quad('r-leather-top', [wall, BACK_TOP, farBack], [inner, BACK_TOP, farBack], [inner, BACK_TOP, farBack + BACK_THICK], [wall, BACK_TOP, farBack + BACK_THICK]);
    quad('r-leather', [wall, BACK_TOP, farBack], [inner, BACK_TOP, farBack], [inner, FLOOR, farBack], [wall, FLOOR, farBack]);
    for (const fraction of [0.33, 0.66]) {
      const x = inner + (wall - inner) * fraction;
      line('r-seam', [x, BACK_TOP + 0.06, farBack], [x, SEAT, farBack]);
    }
    const seatFront = farBack - SEAT_DEPTH;
    quad('r-leather-top', [wall, SEAT, seatFront], [inner, SEAT, seatFront], [inner, SEAT, farBack], [wall, SEAT, farBack]);
    quad('r-leather-side', [inner, SEAT, seatFront], [inner, SEAT, farBack], [inner, FLOOR, farBack], [inner, FLOOR, seatFront]);
    quad('r-leather-front', [wall, SEAT, seatFront], [inner, SEAT, seatFront], [inner, FLOOR, seatFront], [wall, FLOOR, seatFront]);

    // the near bench's seat, which faces away from us across the table
    const nearSeat = zNear + BACK_THICK;
    quad('r-leather-side', [inner, SEAT, nearSeat], [inner, SEAT, nearSeat + SEAT_DEPTH], [inner, FLOOR, nearSeat + SEAT_DEPTH], [inner, FLOOR, nearSeat]);

    // the table between them
    const tableNear = zNear + 0.55;
    const tableFar = zNear + 1.25;
    const edge = side * 1.0;
    quad('r-table', [wall, TABLE, tableNear], [edge, TABLE, tableNear], [edge, TABLE, tableFar], [wall, TABLE, tableFar]);
    quad('r-paper', [side * 1.95, TABLE - 0.005, tableNear + 0.18], [side * 1.35, TABLE - 0.005, tableNear + 0.18], [side * 1.35, TABLE - 0.005, tableFar - 0.12], [side * 1.95, TABLE - 0.005, tableFar - 0.12]);
    quad('r-table-edge', [edge, TABLE, tableNear], [edge, TABLE, tableFar], [edge, TABLE + 0.07, tableFar], [edge, TABLE + 0.07, tableNear]);
    quad('r-table-edge', [wall, TABLE, tableNear], [edge, TABLE, tableNear], [edge, TABLE + 0.07, tableNear], [wall, TABLE + 0.07, tableNear]);

    // the near bench's padded back, closest to us
    quad('r-leather-side', [inner, BACK_TOP, zNear], [inner, BACK_TOP, nearSeat], [inner, FLOOR, nearSeat], [inner, FLOOR, zNear]);
    quad('r-leather-top', [wall, BACK_TOP, zNear], [inner, BACK_TOP, zNear], [inner, BACK_TOP, nearSeat], [wall, BACK_TOP, nearSeat]);
    quad('r-leather', [wall, BACK_TOP, zNear], [inner, BACK_TOP, zNear], [inner, FLOOR, zNear], [wall, FLOOR, zNear]);
    for (const fraction of [0.33, 0.66]) {
      const x = inner + (wall - inner) * fraction;
      line('r-seam', [x, BACK_TOP + 0.06, zNear], [x, SEAT, zNear]);
    }
  };

  // The floor plan. z is roughly the middle of each piece; pieces are drawn from the far end
  // towards us, so nearer ones cover farther ones.
  const plan: { side: Side; z: number; draw: () => void }[] = [
    // left side: booths at the back, loose tables near the door
    { side: -1, z: 10.1, draw: () => booth(-1, 9.2) },
    { side: -1, z: 8.1, draw: () => booth(-1, 7.2) },
    { side: -1, z: 5.5, draw: () => squareTable(-1, -1.65, 5.5, 0.6, ['toward', 'away', 'wall']) },
    { side: -1, z: 3.7, draw: () => roundTable(-1, -1.6, 3.7, 0.35, ['toward', 'away']) },
    { side: -1, z: 2.1, draw: () => squareTable(-1, -1.65, 2.1, 0.6, ['toward', 'wall']) },
    // right side: a mix of round and square tables around one booth
    { side: 1, z: 10.6, draw: () => squareTable(1, 1.65, 10.6, 0.6, ['toward', 'away']) },
    { side: 1, z: 8.8, draw: () => roundTable(1, 1.6, 8.8, 0.35, ['toward', 'away', 'wall']) },
    { side: 1, z: 6.7, draw: () => booth(1, 5.8) },
    { side: 1, z: 4.5, draw: () => squareTable(1, 1.65, 4.5, 0.6, ['toward', 'wall']) },
    { side: 1, z: 2.6, draw: () => roundTable(1, 1.6, 2.6, 0.35, ['toward', 'away']) },
  ];
  plan.sort((a, b) => b.z - a.z).forEach((piece) => piece.draw());

  return shapes;
}

/** The wall clock on the back wall. */
export function clockPosition() {
  const [cx, cy] = project([0, -0.87, FAR]);
  return { cx, cy, r: round((FOCAL * 0.2) / FAR) };
}

/** The vanishing point as percentages, for CSS transform-origin. */
export const VANISHING_POINT = {
  x: `${(CENTRE_X / ROOM_VIEW.width) * 100}%`,
  y: `${round((CENTRE_Y / ROOM_VIEW.height) * 100)}%`,
};
