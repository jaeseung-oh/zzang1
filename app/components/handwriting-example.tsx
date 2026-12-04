import type { ReactNode } from "react";
import { getHandwritingGuidance, splitWritingExample } from "@/lib/course/handwriting-guidance";
import type { PreventionDocumentCategory, PreventionDocumentKind } from "@/lib/course/prevention-documents";

type ExampleProps = {
  category: PreventionDocumentCategory;
  kind: PreventionDocumentKind;
  text: string;
  section: string;
  index: number;
  previousNote?: string;
  children?: ReactNode;
};

export function HandwritingComment({ category, kind, text, section, index, previousNote }: ExampleProps) {
  return (
    <div className="mb-4 mt-2 rounded-md border-l-2 border-[#516880] bg-[#f4f6f8] px-4 py-3 text-[13px] font-normal leading-relaxed text-[#27374a]">
      <strong className="block font-bold">중요 작성내용</strong>
      <div>{getHandwritingGuidance(category, kind, text, section, index, previousNote)}</div>
    </div>
  );
}

export function HandwritingExample({ children, ...props }: ExampleProps) {
  return <div>{children ?? <p className="whitespace-pre-line">{props.text}</p>}<HandwritingComment {...props} /></div>;
}

export function AnnotatedWritingText({ category, kind, text }: Pick<ExampleProps, "category" | "kind" | "text">) {
  const blocks = splitWritingExample(text, kind === "reflection-guide");

  return (
    <div className="space-y-2 break-keep text-[15px] leading-relaxed">
      {blocks.map((block, index) => {
        if (block.note) {
          if (blocks[index - 1]?.index !== null && blocks[index - 1]?.index !== undefined) return null;
          return <HandwritingComment key={index} category={category} kind={kind} text={block.text} section="향후 다짐" index={index} />;
        }
        if (block.heading) return <p key={index} className="pt-2 font-bold">{block.text}</p>;
        if (block.index === null) return <p key={index} className="whitespace-pre-line">{block.text}</p>;
        const note = blocks[index + 1]?.note ? blocks[index + 1].text.replace(/^\[작성 메모\]\s*/, "") : undefined;
        return <HandwritingExample key={index} category={category} kind={kind} text={block.text} section={block.section} index={block.index} previousNote={note} />;
      })}
    </div>
  );
}
