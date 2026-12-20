// Fixed in bed coordinates. A softbox above the left rear of the tank
// provides the blue edge across the rounded faces as the camera moves.
export const gelKey = [-8.58, 10.61, -6.24]
export const gelBlue = '#79bbde'

// A Studio shot retains its source ink when it changes machines. Show the
// standard blue in the gel palette without changing saved or custom inks.
export function siliconeTint(ink) {
  return ink?.toLowerCase() === '#005fff' ? gelBlue : ink
}
