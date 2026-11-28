import { Sprout } from 'lucide-react'

export function SiteFooter() {
  return (
    <footer id="about" className="mt-24 border-t border-border bg-secondary/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 md:flex-row md:items-start md:justify-between md:px-6">
        <div className="flex max-w-md flex-col gap-3">
          <div className="flex items-center gap-2">
            <Sprout className="size-5 text-primary" aria-hidden="true" />
            <span className="font-serif text-lg font-semibold">Seedkeep</span>
          </div>
          <p className="leading-relaxed text-muted-foreground text-pretty">
            A quiet place to catalog the seeds you keep, share, and grow. Growing information is a general guide —
            always check your local frost dates and conditions.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">Sow kindly. Grow slowly.</p>
      </div>
    </footer>
  )
}
