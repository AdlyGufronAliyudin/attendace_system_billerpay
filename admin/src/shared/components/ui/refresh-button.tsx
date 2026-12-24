import { RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

export function RefreshButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button variant="secondary" className="size-8 !px-0" onClick={onClick} aria-label="Muat ulang">
      <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
    </Button>
  );
}
