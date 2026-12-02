// よくある質問。質問だけを並べ、押すと答えが開く（答えも HTML には入っているので、検索にも読まれる）
export default function FaqList({ faqs, className = "mt-3" }: { faqs: readonly { q: string; a: string }[]; className?: string }) {
  return (
    <div className={`${className} space-y-2`}>
      {faqs.map((f) => (
        <details key={f.q} className="group rounded-2xl border border-gray-200 bg-white">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 text-sm font-bold text-gray-900 [&::-webkit-details-marker]:hidden">
            <span className="flex-1">{f.q}</span>
            <span aria-hidden="true" className="shrink-0 text-xs text-gray-500 transition group-open:rotate-180">▼</span>
          </summary>
          <p className="px-4 pb-4 text-sm leading-7 text-gray-700">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
