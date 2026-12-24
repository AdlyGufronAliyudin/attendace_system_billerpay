import { RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";

export function RefreshButton({ loading, onClick }: { loading: boolean; onClick: () => void }) {
  return (
    <Button variant="secondary" onClick={onClick} aria-label="Muat ulang">
      <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
    </Button>
  );
}
