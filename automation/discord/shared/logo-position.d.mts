declare const LogoPosition: {
  read(value?: string): [number, number, number, number]
  write(values: number[]): string
  writeFree(values: number[]): string
  normalize(value?: string): string
  legacyLayout(value?: string): string | undefined
}
export default LogoPosition
