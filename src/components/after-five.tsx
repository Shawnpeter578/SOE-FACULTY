export function AfterFiveMark({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 60 66" className={className} fill="currentColor" aria-hidden="true">
      <path d="M0 0H60V52.5H52.5V7.5H0ZM0 13.5L31.5 21V66L0 52.5Z" />
    </svg>
  );
}

export function AfterFive({ dark = false }: { dark?: boolean }) {
  return (
    <span className={dark
      ? "inline-flex flex-col items-center gap-3 text-3xl font-semibold tracking-tight text-white"
      : "inline-flex shrink-0 items-center gap-2.5 text-xl font-semibold tracking-tight text-[#153055]"}>
      <AfterFiveMark className={dark ? "w-12" : "w-6"} />
      After Five
    </span>
  );
}
