/** "+12", "−4" (a real minus sign) or "0". */
export const plus = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`
/** up, down or flat, for colouring a change */
export const trend = (n: number) => (n > 0 ? 'is-up' : n < 0 ? 'is-down' : 'is-flat')
