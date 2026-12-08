import { AlertTriangle, Check, Copy } from "lucide-react";
import { SHIPMENT_STEPS } from "@/components/domain/badges";
import { Time } from "@/components/ui/time";
import { cn } from "@/lib/cn";
import type { Shipment } from "@/lib/types";

/** label_created → in_transit → out_for_delivery → delivered; an exception stops the line in red. */
export function ShipmentTracker({ shipment }: { shipment: Shipment }) {
  const exception = shipment.status === "exception";
  // An exception happens while the parcel is with the carrier: show it after "In transit".
  const reached = exception ? 1 : SHIPMENT_STEPS.findIndex((s) => s.status === shipment.status);

  return (
    <div className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-zinc-700">{shipment.carrier}</span>
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500" title="Tracking number">
          <Copy className="size-3 text-zinc-300" aria-hidden />
          {shipment.tracking_number}
        </span>
      </div>

      <ol className="mt-3 grid grid-cols-4" aria-label="Shipment progress">
        {SHIPMENT_STEPS.map((step, index) => {
          const done = index <= reached;
          const current = index === reached;
          const failedHere = exception && index === reached + 1;
          return (
            <li key={step.status} className="relative flex flex-col items-center text-center" aria-current={current ? "step" : undefined}>
              {index > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-2 right-1/2 h-0.5 w-full -translate-y-1/2",
                    index <= reached ? "bg-emerald-500" : failedHere ? "bg-rose-300" : "bg-zinc-200",
                  )}
                />
              )}
              <span
                className={cn(
                  "relative z-10 flex size-4 items-center justify-center rounded-full ring-4 ring-zinc-50",
                  failedHere
                    ? "bg-rose-500 text-white"
                    : done
                      ? "bg-emerald-500 text-white"
                      : "border-2 border-zinc-300 bg-white",
                  current && !exception && shipment.status !== "delivered" && "ring-emerald-100",
                )}
              >
                {failedHere ? (
                  <AlertTriangle className="size-2.5" aria-hidden />
                ) : done ? (
                  <Check className="size-2.5" strokeWidth={3} aria-hidden />
                ) : null}
              </span>
              <span
                className={cn(
                  "mt-1.5 text-[10.5px] leading-tight",
                  failedHere ? "font-semibold text-rose-600" : current ? "font-semibold text-zinc-900" : done ? "text-zinc-600" : "text-zinc-400",
                )}
              >
                {failedHere ? "Exception" : step.label}
              </span>
            </li>
          );
        })}
      </ol>

      {(shipment.last_event || shipment.eta) && (
        <div
          className={cn(
            "mt-3 rounded-md px-2.5 py-2 text-xs leading-relaxed",
            exception ? "bg-rose-50 text-rose-800 ring-1 ring-rose-200/70 ring-inset" : "bg-white text-zinc-600 ring-1 ring-zinc-200/70 ring-inset",
          )}
        >
          {shipment.last_event && <p>{shipment.last_event}</p>}
          {shipment.eta && (
            <p className={cn(shipment.last_event && "mt-0.5", exception ? "text-rose-700" : "text-zinc-500")}>
              {shipment.status === "delivered" ? "Delivered " : "Estimated delivery "}
              <Time iso={shipment.eta} format="date" className="font-medium text-zinc-800" />
            </p>
          )}
        </div>
      )}
    </div>
  );
}
