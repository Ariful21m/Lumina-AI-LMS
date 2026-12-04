import { Construction } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function ComingSoon({
  title,
  sprint,
  description,
}: {
  title: string;
  sprint: string;
  description: string;
}) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card-base flex flex-col items-center gap-4 px-6 py-16 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Construction className="size-7" />
        </div>
        <Badge tone="accent">{sprint}</Badge>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
