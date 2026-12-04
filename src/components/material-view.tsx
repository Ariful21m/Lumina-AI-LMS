import { FileText, Link2, Video, FileType, StickyNote, ExternalLink } from "lucide-react";
import { toEmbedUrl } from "@/lib/utils";

type Material = {
  id: string;
  title: string;
  type: string;
  url: string | null;
  textContent: string;
};

const ICON: Record<string, React.ReactNode> = {
  VIDEO: <Video className="size-4" />,
  PDF: <FileType className="size-4" />,
  DOC: <FileText className="size-4" />,
  NOTE: <StickyNote className="size-4" />,
  LINK: <Link2 className="size-4" />,
};

export function MaterialView({ material }: { material: Material }) {
  return (
    <div className="card-base overflow-hidden">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 text-sm font-medium">
        <span className="grid size-7 place-items-center rounded-lg bg-primary/10 text-primary">
          {ICON[material.type] ?? ICON.NOTE}
        </span>
        {material.title}
        <span className="ml-auto text-xs font-normal text-muted-foreground">{material.type}</span>
      </div>
      <div className="p-4">{renderBody(material)}</div>
    </div>
  );
}

function renderBody(m: Material) {
  const isLocal = m.url?.startsWith("/uploads/");

  if (m.type === "NOTE" || (!m.url && m.textContent)) {
    return (
      <div className="prose-sm max-w-none whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
        {m.textContent || "No content."}
      </div>
    );
  }

  if (m.type === "VIDEO" && m.url) {
    const embed = toEmbedUrl(m.url);
    if (embed) {
      return (
        <div className="aspect-video w-full overflow-hidden rounded-xl">
          <iframe src={embed} className="size-full" allowFullScreen title={m.title} />
        </div>
      );
    }
    if (isLocal) {
      return <video src={m.url} controls className="w-full rounded-xl" />;
    }
    return <ExternalResource url={m.url} label="Open video" />;
  }

  if (m.type === "PDF" && m.url) {
    return (
      <div className="space-y-2">
        <iframe src={m.url} className="h-[28rem] w-full rounded-xl border border-border" title={m.title} />
        <ExternalResource url={m.url} label="Open PDF in new tab" />
      </div>
    );
  }

  if (m.url) return <ExternalResource url={m.url} label="Open resource" />;
  return <p className="text-sm text-muted-foreground">No content.</p>;
}

function ExternalResource({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium transition hover:bg-muted"
    >
      <ExternalLink className="size-4" /> {label}
    </a>
  );
}
