import type { Placement } from './showcase-photo.ts'
export const showcasePresets=['floating','stacked','handheld','marble'] as const
export type ShowcasePreset=typeof showcasePresets[number]
export const PHOTO_WIDTH=1536,PHOTO_HEIGHT=1024
export const SHOWCASE_WIDTH=1800,SHOWCASE_HEIGHT=1200
/** All coordinates were checked against the corresponding original generated
 * photograph at natural size. Top planes only: the photo supplies paper edge,
 * dust, contact shadows, depth of field, stone and skin. */
export const layouts:Record<ShowcasePreset,readonly Placement[]>={
 floating:[
  {side:1,quad:[[881,331],[1397,229],[1457,536],[944,637]],lighting:.77},
  {side:0,quad:[[65,376],[769,270],[860,681],[151,806]],lighting:.77}
 ],
 stacked:[
  {side:1,quad:[[124,295],[623,141],[801,336],[295,517]],lighting:.82},
  {side:0,quad:[[649,522],[1225,362],[1430,626],[840,812]],lighting:.82}
 ],
 handheld:[
  {side:1,quad:[[954,270],[1481,339],[1420,693],[899,605]],lighting:.72},
  {side:0,quad:[[119,333],[822,291],[840,724],[138,758]],lighting:.84,occlusions:[
   [[128,675],[138,671],[150,670],[166,675],[180,682],[192,691],[201,705],[208,721],[210,737],[207,761],[198,777],[128,777]],
   [[723,730],[730,711],[740,696],[756,685],[771,681],[788,680],[806,684],[822,690],[837,703],[850,722],[861,777],[723,777]]
  ]}
 ],
 marble:[
  {side:1,quad:[[727,201],[1224,75],[1333,364],[827,500]],lighting:.78},
  {side:0,quad:[[206,516],[725,386],[826,713],[294,854]],lighting:.78}
 ]
}
