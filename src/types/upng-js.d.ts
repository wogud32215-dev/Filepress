declare module 'upng-js' {
  interface UPNGModule {
    encode: (
      bufs: ArrayBuffer[],
      w: number,
      h: number,
      ps: number,
    ) => ArrayBuffer
  }
  const UPNG: UPNGModule
  export default UPNG
}