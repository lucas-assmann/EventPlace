// Senha com espaço no começo ou no fim costuma ser erro de digitação (ou de
// colar), e a pessoa depois não consegue entrar. Espaço no meio pode.
export const PASSWORD_EDGE_SPACE_MESSAGE = 'A senha não pode começar nem terminar com espaço.'

export function hasEdgeSpaces(value: string) {
  return value !== value.trim()
}
