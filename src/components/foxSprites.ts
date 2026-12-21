export type FoxSpriteName =
  | 'idle1'
  | 'idle2'
  | 'blink'
  | 'walk1'
  | 'walk2'
  | 'walk3'
  | 'walk4'
  | 'sit1'
  | 'sit2'
  | 'grabbed'
  | 'airborne'
  | 'happy'
  | 'scoop1'
  | 'scoop2'
  | 'throw'
  | 'sleep1'
  | 'sleep2';

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  fill: string;
}

export const SPRITE_COLS = 20;
export const SPRITE_ROWS = 16;

const PALETTE: Record<string, string> = {
  k: '#18181b', // crisp dark outline & paw/nose tips
  e: '#09090b', // deep glossy eye
  d: '#52525b', // muted slate / closed blink / shadow outline
  g: '#a1a1aa', // cool grey shadow fur & far legs
  s: '#e4e4e7', // soft icy silver belly & tail shading
  i: '#cbd5e1', // inner ear frost tint
  w: '#ffffff', // pure snow-white fur
};

const RAW_SPRITES: Record<FoxSpriteName, readonly string[]> = {
  idle1: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '.kkk....kwwwewwwewk.',
    'kwwwk...kwwwwwwwwwkk',
    'kwwwwk..kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwk...',
    '..ksswwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '......kwwgk.kwwgk...',
    '......kwkgk.kwkgk...',
    '......ksksk.ksksk...',
    '......kkkkk.kkkkk...',
  ],
  idle2: [
    '....................',
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '..kkk...kwwwwwwwwwk.',
    '.kwwwk..kwwwewwwewk.',
    'kwwwwk..kwwwwwwwwwkk',
    'kwwwwsk.kssswwwwwwk.',
    '.kwwwwskwwwwwwsssk..',
    '..kwwwwwwwwwwwwwk...',
    '...ksswwwwwwwwwwk...',
    '....kkwwwwwwwwwwk...',
    '......kwwgk.kwwgk...',
    '......kwkgk.kwkgk...',
    '......ksksk.ksksk...',
    '......kkkkk.kkkkk...',
  ],
  blink: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '.kkk....kwwwdwwwdwk.',
    'kwwwk...kwwwwwwwwwkk',
    'kwwwwk..kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwk...',
    '..ksswwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '......kwwgk.kwwgk...',
    '......kwkgk.kwkgk...',
    '......ksksk.ksksk...',
    '......kkkkk.kkkkk...',
  ],
  walk1: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '........kwwwewwwewk.',
    'kkk.....kwwwwwwwwwkk',
    'kwwkk...kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwk...',
    '..ksswwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '.....kwwk..kwwk.kgk.',
    '....kwwk...kgk...ksk',
    '....ksk....kkk...kkk',
    '....kkk.............',
  ],
  walk2: [
    '....................',
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '..kkk...kwwwwwwwwwk.',
    '.kwwwk..kwwwewwwewk.',
    'kwwwwk..kwwwwwwwwwkk',
    'kwwwwsk.kssswwwwwwk.',
    '.kwwwwskwwwwwwsssk..',
    '..kwwwwwwwwwwwwwk...',
    '...ksswwwwwwwwwwk...',
    '....kkwwwwwwwwwwk...',
    '......kwwgk.kwwgk...',
    '......ksksk.ksksk...',
    '......kkkkk.kkkkk...',
    '....................',
  ],
  walk3: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '.kkk....kwwwewwwewk.',
    'kwwwk...kwwwwwwwwwkk',
    'kwwwwk..kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwk...',
    '..ksswwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '......kgkkwwk..kwwk.',
    '......ksk.kgk...ksk.',
    '......kkk.kkk...kkk.',
    '....................',
  ],
  walk4: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '........kwwwewwwewk.',
    '.kkk....kwwwwwwwwwkk',
    'kwwwk...kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwk...',
    '..ksswwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '......kwwgk.kwwgk...',
    '......ksksk.ksksk...',
    '......kkkkk.kkkkk...',
    '....................',
  ],
  sit1: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '........kwwwewwwewk.',
    '........kwwwwwwwwwkk',
    '........kssswwwwwwk.',
    '.......kwwwwwwsssk..',
    '......kwwwwwwwwwk...',
    '..kk..kwwwwwwwwwk...',
    '.kwwk.ksswwwwwwwk...',
    'kwwwwkkwwwwk.kwwk...',
    'kwwwwsswwwwk.kwwk...',
    '.ksswwwwsssk.kssk...',
    '..kkkkkkkkkk.kkkk...',
  ],
  sit2: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '........kwwwewwwewk.',
    '........kwwwwwwwwwkk',
    '........kssswwwwwwk.',
    '.......kwwwwwwsssk..',
    '.kk...kwwwwwwwwwk...',
    'kwwk..kwwwwwwwwwk...',
    'kwwwk.ksswwwwwwwk...',
    'kwwwwkkwwwwk.kwwk...',
    '.kwwwsswwwwk.kwwk...',
    '..ksswwwwssk.kssk...',
    '...kkkkkkkkk.kkkk...',
  ],
  grabbed: [
    '....................',
    '........k......k....',
    '.......kwk....kwk...',
    '.......kwik..kwik...',
    '.......kwwwwwwwwwk..',
    '.......kwwwewwwewk..',
    '.......kwwwewwwewkk.',
    '.......kssswwwwwwk..',
    '......kwwwwwwsssk...',
    '.....kwwwwwwwwwwk...',
    '...kkkwwwwwwwwwwk...',
    '..kwwwsswwwwwwwwk...',
    '.kwwwk.kwwk..kwwk...',
    '.kwwk..kwwk..kwwk...',
    '..kk...kssk..kssk...',
    '.......kkkk..kkkk...',
  ],
  airborne: [
    '....................',
    '...........k....k...',
    '..........kwk..kwk..',
    '.........kwik..kwik.',
    '.........kwwwwwwwwwk',
    '.........kwwwewwwewk',
    '.kkkk....kwwwwwwwwwk',
    'kwwwwk...kssswwwwwwk',
    'kwwwwwskkwwwwwwsssk.',
    '.ksssssssswwwwwwk...',
    '..kkkkwwwwwwwwwwk...',
    '....kwwk.....kwwkk..',
    '...kwwk.......kwwk..',
    '...ksk.........ksk..',
    '...kkk.........kkk..',
    '....................',
  ],
  happy: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '.kkk....kwwwwwwwwwk.',
    'kwwwk...kwwkwwwkwk..',
    'kwwwwk..kwkwkwkwkwk.',
    'kwwwwsk.kwwwwwwwwwkk',
    '.kwwwwskkssswwwwwwk.',
    '..kwwwwwwwwwwwsssk..',
    '...ksswwwwwwwwwwk...',
    '....kkwwwwwwwwwwk...',
    '.....kwwgk..kwwgk...',
    '.....ksksk..ksksk...',
    '.....kkkkk..kkkkk...',
    '....................',
    '....................',
  ],
  scoop1: [
    '....................',
    '....................',
    '.........k....k.....',
    '........kwk..kwk....',
    '..kkk..kwik..kwik...',
    '.kwwwk.kwwwwwwwwwk..',
    'kwwwwk.kwwwewwwewk..',
    'kwwwwskkwwwwwwwwwkk.',
    '.kwwwwskssswwwwwwk..',
    '..kwwwwwwwwwwsssk...',
    '...ksswwwwwwwwwwk...',
    '....kkwwwwwwwwwwk...',
    '......kwwgk..kwwk...',
    '......ksksk..kkwkk..',
    '......kkkkk...kwwk..',
    '...............kk...',
  ],
  scoop2: [
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '........kwwwwwwwwwk.',
    '.kkk....kwwwewwwewk.',
    'kwwwk...kwwwwwwwwwkk',
    'kwwwwk..kssswwwwwwk.',
    'kwwwwskkwwwwwwsssk..',
    '.kwwwwwwwwwwwwwwkww.',
    '..ksswwwwwwwwwwwkwwk',
    '...kkkwwwwwwwwwwkssk',
    '......kwwgk.kwwkksk.',
    '......kwkgk.kwk..k..',
    '......ksksk.ksk.....',
    '......kkkkk.kkk.....',
  ],
  throw: [
    '....................',
    '..........k....k....',
    '.........kwk..kwk...',
    '........kwik..kwik..',
    '........kwwwwwwwwwk.',
    '.kkk....kwwkwwwkwk..',
    'kwwwk...kwkwkwkwkwk.',
    'kwwwwk..kwwwwwwwwwkk',
    'kwwwwsk.kssswwwwwwk.',
    '.kwwwwskwwwwwwssskk.',
    '..kwwwwwwwwwwwkwwk..',
    '...ksswwwwwwwwksk...',
    '....kkwwwwwwwwkkk...',
    '......kwwgk..kwwk...',
    '......ksksk..ksk....',
    '......kkkkk..kkk....',
  ],
  sleep1: [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '......k....k........',
    '.....kwk..kwk.kkk...',
    '....kwwwwwwwwkwwwk..',
    '...kwwdwwdwwwwwwwsk.',
    '..kwwwwwwwwwwwwwwssk',
    '..kwwwsssswwwwwwsssk',
    '...ksswwwwsssssssk..',
    '....kkkkkkkkkkkkk...',
  ],
  sleep2: [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '......k....k........',
    '.....kwk..kwk.kkk...',
    '....kwwwwwwwwkwwwk..',
    '...kwwdwwdwwwwwwwsk.',
    '..kwwwwwwwwwwwwwwssk',
    '..kwwwsssswwwwwwsssk',
    '..kwwwsssswwwwwwsssk',
    '...ksswwwwsssssssk..',
    '....kkkkkkkkkkkkk...',
  ],
};

function compileSprite(rows: readonly string[]): PixelRect[] {
  const rects: PixelRect[] = [];
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      const fill = PALETTE[ch];
      if (!fill) {
        x++;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === ch) {
        end++;
      }
      rects.push({ x, y, w: end - x, fill });
      x = end;
    }
  }
  return rects;
}

export const COMPILED_FOX_SPRITES: Record<FoxSpriteName, readonly PixelRect[]> = {
  idle1: compileSprite(RAW_SPRITES.idle1),
  idle2: compileSprite(RAW_SPRITES.idle2),
  blink: compileSprite(RAW_SPRITES.blink),
  walk1: compileSprite(RAW_SPRITES.walk1),
  walk2: compileSprite(RAW_SPRITES.walk2),
  walk3: compileSprite(RAW_SPRITES.walk3),
  walk4: compileSprite(RAW_SPRITES.walk4),
  sit1: compileSprite(RAW_SPRITES.sit1),
  sit2: compileSprite(RAW_SPRITES.sit2),
  grabbed: compileSprite(RAW_SPRITES.grabbed),
  airborne: compileSprite(RAW_SPRITES.airborne),
  happy: compileSprite(RAW_SPRITES.happy),
  scoop1: compileSprite(RAW_SPRITES.scoop1),
  scoop2: compileSprite(RAW_SPRITES.scoop2),
  throw: compileSprite(RAW_SPRITES.throw),
  sleep1: compileSprite(RAW_SPRITES.sleep1),
  sleep2: compileSprite(RAW_SPRITES.sleep2),
};
