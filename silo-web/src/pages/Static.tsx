import { useMemo } from "react";
import { PageContainer } from "@ant-design/pro-components";
import { A } from "../engine/service.ts";
import { allSections, makeContent, sectionData } from "../content.ts";
import { runExport } from "../components/runExport.ts";

type Key = "intro" | "formulas" | "formulation" | "guide" | "code" | "about";
const TITLE: Record<Key, string> = { intro: "مقدمه", formulas: "روابط و فرمول‌ها", formulation: "فرمول‌بندی", guide: "راهنما", code: "کد برنامه", about: "درباره برنامه" };

/** محتوای ایستا و مورد اعتماد (ثابت‌های src/content.ts) */
function Html({ k }: { k: Key }) {
  const html = useMemo(() => makeContent(A)[k], [k]);
  return (
    <PageContainer title={TITLE[k]}>
      <div className="html-card" dangerouslySetInnerHTML={{ __html: html }}
        onClick={(e) => {
          const b = (e.target as HTMLElement).closest<HTMLElement>("[data-xp]");
          if (!b) return;
          const bar = b.closest<HTMLElement>("[data-sec]");
          const card = b.closest(".card");
          if (!bar) return;
          const root = e.currentTarget;
          const d = bar.hasAttribute("data-all") ? allSections(root) : card ? sectionData(card) : null;
          if (!d) return;
          const svg = card?.querySelector<SVGSVGElement>(".flowwrap svg") ?? null;
          void runExport(b.dataset.xp as "doc" | "xls" | "pdf", d.title, { head: d.head, rows: d.rows }, svg);
        }} />
    </PageContainer>
  );
}
export const Intro = () => <Html k="intro" />;
export const Formulas = () => <Html k="formulas" />;
export const Formulation = () => <Html k="formulation" />;
export const Guide = () => <Html k="guide" />;
export const Code = () => <Html k="code" />;
export const About = () => <Html k="about" />;
