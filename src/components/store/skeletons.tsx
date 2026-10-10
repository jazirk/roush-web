import { Container } from "./ui";

export function ProductSkeleton() {
  return (
    <main aria-busy="true">
      <Container className="pt-6">
        <div className="h-4 w-48 animate-pulse rounded bg-sand" />
        <div className="mt-5 flex flex-wrap gap-8">
          <div className="h-[420px] flex-[1_1_480px] animate-pulse rounded-3xl bg-white sm:h-[520px]" />
          <div className="flex flex-[1_1_420px] flex-col gap-4">
            <div className="h-12 w-3/4 animate-pulse rounded-xl bg-white" />
            <div className="h-10 w-1/2 animate-pulse rounded-xl bg-white" />
            <div className="h-40 animate-pulse rounded-2xl bg-white" />
          </div>
        </div>
      </Container>
    </main>
  );
}
