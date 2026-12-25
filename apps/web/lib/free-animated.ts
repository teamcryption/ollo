// The animated icons that are free to copy and download in every format; the other animated icons are
// Pro (they still play for everyone). Everyday icons, so a free project can use motion for real.
// The still icons follow the style rule instead (apps/api/src/access.ts).
const FREE = new Set(
  (
    'home bell search heart mail lock folder chat bookmark checkbox copy download edit eye filter flag info link list menu ' +
    'pin settings share star trash upload warning refresh undo redo archive book clipboard cloud file message mic phone send ' +
    'bag cart coupon gift package receipt store tag truck wallet album camera film headphones image music pause play playlist ' +
    'podcast record speaker stop volume droplet moon rain rainbow snowflake storm sun umbrella wind alarm clock history ' +
    'hourglass timer watch compass globe map navigation road signpost key shield wifi battery rocket trophy coffee'
  ).split(' '),
);
export const isFreeAnimated = (name: string) => FREE.has(name);
