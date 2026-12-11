/** Full-size star blob in neutral colours; only "A quiet day" below it. Takes colour while a task is dragged over. */
const EmptyDay = ({ active = false }: { active?: boolean }) => (
  <div className="pointer-events-none flex flex-1 flex-col items-center justify-center gap-3 py-8 text-text-muted">
    <svg
      viewBox="0 0 100 100"
      className={`size-20 transition-colors ${active ? 'text-primary-container' : 'text-surface-highest'}`}
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M50 4c6 0 9 9 14 11s14-3 18 1 0 13 2 18 11 9 11 16-9 10-11 15 2 14-2 18-13 0-18 2-8 11-14 11-9-9-14-11-14 3-18-1 0-13-2-18S5 57 5 50s9-10 11-15-2-14 2-18 13 0 18-2S44 4 50 4z"
      />
      <path
        fill="var(--text-muted)"
        opacity=".55"
        d="m50 33 4.9 10.6 11.6 1.3-8.6 7.9 2.4 11.4L50 58.4l-10.3 5.8 2.4-11.4-8.6-7.9 11.6-1.3z"
      />
    </svg>
    <p className="text-[15px] font-bold">A quiet day</p>
  </div>
)

export default EmptyDay
