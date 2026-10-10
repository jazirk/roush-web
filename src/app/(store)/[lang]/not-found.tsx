import Link from "next/link";
import { Container } from "@/components/store/ui";

export default function NotFound() {
  return (
    <main>
      <Container className="py-24 text-center">
        <h1 className="font-display text-4xl font-bold">404</h1>
        <p className="mt-3 text-muted-2">We couldn&apos;t find that page. · لم نتمكن من العثور على هذه الصفحة.</p>
        <Link href="/en" className="mt-6 inline-flex h-12 items-center rounded-2xl bg-ink px-5 font-bold text-white">
          Back to Roush
        </Link>
      </Container>
    </main>
  );
}
