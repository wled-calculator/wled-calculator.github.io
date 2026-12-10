import type { LedType } from '../../core/data';
import { NeonDrawing } from './NeonDrawing';
import { PixelDrawing } from './PixelDrawing';
import { SingleLedDrawing } from './SingleLedDrawing';
import { StringDrawing } from './StringDrawing';
import { StripDrawing } from './StripDrawing';

/**
 * Picture of an LED type on the type card (CAL-20): strips and COB are drawn from their `look` data
 * (StripDrawing); 12 mm strings, neon tubes, pixel modules and single LEDs have their own drawings.
 */
export function StripThumb({ led, className = 'wled-strip-thumb' }: { led: LedType; className?: string }) {
  if (led.look) return <StripDrawing className={className} look={led.look} channels={led.channels} />;
  switch (led.form) {
    case 'string':
      return <StringDrawing className={className} />;
    case 'neon':
      return <NeonDrawing className={className} />;
    case 'pixel':
      return <PixelDrawing className={className} />;
    default:
      return <SingleLedDrawing className={className} />;
  }
}
