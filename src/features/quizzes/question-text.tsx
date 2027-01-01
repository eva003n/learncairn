/** Plain text in which `backticks` mark code. Nothing else is interpreted. */
export function QuestionText({ children }: { children: string }) {
  return (
    <span className="whitespace-pre-line">
      {children.split(/`([^`\n]+)`/).map((part, index) =>
        index % 2 === 1 ? <code key={index} className="font-mono text-[0.9375em]">{part}</code> : part)}
    </span>
  );
}
