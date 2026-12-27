'use client'

/** The last resort: shown when even the frame around the pages failed, so it brings its own styles. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'sans-serif', textAlign: 'center', padding: '20vh 24px' }}>
        <title>Something went wrong</title>
        <h1>Something went wrong</h1>
        <p>Please try again in a moment.</p>
        <button type="button" onClick={reset} style={{ padding: '12px 24px', fontSize: 16 }}>Try again</button>
      </body>
    </html>
  )
}
