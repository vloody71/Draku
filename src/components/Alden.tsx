/** Alden's mark, a hooded figure in the app's own three colours */
export function AldenMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2c7 3 11 9 11 17v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9C5 11 9 5 16 2z" fill="var(--wine)" />
      <path d="M16 9c4 2 6 5.500 6 10 0 4-2.700 7-6 7s-6-3-6-7c0-4.500 2-8 6-10z" fill="var(--bg)" />
      <circle cx="13.400" cy="18.500" r="1.300" fill="var(--coral)" />
      <circle cx="18.600" cy="18.500" r="1.300" fill="var(--coral)" />
    </svg>
  )
}
