import { SlidersHorizontal, Vibrate, Volume2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { useFeedback } from "@/lib/feedback";

const options = [
  { key: "sound", label: "Sound effects", icon: Volume2 },
  { key: "vibration", label: "Vibration", icon: Vibrate },
] as const;

export function FeedbackSettings() {
  const { settings, supported, change } = useFeedback();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Sound and vibration"
          title="Sound and vibration"
          data-feedback-skip
          className="grid size-10 shrink-0 place-items-center rounded-full transition-colors hover:bg-foreground/10 focus-visible:outline-2 focus-visible:outline-gold"
        >
          <SlidersHorizontal aria-hidden="true" size={17} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        sideOffset={10}
        aria-label="Sound and vibration"
        data-feedback-skip
        className="w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl p-5 shadow-soft"
      >
        <h2 className="font-display text-lg font-bold">Sound and vibration</h2>
        <p className="mt-1 mb-3 text-xs leading-relaxed text-muted-foreground">
          For button taps, links and successful saves on this device.
        </p>
        {options.map(({ key, label, icon: Icon }) => (
          <label key={key} className="flex min-h-14 items-center gap-3 border-t py-2 text-sm">
            <Icon aria-hidden="true" size={17} className="text-primary" />
            <span className="flex-1 font-medium">
              {label}
              {!supported[key] && (
                <span className="block text-xs font-normal text-muted-foreground">
                  Unavailable in this browser
                </span>
              )}
            </span>
            <Switch
              aria-label={label}
              checked={supported[key] && settings[key]}
              disabled={!supported[key]}
              onCheckedChange={(enabled) => change(key, enabled)}
            />
          </label>
        ))}
        <p className="border-t pt-3 text-xs text-muted-foreground">
          Vibration needs a compatible device.
        </p>
      </PopoverContent>
    </Popover>
  );
}
