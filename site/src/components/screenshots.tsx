import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel';
import { href } from '@/lib/site';
import type { Userscript } from '@/lib/userscript';

export function Screenshots({ script }: { script: Userscript }) {
  const shots = script.screenshots;
  return (
    <Carousel aria-label="Screenshots">
      <CarouselContent>
        {shots.map((shot) => (
          <CarouselItem key={shot.src}>
            <figure>
              <img
                src={href(shot.src)}
                alt={`${script.name}: ${shot.caption}`}
                width={shot.width}
                height={shot.height}
                className="aspect-[16/10] w-full rounded-xl border bg-card object-contain"
              />
              <figcaption className="mt-2 flex h-8 items-center text-sm text-muted-foreground pointer-coarse:h-11">
                {shot.caption}
              </figcaption>
            </figure>
          </CarouselItem>
        ))}
      </CarouselContent>
      {shots.length > 1 && (
        <div className="absolute right-0 bottom-0 flex gap-2">
          <CarouselPrevious className="static translate-y-0" size="icon" />
          <CarouselNext className="static translate-y-0" size="icon" />
        </div>
      )}
    </Carousel>
  );
}
